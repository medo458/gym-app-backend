import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import {
    getMyBookings,
    cancelBooking,
    updateAttendance
} from "../controllers/booking.controller";

const router = Router();

/**
 * @swagger
 * /api/bookings/me:
 *   get:
 *     summary: Get the authenticated member's bookings
 *     tags:
 *       - Bookings
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Member bookings returned successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member role required
 *       500:
 *         description: Internal server error
 */
router.get(
    "/me",
    authenticate,
    requireRole("member"),
    getMyBookings
);

/**
 * @swagger
 * /api/bookings/{id}/cancel:
 *   patch:
 *     summary: Cancel one of the authenticated member's active bookings
 *     tags:
 *       - Bookings
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Booking ID
 *     responses:
 *       200:
 *         description: Booking cancelled successfully
 *       400:
 *         description: Invalid booking ID or booking is not active
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member does not own this booking
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Internal server error
 */
router.patch(
    "/:id/cancel",
    authenticate,
    requireRole("member"),
    cancelBooking
);

/**
 * @swagger
 * /api/bookings/{id}/attendance:
 *   patch:
 *     summary: Mark attendance for a booking
 *     tags:
 *       - Bookings
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Booking ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum:
 *                   - attended
 *                   - no_show
 *                 example: attended
 *     responses:
 *       200:
 *         description: Attendance updated successfully
 *       400:
 *         description: Invalid booking ID, invalid status, or attendance cannot be updated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Trainer does not own the booking's session
 *       404:
 *         description: Booking or session not found
 *       500:
 *         description: Internal server error
 */
router.patch(
    "/:id/attendance",
    authenticate,
    requireRole("trainer"),
    updateAttendance
);

export default router;