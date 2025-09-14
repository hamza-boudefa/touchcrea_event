import express, { Response } from 'express';
import { authenticateToken, requireOrganizer } from '../middleware/auth';
import { Event } from '../models/Event';
import { UserType } from '../models/UserType';
import { AuthRequest } from '../types';

const router = express.Router();

// Apply authentication middleware
router.use(authenticateToken as any);
router.use(requireOrganizer as any);

/**
 * @swagger
 * /api/organizers/profile:
 *   get:
 *     summary: Get organizer profile
 *     tags: [Organizers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organizer profile
 */
router.get('/profile', async (req: any, res: any) => {
  try {
    const { organizerId } = req.user!;
    res.json({ organizerId, message: 'Profile endpoint' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;