import express, { Response } from 'express';
import { authenticateToken, requireSuperAdmin } from '../middleware/auth';
import { Organizer } from '../models/Organizer';
import { Event } from '../models/Event';
import { Participant } from '../models/Participant';
import { AuthRequest } from '../types';

const router = express.Router();

// Apply authentication middleware to all admin routes
router.use(authenticateToken as any);
router.use(requireSuperAdmin as any);

/**
 * @swagger
 * /api/admin/organizers:
 *   get:
 *     summary: Get all organizers
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, APPROVED, BANNED]
 *         description: Filter by organizer status
 *     responses:
 *       200:
 *         description: List of organizers
 */


router.get('/organizers', async (req: any, res: any) => {
  try {
    const { status } = req.query;
    
    const where: any = {};
    if (status) {
      where.status = status;
    }

    const organizers = await Organizer.findAll({
      where,
      attributes: { exclude: ['passwordHash'] },
      include: [
        {
          model: Event,
          as: 'events',
          attributes: ['id', 'title', 'date', 'location']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      organizers,
      total: organizers.length
    });
  } catch (error) {
    console.error('Get organizers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/admin/organizers/{id}/approve:
 *   put:
 *     summary: Approve an organizer
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Organizer approved successfully
 *       404:
 *         description: Organizer not found
 */
router.put('/organizers/:id/approve', async (req: any, res: any) => {
  try {
    const { id } = req.params;

    const organizer = await Organizer.findByPk(id);
    if (!organizer) {
      return res.status(404).json({ error: 'Organizer not found' });
    }

    organizer.status = 'APPROVED';
    organizer.approvedBy = req.user!.id;
    organizer.approvedAt = new Date();
    await organizer.save();

    res.json({
      message: 'Organizer approved successfully',
      organizer: {
        id: organizer.id,
        name: organizer.name,
        email: organizer.email,
        status: organizer.status,
        approvedBy: organizer.approvedBy,
        approvedAt: new Date()
      }
    });
  } catch (error) {
    console.error('Approve organizer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/admin/organizers/{id}/ban:
 *   put:
 *     summary: Ban an organizer
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Organizer banned successfully
 *       404:
 *         description: Organizer not found
 */
router.put('/organizers/:id/ban', async (req: any, res: any) => {
  try {
    const { id } = req.params;

    const organizer = await Organizer.findByPk(id);
    if (!organizer) {
      return res.status(404).json({ error: 'Organizer not found' });
    }

    organizer.status = 'BANNED';
    await organizer.save();

    res.json({
      message: 'Organizer banned successfully',
      organizer: {
        id: organizer.id,
        name: organizer.name,
        email: organizer.email,
        status: organizer.status
      }
    });
  } catch (error) {
    console.error('Ban organizer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     summary: Get system statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: System statistics
 */
router.get('/stats', async (req: any, res: any) => {
  try {
    const [
      totalOrganizers,
      pendingOrganizers,
      totalEvents,
      totalParticipants
    ] = await Promise.all([
      Organizer.count(),
      Organizer.count({ where: { status: 'PENDING' } }),
      Event.count(),
      Participant.count()
    ]);

    res.json({
      stats: {
        totalOrganizers,
        pendingOrganizers,
        totalEvents,
        totalParticipants
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/admin/organizers/{id}/metrics:
 *   get:
 *     summary: Get detailed metrics for a specific organizer
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Organizer metrics
 */
router.get('/organizers/:id/metrics', async (req: any, res: any) => {
  try {
    const { id } = req.params;

    const organizer = await Organizer.findByPk(id, {
      include: [{
        model: Event,
        as: 'events',
        include: [{
          model: Participant,
          as: 'participants'
        }]
      }]
    });

    if (!organizer) {
      return res.status(404).json({ error: 'Organizer not found' });
    }

    const metrics = {
      organizer: {
        id: organizer.id,
        name: organizer.name,
        email: organizer.email,
        status: organizer.status,
        joinedAt: organizer.createdAt
      },
      events: {
        total: organizer.events?.length || 0,
        upcoming: organizer.events?.filter(e => new Date(e.date) > new Date()).length || 0,
        past: organizer.events?.filter(e => new Date(e.date) <= new Date()).length || 0
      },
      participants: {
        total: organizer.events?.reduce((sum, event) => sum + (event.participants?.length || 0), 0) || 0,
        byEvent: organizer.events?.map(event => ({
          eventId: event.id,
          eventTitle: event.title,
          participantCount: event.participants?.length || 0
        })) || []
      }
    };

    res.json(metrics);
  } catch (error) {
    console.error('Get organizer metrics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;