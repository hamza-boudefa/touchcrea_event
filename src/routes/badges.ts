import express, { Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { BadgeService } from '../services/BadgeService';
import { EmailService } from '../services/EmailService';
import { Participant } from '../models/Participant';
import { BadgeTemplate } from '../models/BadgeTemplate';
import { Badge } from '../models/Badge';
import { AuthRequest } from '../types';

const router = express.Router();

router.use(authenticateToken as any);

/**
 * @swagger
 * /api/badges/generate/{participantId}/{templateId}:
 *   post:
 *     summary: Generate badge for participant
 *     tags: [Badges]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: participantId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: templateId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               format:
 *                 type: string
 *                 enum: [PDF, PNG]
 *                 default: PDF
 *     responses:
 *       200:
 *         description: Badge generated successfully
 *       404:
 *         description: Participant or template not found
 */
router.post('/generate/:participantId/:templateId', async (req: any, res: any) => {
  try {
    const participantId = parseInt(req.params.participantId);
    const templateId = parseInt(req.params.templateId);
    const { format = 'PDF' } = req.body;

    // Verify participant exists
    const participant = await Participant.findByPk(participantId);
    if (!participant) {
      return res.status(404).json({ error: 'Participant not found' });
    }

    // Verify template exists
    const template = await BadgeTemplate.findByPk(templateId);
    if (!template) {
      return res.status(404).json({ error: 'Badge template not found' });
    }

    // Generate badge
    let filePath: string;
    if (format.toLowerCase() === 'png') {
      filePath = await BadgeService.generateBadgePNG(participantId, templateId);
    } else {
      filePath = await BadgeService.generateBadgePDF(participantId, templateId);
    }

    res.json({
      message: 'Badge generated successfully',
      filePath,
      format,
      participantId,
      templateId
    });
  } catch (error) {
    console.error('Badge generation error:', error);
    res.status(500).json({ error: 'Failed to generate badge' });
  }
});

/**
 * @swagger
 * /api/badges/email/{participantId}/{templateId}:
 *   post:
 *     summary: Email badge to participant
 *     tags: [Badges]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: participantId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: templateId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Badge emailed successfully
 *       404:
 *         description: Participant or badge not found
 */
router.post('/email/:participantId/:templateId', async (req: any, res: any) => {
  try {
    const participantId = parseInt(req.params.participantId);
    const templateId = parseInt(req.params.templateId);

    // Check if badge exists, if not generate it
    let badgeFilePath = await BadgeService.getBadgeFilePath(participantId, templateId);
    if (!badgeFilePath) {
      badgeFilePath = await BadgeService.generateBadgePDF(participantId, templateId);
    }

    // Send email with badge attachment
    await EmailService.sendBadgeEmail(participantId, badgeFilePath);

    // Mark badge as emailed
    await BadgeService.markBadgeAsEmailed(participantId, templateId);

    res.json({
      message: 'Badge emailed successfully',
      participantId,
      templateId
    });
  } catch (error) {
    console.error('Badge email error:', error);
    res.status(500).json({ error: 'Failed to email badge' });
  }
});

/**
 * @swagger
 * /api/badges/participant/{participantId}:
 *   get:
 *     summary: Get badges for participant
 *     tags: [Badges]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: participantId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of participant badges
 */
router.get('/participant/:participantId', async (req: any, res: any) => {
  try {
    const participantId = parseInt(req.params.participantId);

    const badges = await Badge.findAll({
      where: { participantId },
      include: [
        {
          model: BadgeTemplate,
          as: 'badgeTemplate'
        },
        {
          model: Participant,
          as: 'participant'
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      badges,
      total: badges.length
    });
  } catch (error) {
    console.error('Get participant badges error:', error);
    res.status(500).json({ error: 'Failed to fetch badges' });
  }
});

/**
 * @swagger
 * /api/badges/print/{participantId}/{templateId}:
 *   post:
 *     summary: Mark badge as printed
 *     tags: [Badges]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: participantId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: templateId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Badge marked as printed
 */
router.post('/print/:participantId/:templateId', async (req: any, res: any) => {
  try {
    const participantId = parseInt(req.params.participantId);
    const templateId = parseInt(req.params.templateId);

    await BadgeService.markBadgeAsPrinted(participantId, templateId);

    res.json({
      message: 'Badge marked as printed',
      participantId,
      templateId
    });
  } catch (error) {
    console.error('Mark badge printed error:', error);
    res.status(500).json({ error: 'Failed to mark badge as printed' });
  }
});

export = router;