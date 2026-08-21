import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";

import {
    createSession,
    getSessions,
    getSessionById,
    updateSession,
    deleteSession,
} from "../controllers/session.controller";

import { bookSession } from "../controllers/booking.controller";

const router = Router();

/**
 * @swagger
 * /api/sessions:
 *   post:
 *     summary: Create a new class session
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - startTime
 *               - endTime
 *               - capacity
 *             properties:
 *               title:
 *                 type: string
 *                 example: HIIT Class
 *               startTime:
 *                 type: string
 *                 format: date-time
 *                 example: 2026-08-25T18:00:00.000Z
 *               endTime:
 *                 type: string
 *                 format: date-time
 *                 example: 2026-08-25T19:00:00.000Z
 *               capacity:
 *                 type: integer
 *                 minimum: 1
 *                 example: 20
 *     responses:
 *       201:
 *         description: Session created successfully
 *       400:
 *         description: Invalid session data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Trainer role required
 *       500:
 *         description: Internal server error
 */
router.post("/", authenticate, requireRole("trainer"), createSession);

/**
 * @swagger
 * /api/sessions:
 *   get:
 *     summary: Get all active class sessions
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sessions returned successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member or trainer role required
 *       500:
 *         description: Internal server error
 */
router.get("/", authenticate, requireRole("trainer", "member"), getSessions);

/**
 * @swagger
 * /api/sessions/{id}:
 *   get:
 *     summary: Get a class session by ID
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Session returned successfully
 *       400:
 *         description: Invalid session ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member or trainer role required
 *       404:
 *         description: Session not found
 *       500:
 *         description: Internal server error
 */
router.get("/:id", authenticate, requireRole("trainer", "member"), getSessionById);

/**
 * @swagger
 * /api/sessions/{id}:
 *   patch:
 *     summary: Update a class session
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Updated HIIT Class
 *               startTime:
 *                 type: string
 *                 format: date-time
 *               endTime:
 *                 type: string
 *                 format: date-time
 *               capacity:
 *                 type: integer
 *                 minimum: 1
 *     responses:
 *       200:
 *         description: Session updated successfully
 *       400:
 *         description: Invalid session data or ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Trainer does not own this session
 *       404:
 *         description: Session not found
 *       500:
 *         description: Internal server error
 */
router.patch("/:id", authenticate, requireRole("trainer"), updateSession);

/**
 * @swagger
 * /api/sessions/{id}:
 *   delete:
 *     summary: Soft delete a class session
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Session deleted successfully
 *       400:
 *         description: Invalid session ID or session cannot be deleted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Trainer does not own this session
 *       404:
 *         description: Session not found
 *       409:
 *         description: Session has active bookings
 *       500:
 *         description: Internal server error
 */
router.delete("/:id", authenticate, requireRole("trainer"), deleteSession);

/**
 * @swagger
 * /api/sessions/{id}/book:
 *   post:
 *     summary: Book a spot in a class session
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
 *         description: Session ID
 *     responses:
 *       201:
 *         description: Session booked successfully
 *       400:
 *         description: Invalid session ID or session already started
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member role required
 *       404:
 *         description: Session not found
 *       409:
 *         description: Session is full or member already has an active booking
 *       500:
 *         description: Internal server error
 */
router.post("/:id/book", authenticate, requireRole("member"), bookSession);

export default router;