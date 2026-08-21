import { Request, Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../types/auth-request";
import Session from "../models/session.model";
import Booking from "../models/booking.model";

export const createSession = async (req: Request, res: Response) => {
    try {
        const { title, startTime, endTime, capacity } = req.body;
        const authReq = req as AuthRequest;

        if (!title || !startTime || !endTime || capacity === undefined) {
            return res.status(400).json({ message: "title, startTime, endTime, and capacity are required" });
        }

        const start = new Date(startTime);
        const end = new Date(endTime);

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({ message: "Invalid start or end time" });
        }

        if (start <= new Date()) {
            return res.status(400).json({ message: "Start time must be in the future" });
        }

        if (end <= start) {
            return res.status(400).json({ message: "End time must be after start time" });
        }

        if (!Number.isInteger(capacity) || capacity <= 0) {
            return res.status(400).json({ message: "Capacity must be a positive integer" });
        }

        const session = await Session.create({
            title,
            startTime: start,
            endTime: end,
            capacity,
            trainer: authReq.user.id,
        });

        res.status(201).json({ session });
    } catch (error) {
        console.error("Error creating session:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getSessions = async (req: Request, res: Response) => {
    try {
        const { title, trainer, day, from, to, available } = req.query;

        const page = Math.max(parseInt(req.query.page as string) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 10, 1), 50);
        const skip = (page - 1) * limit;

        const filter: Record<string, any> = { deletedAt: null };

        if (title) {
            filter.title = { $regex: title as string, $options: "i" };
        }

        if (trainer) {
            if (!mongoose.Types.ObjectId.isValid(trainer as string)) {
                return res.status(400).json({ message: "Invalid trainer id" });
            }
            filter.trainer = trainer;
        }

        if (day) {
            const validDays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
            const dayIndex = validDays.indexOf((day as string).toLowerCase());

            if (dayIndex === -1) {
                return res.status(400).json({ message: "Invalid day" });
            }

            filter.$expr = { $eq: [{ $dayOfWeek: "$startTime" }, dayIndex + 1] };
        }

        if (from || to) {
            filter.startTime = {};
            if (from) {
                const fromDate = new Date(from as string);
                if (isNaN(fromDate.getTime())) {
                    return res.status(400).json({ message: "Invalid 'from' date" });
                }
                filter.startTime.$gte = fromDate;
            }
            if (to) {
                const toDate = new Date(to as string);
                if (isNaN(toDate.getTime())) {
                    return res.status(400).json({ message: "Invalid 'to' date" });
                }
                filter.startTime.$lte = toDate;
            }
        }

        const total = await Session.countDocuments(filter);

        let sessions = await Session.find(filter)
            .populate("trainer", "fullName email")
            .sort({ startTime: 1 })
            .skip(skip)
            .limit(limit)
            .lean();

        if (available === "true") {
            const sessionIds = sessions.map((s) => s._id);

            const bookingCounts = await Booking.aggregate([
                { $match: { session: { $in: sessionIds }, status: "booked" } },
                { $group: { _id: "$session", count: { $sum: 1 } } },
            ]);

            const bookedMap = new Map(bookingCounts.map((b) => [b._id.toString(), b.count]));

            sessions = sessions.filter((s) => {
                const booked = bookedMap.get(s._id.toString()) || 0;
                return booked < s.capacity;
            });
        }

        res.status(200).json({
            sessions,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Error fetching sessions:", error);
        res.status(500).json({ message: "Internal server error" });
    }

};

export const getSessionById = async (req: Request, res: Response) => {
    try {
        const session = await Session.findOne({ _id: req.params.id, deletedAt: null });

        if (!mongoose.Types.ObjectId.isValid(req.params.id as string)) {
            return res.status(400).json({
                message: "Invalid id"
            });
        }

        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }

        res.status(200).json({ session });
    } catch (error) {
        console.error("Error fetching session:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const updateSession = async (req: Request, res: Response) => {
    try {
        const session = await Session.findOne({ _id: req.params.id, deletedAt: null });
        const authReq = req as AuthRequest;

        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }
        if (!mongoose.Types.ObjectId.isValid(req.params.id as string)){
            return res.status(400).json({
                message: "Invalid id"
            });
        }
        if (session.trainer.toString() !== authReq.user.id) {
            return res.status(403).json({ message: "You do not own this session" });
        }

        const { title, startTime, endTime, capacity } = req.body;

        if (startTime !== undefined) {
            const start = new Date(startTime);
            if (isNaN(start.getTime())) {
                return res.status(400).json({ message: "Invalid start time" });
            }
            session.startTime = start;
        }

        if (endTime !== undefined) {
            const end = new Date(endTime);
            if (isNaN(end.getTime())) {
                return res.status(400).json({ message: "Invalid end time" });
            }
            session.endTime = end;
        }

        if (session.endTime <= session.startTime) {
            return res.status(400).json({ message: "End time must be after start time" });
        }

        if (capacity !== undefined) {
            if (!Number.isInteger(capacity) || capacity <= 0) {
                return res.status(400).json({ message: "Capacity must be a positive integer" });
            }
            session.capacity = capacity;
        }

        if (title !== undefined) {
            session.title = title;
        }
        // better than update one
        await session.save();

        res.status(200).json({ session });
    } catch (error) {
        console.error("Error updating session:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const deleteSession = async (req: Request, res: Response) => {
    try {
        const session = await Session.findOne({ _id: req.params.id, deletedAt: null });
        const authReq = req as AuthRequest;

        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }

        if (session.trainer.toString() !== authReq.user.id) {
            return res.status(403).json({ message: "You do not own this session" });
        }

        const activeBooking = await Booking.findOne({ session: session._id, status: "booked" });

        if (activeBooking) {
            return res.status(409).json({ message: "Cannot delete a session with active bookings" });
        }
        //soft delete
        session.deletedAt = new Date();
        session.isActive = false;
        await session.save();

        res.status(200).json({ message: "Session deleted successfully" });
    } catch (error) {
        console.error("Error deleting session:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};