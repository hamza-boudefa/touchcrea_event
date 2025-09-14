import express from 'express';
import rateLimit from 'express-rate-limit';
import { KioskSession } from '../models/KioskSession';
import { Event } from '../models/Event';
import { Participant } from '../models/Participant';
import { ParticipantFieldValue } from '../models/ParticipantFieldValue';
import { RegistrationForm } from '../models/RegistrationForm';
import { RegistrationFormField } from '../models/RegistrationFormField';
import { UserType } from '../models/UserType';
import { CheckIn } from '../models/CheckIn';
import { BadgeService } from '../services/BadgeService';
import { Badge } from '../models/Badge';
import { BadgeTemplate } from '../models/BadgeTemplate';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Rate limiting specifically for kiosk routes
const kioskRateLimit = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // Limit each IP to 20 requests per windowMs for kiosk operations
  message: 'Too many kiosk operations, please try again later.',
  standardHeaders: true,
  legacyHeaders: false
});

router.use(kioskRateLimit);

/**
 * @swagger
 * /api/kiosk/{eventId}/session:
 *   post:
 *     summary: Create a new kiosk session
 *     tags: [Kiosk]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - location
 *             properties:
 *               location:
 *                 type: string
 *     responses:
 *       201:
 *         description: Kiosk session created successfully
 */
router.post('/:eventId/session', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;
    const { location } = req.body;

    const event = await Event.findByPk(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const session = await KioskSession.create({
      eventId: parseInt(eventId),
      location,
      status: 'ACTIVE',
      lastActivity: new Date()
    });

    res.status(201).json({
      message: 'Kiosk session created successfully',
      session: {
        id: session.id,
        eventId: session.eventId,
        location: session.location,
        status: session.status
      }
    });
  } catch (error) {
    console.error('Create kiosk session error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/kiosk/{eventId}/register:
 *   post:
 *     summary: Register a participant on-site via kiosk
 *     tags: [Kiosk]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userTypeId
 *               - formData
 *             properties:
 *               userTypeId:
 *                 type: integer
 *               formData:
 *                 type: object
 *               kioskSessionId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Participant registered successfully
 */
router.post('/:eventId/register', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;
    const { userTypeId, formData, kioskSessionId } = req.body;

    const event = await Event.findByPk(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const userType = await UserType.findOne({
      where: { id: userTypeId, eventId },
      include: [{
        model: RegistrationForm,
        include: [{
          model: RegistrationFormField,
          as: 'fields'
        }]
      }]
    });

    if (!userType) {
      return res.status(404).json({ error: 'User type not found' });
    }

    // Create participant
    const participant = await Participant.create({
      eventId: parseInt(eventId),
      userTypeId,
      qrCodeData: uuidv4(),
      status: 'REGISTERED'
    });

    // Save form field values
    const form = userType.registrationForm;
    if (form && form.fields) {
      for (const field of form.fields) {
        const value = formData[field.label] || formData[field.id];
        if (value !== undefined) {
          await ParticipantFieldValue.create({
            participantId: participant.id,
            formFieldId: field.id,
            value: String(value)
          });
        }
      }
    }

    // Generate badge automatically for kiosk registration
    let badge = null;
    try {
      const badgeTemplate = await BadgeTemplate.findOne({
        where: { userTypeId }
      });

      if (badgeTemplate) {
        const badgeFilePath = await BadgeService.generateBadgePDF(participant.id, badgeTemplate.id);
        badge = await Badge.create({
          participantId: participant.id,
          badgeTemplateId: badgeTemplate.id,
          format: 'PDF',
          qrCodeData: participant.qrCodeData,
          filePath: badgeFilePath,
          status: 'GENERATED'
        });
      }
    } catch (badgeError) {
      console.error('Badge generation failed:', badgeError);
      // Continue without badge - not a critical error for registration
    }

    // Update kiosk session activity
    if (kioskSessionId) {
      await KioskSession.update(
        { lastActivity: new Date() },
        { where: { id: kioskSessionId } }
      );
    }

    res.status(201).json({
      message: 'Participant registered successfully via kiosk',
      participant: {
        id: participant.id,
        qrCodeData: participant.qrCodeData,
        status: participant.status,
        userType: userType.name
      },
      badge: badge ? {
        id: badge.id,
        format: badge.format,
        status: badge.status
      } : null
    });
  } catch (error) {
    console.error('Kiosk registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/kiosk/{eventId}/checkin:
 *   post:
 *     summary: Check in a participant via kiosk
 *     tags: [Kiosk]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - qrCodeData
 *             properties:
 *               qrCodeData:
 *                 type: string
 *               kioskSessionId:
 *                 type: integer
 *               reprintBadge:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Participant checked in successfully
 */
router.post('/:eventId/checkin', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;
    const { qrCodeData, kioskSessionId, reprintBadge = false } = req.body;

    const participant = await Participant.findOne({
      where: { 
        qrCodeData, 
        eventId 
      },
      include: [{
        model: UserType,
        attributes: ['name']
      }, {
        model: Badge
      }]
    });

    if (!participant) {
      return res.status(404).json({ error: 'Participant not found' });
    }

    // Check if already checked in
    const existingCheckIn = await CheckIn.findOne({
      where: { 
        participantId: participant.id,
        eventId 
      }
    });

    if (existingCheckIn) {
      return res.status(400).json({ 
        error: 'Participant already checked in',
        checkedInAt: existingCheckIn.checkInTime
      });
    }

    // Create check-in record
    const checkIn = await CheckIn.create({
      participantId: participant.id,
      eventId: parseInt(eventId),
      checkInTime: new Date(),
      method: 'KIOSK',
      location: kioskSessionId ? `Kiosk Session ${kioskSessionId}` : 'Kiosk'
    });

    // Update participant status
    await participant.update({ status: 'CHECKED_IN' });

    // Handle badge reprint if requested
    let badge = participant.badge;
    if (reprintBadge || !badge) {
      try {
        const badgeTemplate = await BadgeTemplate.findOne({
          where: { userTypeId: participant.userTypeId }
        });

        if (badgeTemplate) {
          if (badge) {
            // Update existing badge
            await badge.update({ 
              status: 'PRINTED',
              generatedAt: new Date()
            });
          } else {
            // Generate new badge
            const badgeFilePath = await BadgeService.generateBadgePDF(participant.id, badgeTemplate.id);
        badge = await Badge.create({
          participantId: participant.id,
          badgeTemplateId: badgeTemplate.id,
          format: 'PDF',
          qrCodeData: participant.qrCodeData,
          filePath: badgeFilePath,
          status: 'GENERATED'
        });
          }
        }
      } catch (badgeError) {
        console.error('Badge reprint failed:', badgeError);
      }
    }

    // Update kiosk session activity
    if (kioskSessionId) {
      await KioskSession.update(
        { lastActivity: new Date() },
        { where: { id: kioskSessionId } }
      );
    }

    res.json({
      message: 'Check-in successful',
      participant: {
        id: participant.id,
        userType: participant.userType?.name,
        checkInTime: checkIn.checkInTime,
        method: checkIn.method
      },
      badge: badge ? {
        id: badge.id,
        format: badge.format,
        status: badge.status
      } : null
    });
  } catch (error) {
    console.error('Kiosk check-in error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/kiosk/{eventId}/form:
 *   get:
 *     summary: Get registration form for kiosk display
 *     tags: [Kiosk]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: userTypeId
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Registration form for kiosk
 */
router.get('/:eventId/form', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;
    const { userTypeId } = req.query;

    const event = await Event.findByPk(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    let userTypes;
    if (userTypeId) {
      userTypes = await UserType.findAll({
        where: { id: userTypeId, eventId },
        include: [{
          model: RegistrationForm,
          include: [{
            model: RegistrationFormField,
            as: 'fields',
            order: [['sortOrder', 'ASC']]
          }]
        }]
      });
    } else {
      userTypes = await UserType.findAll({
        where: { eventId },
        include: [{
          model: RegistrationForm,
          include: [{
            model: RegistrationFormField,
            as: 'fields',
            order: [['sortOrder', 'ASC']]
          }]
        }]
      });
    }

    res.json({
      event: {
        id: event.id,
        title: event.title,
        date: event.date,
        location: event.location,
        logo: event.logo,
        colors: event.colors
      },
      userTypes: userTypes.map(ut => ({
        id: ut.id,
        name: ut.name,
        description: ut.description,
        form: ut.registrationForm ? {
          id: ut.registrationForm.id,
          name: ut.registrationForm.name,
          fields: ut.registrationForm.fields
        } : null
      }))
    });
  } catch (error) {
    console.error('Get kiosk form error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/kiosk/sessions/{sessionId}/status:
 *   put:
 *     summary: Update kiosk session status
 *     tags: [Kiosk]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: integer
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
 *                 enum: [ACTIVE, INACTIVE]
 *     responses:
 *       200:
 *         description: Kiosk session status updated
 */
router.put('/sessions/:sessionId/status', async (req: any, res: any) => {
  try {
    const { sessionId } = req.params;
    const { status } = req.body;

    const session = await KioskSession.findByPk(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Kiosk session not found' });
    }

    await session.update({ 
      status,
      lastActivity: new Date() 
    });

    res.json({
      message: 'Kiosk session status updated successfully',
      session: {
        id: session.id,
        status: session.status,
        lastActivity: session.lastActivity
      }
    });
  } catch (error) {
    console.error('Update kiosk session status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;