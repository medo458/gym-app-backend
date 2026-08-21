import { Request, Response } from "express";
import mongoose from "mongoose";
import Session from "../models/session.model";
import Waitlist from "../models/waitlist.model";
import { AuthRequest } from "../types/auth-request";
import Booking from "../models/booking.model";

export const joinWaitlist = async (req: Request, res: Response) => {
    try {
        const authReq = req as AuthRequest;
        const sessionId = req.params.sessionId as string;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({ message: "Invalid session id" });
        }

        const session = await Session.findOne({ _id: sessionId, deletedAt: null });
        if (!session) return res.status(404).json({ message: "Session not found" });

        if (session.bookedCount < session.capacity) {
            return res.status(400).json({ message: "Session has available spots — book directly instead" });
        }

        const alreadyWaiting = await Waitlist.findOne({ session: sessionId, member: authReq.user.id });
        if (alreadyWaiting) {
            return res.status(409).json({ message: "You are already on the waitlist for this session" });
        }

        const alreadyBooked = await Booking.findOne({
            member: authReq.user.id,
            session: sessionId,
            status: "booked",
        });
        if(alreadyBooked)
        {
            return res.status(409).json({message : "You already booked to this session"})
        }

        const lastEntry = await Waitlist.findOne({ session: sessionId }).sort({ position: -1 });
        const nextPosition = lastEntry ? lastEntry.position + 1 : 1;

        const entry = await Waitlist.create({ member: authReq.user.id, session: sessionId, position: nextPosition });

        res.status(201).json({ waitlistEntry: entry });
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "You are already on the waitlist for this session" });
        }
        console.error("Error joining waitlist:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const viewWaitlist = async (req: Request, res: Response) => {
    try {
        const sessionId = req.params.sessionId as string;
        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({ message: "Invalid session id" });
        }

        const entries = await Waitlist.find({ session: sessionId }).sort({ position: 1 }).populate("member", "fullName email");
        res.status(200).json({ waitlist: entries });
    } catch (error) {
        console.error("Error fetching waitlist:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const leaveWaitlist = async (req: Request, res: Response) => {
    try {
        const authReq = req as AuthRequest;
        const sessionId = req.params.sessionId as string;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({ message: "Invalid session id" });
        }

        const entry = await Waitlist.findOneAndDelete({ session: sessionId, member: authReq.user.id });
        if (!entry) return res.status(404).json({ message: "You are not on the waitlist for this session" });

        await Waitlist.updateMany({ session: sessionId, position: { $gt: entry.position } }, { $inc: { position: -1 } });

        res.status(200).json({ message: "Left the waitlist successfully" });
    } catch (error) {
        console.error("Error leaving waitlist:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};