import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import {
    getTrainerDashboard,
    getMemberDashboard
} from "../controllers/dashboard.controller";

const router = Router();

/**
 * @swagger
 * /api/dashboard/trainer:
 *   get:
 *     summary: Get trainer dashboard statistics
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Trainer dashboard statistics returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalSessions:
 *                   type: integer
 *                   example: 12
 *                 upcomingSessions:
 *                   type: integer
 *                   example: 4
 *                 totalBookings:
 *                   type: integer
 *                   example: 80
 *                 activeBookings:
 *                   type: integer
 *                   example: 18
 *                 attended:
 *                   type: integer
 *                   example: 45
 *                 noShows:
 *                   type: integer
 *                   example: 7
 *                 cancelled:
 *                   type: integer
 *                   example: 10
 *                 attendanceRate:
 *                   type: number
 *                   format: float
 *                   example: 86.54
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Trainer role required
 *       500:
 *         description: Internal server error
 */
router.get(
    "/trainer",
    authenticate,
    requireRole("trainer"),
    getTrainerDashboard
);

/**
 * @swagger
 * /api/dashboard/member:
 *   get:
 *     summary: Get member dashboard statistics
 *     tags:
 *       - Dashboard
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Member dashboard statistics returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalBookings:
 *                   type: integer
 *                   example: 14
 *                 upcomingBookings:
 *                   type: integer
 *                   example: 3
 *                 attended:
 *                   type: integer
 *                   example: 8
 *                 noShows:
 *                   type: integer
 *                   example: 1
 *                 cancelled:
 *                   type: integer
 *                   example: 2
 *                 waitlistCount:
 *                   type: integer
 *                   example: 1
 *                 attendanceRate:
 *                   type: number
 *                   format: float
 *                   example: 88.89
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member role required
 *       500:
 *         description: Internal server error
 */
router.get(
    "/member",
    authenticate,
    requireRole("member"),
    getMemberDashboard
);

export default router;