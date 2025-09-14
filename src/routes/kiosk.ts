import express from 'express';
import { AuthRequest } from '../types';

const router = express.Router();

/**
 * @swagger
 * /api/kiosk/checkin:
 *   post:
 *     summary: Check in participant at kiosk
 *     tags: [Kiosk]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               qrCode:
 *                 type: string
 *     responses:
 *       200:
 *         description: Check-in successful
 */
router.post('/checkin', async (req, res) => {
  try {
    const { qrCode } = req.body;
    res.json({ message: 'Kiosk check-in endpoint', qrCode });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;