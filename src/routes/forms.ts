import express from 'express';
import { authenticateToken, requireOrganizer } from '../middleware/auth';
import { RegistrationForm } from '../models/RegistrationForm';
import { RegistrationFormField } from '../models/RegistrationFormField';
import { UserType } from '../models/UserType';
import { Event } from '../models/Event';
import { validateEntity } from '../utils/validation';

const router = express.Router();
router.use(authenticateToken as any);
router.use(requireOrganizer as any);

/**
 * @swagger
 * /api/forms:
 *   post:
 *     summary: Create a new registration form
 *     tags: [Forms]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - userTypeId
 *               - eventId
 *             properties:
 *               name:
 *                 type: string
 *               userTypeId:
 *                 type: integer
 *               eventId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Registration form created successfully
 */
router.post('/', async (req: any, res: any) => {
  try {
    const { name, userTypeId, eventId } = req.body;

    // Verify organizer owns the event  
    const event = await Event.findOne({
      where: { id: eventId, organizerId: req.user.organizerId }
    });

    if (!event) {
      return res.status(403).json({ error: 'Event not found or access denied' });
    }

    const form = await RegistrationForm.create({
      name,
      userTypeId,
      eventId
    });

    res.status(201).json({
      message: 'Registration form created successfully',
      form
    });
  } catch (error) {
    console.error('Create form error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/forms/{formId}/fields:
 *   post:
 *     summary: Add a field to a registration form
 *     tags: [Forms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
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
 *               - label
 *               - type
 *             properties:
 *               label:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [TEXT, EMAIL, NUMBER, SELECT, CHECKBOX, DATE]
 *               required:
 *                 type: boolean
 *               options:
 *                 type: object
 *               sortOrder:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Form field added successfully
 */
router.post('/:formId/fields', async (req: any, res: any) => {
  try {
    const { formId } = req.params;
    const { label, type, required = false, options, sortOrder = 0 } = req.body;

    // Verify form exists and organizer has access
    const form = await RegistrationForm.findOne({
      where: { id: formId },
      include: [{
        model: Event,
        where: { organizerId: req.user.organizerId }
      }]
    });

    if (!form) {
      return res.status(403).json({ error: 'Form not found or access denied' });
    }

    const field = await RegistrationFormField.create({
      formId: parseInt(formId),
      label,
      type,
      required,
      options,
      sortOrder
    });

    res.status(201).json({
      message: 'Form field added successfully',
      field
    });
  } catch (error) {
    console.error('Add form field error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/forms/{formId}/fields/{fieldId}:
 *   put:
 *     summary: Update a form field
 *     tags: [Forms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: fieldId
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
 *               label:
 *                 type: string
 *               type:
 *                 type: string
 *               required:
 *                 type: boolean
 *               options:
 *                 type: object
 *               sortOrder:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Form field updated successfully
 */
router.put('/:formId/fields/:fieldId', async (req: any, res: any) => {
  try {
    const { formId, fieldId } = req.params;
    const updates = req.body;

    // Verify form exists and organizer has access
    const form = await RegistrationForm.findOne({
      where: { id: formId },
      include: [{
        model: Event,
        where: { organizerId: req.user.organizerId }
      }]
    });

    if (!form) {
      return res.status(403).json({ error: 'Form not found or access denied' });
    }

    const field = await RegistrationFormField.findOne({
      where: { id: fieldId, formId }
    });

    if (!field) {
      return res.status(404).json({ error: 'Form field not found' });
    }

    await field.update(updates);

    res.json({
      message: 'Form field updated successfully',
      field
    });
  } catch (error) {
    console.error('Update form field error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/forms/{formId}/fields/{fieldId}:
 *   delete:
 *     summary: Delete a form field
 *     tags: [Forms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: fieldId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Form field deleted successfully
 */
router.delete('/:formId/fields/:fieldId', async (req: any, res: any) => {
  try {
    const { formId, fieldId } = req.params;

    // Verify form exists and organizer has access
    const form = await RegistrationForm.findOne({
      where: { id: formId },
      include: [{
        model: Event,
        where: { organizerId: req.user.organizerId }
      }]
    });

    if (!form) {
      return res.status(403).json({ error: 'Form not found or access denied' });
    }

    const field = await RegistrationFormField.findOne({
      where: { id: fieldId, formId }
    });

    if (!field) {
      return res.status(404).json({ error: 'Form field not found' });
    }

    await field.destroy();

    res.json({
      message: 'Form field deleted successfully'
    });
  } catch (error) {
    console.error('Delete form field error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/forms/{formId}:
 *   get:
 *     summary: Get form with fields
 *     tags: [Forms]
 *     parameters:
 *       - in: path
 *         name: formId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Form details with fields
 */
router.get('/:formId', async (req: any, res: any) => {
  try {
    const { formId } = req.params;

    const form = await RegistrationForm.findByPk(formId, {
      include: [{
        model: RegistrationFormField,
        as: 'fields',
        order: [['sortOrder', 'ASC']]
      }]
    });

    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }

    res.json({ form });
  } catch (error) {
    console.error('Get form error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;