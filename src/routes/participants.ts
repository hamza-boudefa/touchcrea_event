import express, { Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { AuthRequest } from '../types';

const router = express.Router();

router.use(authenticateToken as any);

/**
 * @swagger
 * /api/participants:
 *   get:
 *     summary: Get participants
 *     tags: [Participants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of participants
 */
router.get('/', async (req: any, res: any) => {
  try {
    res.json({ message: 'Participants endpoint' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;