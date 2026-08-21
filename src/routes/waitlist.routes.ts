import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { joinWaitlist, viewWaitlist, leaveWaitlist } from "../controllers/waitlist.controller";

const router = Router();

/**
 * @swagger
 * /api/waitlist/{sessionId}:
 *   get:
 *     summary: View the waitlist for a session
 *     tags:
 *       - Waitlist
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Waitlist returned successfully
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
router.get(
    "/:sessionId",
    authenticate,
    requireRole("trainer", "member"),
    viewWaitlist
);

/**
 * @swagger
 * /api/waitlist/{sessionId}:
 *   post:
 *     summary: Join the waitlist for a full session
 *     tags:
 *       - Waitlist
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     responses:
 *       201:
 *         description: Member added to waitlist successfully
 *       400:
 *         description: Invalid session ID or session is not eligible for waitlisting
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member role required
 *       404:
 *         description: Session not found
 *       409:
 *         description: Member is already on the waitlist or already has an active booking
 *       500:
 *         description: Internal server error
 */
router.post(
    "/:sessionId",
    authenticate,
    requireRole("member"),
    joinWaitlist
);

/**
 * @swagger
 * /api/waitlist/{sessionId}:
 *   delete:
 *     summary: Leave a session waitlist
 *     tags:
 *       - Waitlist
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Session ID
 *     responses:
 *       200:
 *         description: Member removed from waitlist successfully
 *       400:
 *         description: Invalid session ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Member role required
 *       404:
 *         description: Waitlist entry or session not found
 *       500:
 *         description: Internal server error
 */
router.delete(
    "/:sessionId",
    authenticate,
    requireRole("member"),
    leaveWaitlist
);
export default router;