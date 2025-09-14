import express, { Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { Event } from '../models/Event';
import { AuthRequest } from '../types';

const router = express.Router();

router.use(authenticateToken as any);

/**
 * @swagger
 * /api/events:
 *   get:
 *     summary: Get events
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of events
 */
router.get('/', async (req: any, res: any) => {
  try {
    res.json({ message: 'Events endpoint' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;