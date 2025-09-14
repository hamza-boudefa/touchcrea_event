import express from 'express';
import { authenticateToken, requireOrganizer } from '../middleware/auth';
import { Reminder } from '../models/Reminder';
import { Event } from '../models/Event';
import { Participant } from '../models/Participant';
import { EmailService } from '../services/EmailService';
import { EmailTemplate } from '../models/EmailTemplate';
import { ParticipantFieldValue } from '../models/ParticipantFieldValue';
import { RegistrationFormField } from '../models/RegistrationFormField';

const router = express.Router();
router.use(authenticateToken as any);
router.use(requireOrganizer as any);

/**
 * @swagger
 * /api/reminders:
 *   post:
 *     summary: Schedule a reminder for an event
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - eventId
 *               - scheduledAt
 *               - subject
 *               - body
 *             properties:
 *               eventId:
 *                 type: integer
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *               subject:
 *                 type: string
 *               body:
 *                 type: string
 *               emailTemplateId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Reminder scheduled successfully
 */
router.post('/', async (req: any, res: any) => {
  try {
    const { eventId, scheduledAt, subject, body, emailTemplateId } = req.body;

    // Verify organizer owns the event
    const event = await Event.findOne({
      where: { 
        id: eventId,
        organizerId: req.user.organizerId || req.user.id
      }
    });

    if (!event) {
      return res.status(403).json({ error: 'Event not found or access denied' });
    }

    const reminder = await Reminder.create({
      eventId,
      scheduledAt: new Date(scheduledAt),
      subject,
      body,
      emailTemplateId
    });

    res.status(201).json({
      message: 'Reminder scheduled successfully',
      reminder
    });
  } catch (error) {
    console.error('Schedule reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/reminders/events/{eventId}:
 *   get:
 *     summary: Get all reminders for an event
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of reminders for the event
 */
router.get('/events/:eventId', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;

    // Verify organizer owns the event
    const event = await Event.findOne({
      where: { 
        id: eventId,
        organizerId: req.user.organizerId || req.user.id
      }
    });

    if (!event) {
      return res.status(403).json({ error: 'Event not found or access denied' });
    }

    const reminders = await Reminder.findAll({
      where: { eventId },
      include: [{
        model: EmailTemplate,
        required: false
      }],
      order: [['scheduledAt', 'ASC']]
    });

    res.json({ reminders });
  } catch (error) {
    console.error('Get reminders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/reminders/{reminderId}/send:
 *   post:
 *     summary: Send reminder immediately
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reminderId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Reminder sent successfully
 */
router.post('/:reminderId/send', async (req: any, res: any) => {
  try {
    const { reminderId } = req.params;

    const reminder = await Reminder.findOne({
      where: { id: reminderId },
      include: [{
        model: Event,
        where: { organizerId: req.user.organizerId || req.user.id }
      }]
    });

    if (!reminder) {
      return res.status(403).json({ error: 'Reminder not found or access denied' });
    }

    // Get all participants for this event
    const participants = await Participant.findAll({
      where: { eventId: reminder.eventId },
      include: [{
        model: ParticipantFieldValue,
        include: [{
          model: RegistrationFormField,
          where: { type: 'EMAIL' },
          required: false
        }]
      }]
    });

    let sentCount = 0;
    let failedCount = 0;

    // Send reminder to each participant
    for (const participant of participants) {
      try {
        // Get participant's email from field values
        const emailField = participant.fieldValues?.find(
          (fv: any) => fv.RegistrationFormField?.type === 'EMAIL'
        );

        if (emailField?.value) {
          await EmailService.sendEmail(
            emailField.value,
            reminder.subject,
            reminder.body
          );
          sentCount++;
        }
      } catch (emailError) {
        console.error(`Failed to send reminder to participant ${participant.id}:`, emailError);
        failedCount++;
      }
    }

    // Update reminder status
    await reminder.update({
      status: 'SENT',
      sentAt: new Date(),
      sentCount,
      failedCount
    });

    res.json({
      message: 'Reminder sent successfully',
      sentCount,
      failedCount,
      totalParticipants: participants.length
    });
  } catch (error) {
    console.error('Send reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/reminders/{reminderId}:
 *   put:
 *     summary: Update a reminder
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reminderId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *               subject:
 *                 type: string
 *               body:
 *                 type: string
 *     responses:
 *       200:
 *         description: Reminder updated successfully
 */
router.put('/:reminderId', async (req: any, res: any) => {
  try {
    const { reminderId } = req.params;
    const updates = req.body;

    const reminder = await Reminder.findOne({
      where: { id: reminderId },
      include: [{
        model: Event,
        where: { organizerId: req.user.organizerId || req.user.id }
      }]
    });

    if (!reminder) {
      return res.status(403).json({ error: 'Reminder not found or access denied' });
    }

    if (reminder.status === 'SENT') {
      return res.status(400).json({ error: 'Cannot update a reminder that has already been sent' });
    }

    await reminder.update(updates);

    res.json({
      message: 'Reminder updated successfully',
      reminder
    });
  } catch (error) {
    console.error('Update reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/reminders/{reminderId}:
 *   delete:
 *     summary: Delete a reminder
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reminderId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Reminder deleted successfully
 */
router.delete('/:reminderId', async (req: any, res: any) => {
  try {
    const { reminderId } = req.params;

    const reminder = await Reminder.findOne({
      where: { id: reminderId },
      include: [{
        model: Event,
        where: { organizerId: req.user.organizerId || req.user.id }
      }]
    });

    if (!reminder) {
      return res.status(403).json({ error: 'Reminder not found or access denied' });
    }

    await reminder.destroy();

    res.json({
      message: 'Reminder deleted successfully'
    });
  } catch (error) {
    console.error('Delete reminder error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;