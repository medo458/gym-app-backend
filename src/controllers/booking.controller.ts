import { Request, Response } from "express";
import mongoose from "mongoose";
import Session from "../models/session.model";
import Booking from "../models/booking.model";
import Waitlist from "../models/waitlist.model";
import { AuthRequest } from "../types/auth-request";

export const bookSession = async (req: Request, res: Response) => {
    try {
        const authReq = req as AuthRequest;
        const sessionId = req.params.id as string;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({ message: "Invalid session id" });
        }

        const session = await Session.findOne({ _id: sessionId, deletedAt: null });

        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }

        if (session.startTime <= new Date()) {
            return res.status(400).json({ message: "Cannot book a session that has already started or passed" });
        }

        const existingBooking = await Booking.findOne({
            member: authReq.user.id,
            session: sessionId,
            status: "booked",
        });

        if (existingBooking) {
            return res.status(409).json({ message: "You already have an active booking for this session" });
        }

        // Atomic reserve: only succeeds if bookedCount < capacity right now
        const reserved = await Session.findOneAndUpdate(
            { _id: sessionId, deletedAt: null, $expr: { $lt: ["$bookedCount", "$capacity"] } },
            { $inc: { bookedCount: 1 } },
            { new: true }
        );

        if (!reserved) {
            return res.status(409).json({ message: "Session is full" });
        }

        try {
            const booking = await Booking.create({
                member: authReq.user.id,
                session: sessionId,
                status: "booked",
            });

            return res.status(201).json({ booking });
        } catch (err: any) {
            // Compensate: give back the spot we reserved, since the booking write failed
            await Session.updateOne({ _id: sessionId }, { $inc: { bookedCount: -1 } });

            if (err.code === 11000) {
                return res.status(409).json({ message: "You already have an active booking for this session" });
            }

            throw err;
        }
    } catch (error) {
        console.error("Error booking session:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getMyBookings = async (req: Request, res: Response) => {
    try {
        const authReq = req as AuthRequest;

        const bookings = await Booking.find({ member: authReq.user.id })
            .populate("session", "title startTime endTime capacity")
            .sort({ createdAt: -1 });

        res.status(200).json({ bookings });
    } catch (error) {
        console.error("Error fetching bookings:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const cancelBooking = async (req: Request, res: Response) => {
    try {
        const authReq = req as AuthRequest;
        const bookingId = req.params.id as string;

        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({ message: "Invalid booking id" });
        }

        // Atomic transition booked -> cancelled, prevents a double-cancel race
        const booking = await Booking.findOneAndUpdate(
            { _id: bookingId, member: authReq.user.id, status: "booked" },
            { status: "cancelled" }
        );

        if (!booking) {
            const exists = await Booking.findById(bookingId);
            if (!exists) return res.status(404).json({ message: "Booking not found" });
            if (exists.member.toString() !== authReq.user.id) {
                return res.status(403).json({ message: "You do not own this booking" });
            }
            return res.status(400).json({ message: "Booking is not active" });
        }

        await Session.updateOne({ _id: booking.session }, { $inc: { bookedCount: -1 } });

        // Waitlist promotion: give the freed spot to the next eligible member
        const nextInLine = await Waitlist.findOne({ session: booking.session }).sort({ position: 1 });

        if (nextInLine) {
            const promoted = await Session.findOneAndUpdate(
                { _id: booking.session, deletedAt: null, $expr: { $lt: ["$bookedCount", "$capacity"] } },
                { $inc: { bookedCount: 1 } },
                { new: true }
            );

            if (promoted) {
                try {
                    await Booking.create({
                        member: nextInLine.member,
                        session: booking.session,
                        status: "booked",
                    });
                    await Waitlist.deleteOne({ _id: nextInLine._id });
                    await Waitlist.updateMany(
                        { session: booking.session, position: { $gt: nextInLine.position } },
                        { $inc: { position: -1 } }
                    );
                } catch (err: any) {
                    await Session.updateOne({ _id: booking.session }, { $inc: { bookedCount: -1 } });
                    if (err.code !== 11000) throw err;
                }
            }
        }

        res.status(200).json({ message: "Booking cancelled successfully" });
    } catch (error) {
        console.error("Error cancelling booking:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const updateAttendance = async (req: Request, res: Response) => {
    try {
        const authReq = req as AuthRequest;

        const bookingId = req.params.id as string;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({
                message: "Invalid booking id"
            });
        }

        if (!["attended", "no_show"].includes(status)) {
            return res.status(400).json({
                message: "Status must be attended or no_show"
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        if (booking.status !== "booked") {
            return res.status(400).json({
                message: "Only active bookings can be marked for attendance"
            });
        }

        const session = await Session.findById(booking.session);

        if (!session) {
            return res.status(404).json({
                message: "Session not found"
            });
        }

        if (session.trainer.toString() !== authReq.user.id) {
            return res.status(403).json({
                message: "You can only manage attendance for your own sessions"
            });
        }

        if (session.startTime > new Date()) {
            return res.status(400).json({
                message: "Attendance cannot be recorded before the session starts"
            });
        }
        
        booking.status = status;

        await booking.save();

        return res.status(200).json({
            message: "Attendance updated successfully",
            booking
        });

    } catch (error) {
        console.error("Error updating attendance:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};