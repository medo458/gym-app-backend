import { Request, Response } from "express";
import { AuthRequest } from "../types/auth-request";
import Waitlist from "../models/waitlist.model";
import Session from "../models/session.model";
import Booking from "../models/booking.model";

export const getTrainerDashboard = async (req: Request, res: Response) => {
    try{
        const authReq = req as AuthRequest;
        const sessions = await Session.find({
            trainer: authReq.user.id,
            deletedAt: null
        });
        const sessionIds = sessions.map(session => session._id);
        const bookings = await Booking.find({
            session: { $in: sessionIds }
        });

        const totalSessions = sessions.length;

        const upcomingSessions = sessions.filter(
            session => session.startTime > new Date()
        ).length;

        const totalBookings = bookings.length;

        const activeBookings = bookings.filter(
            booking => booking.status === "booked"
        ).length;

        const attended = bookings.filter(
            booking => booking.status === "attended"
        ).length;

        const noShows = bookings.filter(
            booking => booking.status === "no_show"
        ).length;

        const cancelled = bookings.filter(
            booking => booking.status === "cancelled"
        ).length;

        const completedBookings = attended + noShows;

        const attendanceRate = completedBookings === 0 ? 0 : (attended / completedBookings) * 100;

        return res.status(200).json({
            totalSessions,
            upcomingSessions,
            totalBookings,
            activeBookings,
            attended,
            noShows,
            cancelled,
            attendanceRate: Number(attendanceRate.toFixed(2))
        });
    }catch(error){
        console.error("Error Fetching Trainer Dashboard:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const getMemberDashboard = async (req: Request, res: Response) => {
    try {
        const authReq = req as AuthRequest;

        const bookings = await Booking.find({
            member: authReq.user.id
        }).populate("session", "title startTime endTime");

        const totalBookings = bookings.length;

        const activeBookings = bookings.filter(
            booking => booking.status === "booked"
        );

        const upcomingBookings = activeBookings.filter(booking => {
            const session = booking.session as any;

            return session && session.startTime > new Date();
        }).length;

        const attended = bookings.filter(
            booking => booking.status === "attended"
        ).length;

        const noShows = bookings.filter(
            booking => booking.status === "no_show"
        ).length;

        const cancelled = bookings.filter(
            booking => booking.status === "cancelled"
        ).length;

        const completedBookings = attended + noShows;

        const attendanceRate = completedBookings === 0 ? 0 : (attended / completedBookings) * 100;

        const waitlistCount = await Waitlist.countDocuments({
            member: authReq.user.id
        });

        return res.status(200).json({
            totalBookings,
            upcomingBookings,
            attended,
            noShows,
            cancelled,
            waitlistCount,
            attendanceRate: Number(attendanceRate.toFixed(2))
        });

    } catch (error) {
        console.error("Error fetching member dashboard:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};