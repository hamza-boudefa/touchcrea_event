import express from 'express';
import { authenticateToken, requireOrganizer } from '../middleware/auth';
import { Event } from '../models/Event';
import { Participant } from '../models/Participant';
import { CheckIn } from '../models/CheckIn';
import { Report } from '../models/Report';
import { UserType } from '../models/UserType';
import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { ParticipantFieldValue } from '../models/ParticipantFieldValue';
import { RegistrationFormField } from '../models/RegistrationFormField';

const router = express.Router();
router.use(authenticateToken as any);
router.use(requireOrganizer as any);

/**
 * @swagger
 * /api/reports/events/{eventId}/dashboard:
 *   get:
 *     summary: Get event dashboard metrics
 *     tags: [Reports]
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
 *         description: Dashboard metrics for the event
 */
router.get('/events/:eventId/dashboard', async (req: any, res: any) => {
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

    // Get registration metrics
    const totalRegistrations = await Participant.count({
      where: { eventId }
    });

    const totalCheckIns = await CheckIn.count({
      where: { eventId }
    });

    const checkedInParticipants = await Participant.count({
      where: { 
        eventId,
        status: 'CHECKED_IN'
      }
    });

    const noShows = totalRegistrations - checkedInParticipants;

    // Registration by user type
    const registrationsByUserType = await Participant.findAll({
      where: { eventId },
      include: [{
        model: UserType,
        attributes: ['id', 'name']
      }],
      attributes: [
        'userTypeId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['userTypeId', 'UserType.id', 'UserType.name'],
      raw: true
    });

    // Check-ins over time (last 24 hours)
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const checkInsOverTime = await CheckIn.findAll({
      where: {
        eventId,
        checkInTime: {
          [Op.gte]: last24Hours
        }
      },
      attributes: [
        [sequelize.fn('DATE_TRUNC', 'hour', sequelize.col('checkInTime')), 'hour'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: [sequelize.fn('DATE_TRUNC', 'hour', sequelize.col('checkInTime'))],
      order: [[sequelize.fn('DATE_TRUNC', 'hour', sequelize.col('checkInTime')), 'ASC']],
      raw: true
    });

    // Recent check-ins
    const recentCheckIns = await CheckIn.findAll({
      where: { eventId },
      include: [{
        model: Participant,
        include: [{
          model: UserType,
          attributes: ['name']
        }]
      }],
      order: [['checkInTime', 'DESC']],
      limit: 10
    });

    const dashboardData = {
      overview: {
        totalRegistrations,
        totalCheckIns,
        checkedInParticipants,
        noShows,
        checkInRate: totalRegistrations > 0 ? 
          Math.round((checkedInParticipants / totalRegistrations) * 100) : 0
      },
      registrationsByUserType,
      checkInsOverTime,
      recentCheckIns
    };

    res.json(dashboardData);
  } catch (error) {
    console.error('Dashboard metrics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/reports/events/{eventId}/export:
 *   get:
 *     summary: Export event participants to Excel
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [excel, csv]
 *           default: excel
 *     responses:
 *       200:
 *         description: Exported file
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 */
router.get('/events/:eventId/export', async (req: any, res: any) => {
  try {
    const { eventId } = req.params;
    const { format = 'excel' } = req.query;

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

    // Get participants with all their data
    const participants = await Participant.findAll({
      where: { eventId },
      include: [
        {
          model: UserType,
          attributes: ['name']
        },
        {
          model: ParticipantFieldValue,
          include: [{
            model: RegistrationFormField,
            attributes: ['label', 'type']
          }]
        },
        {
          model: CheckIn,
          attributes: ['checkInTime', 'method'],
          order: [['checkInTime', 'DESC']],
          limit: 1
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    if (format === 'csv') {
      // CSV Export
      const csvData = generateCSVExport(participants);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${event.title}-participants.csv"`);
      res.send(csvData);
    } else {
      // Excel Export using ExcelJS
      const ExcelJS = require('exceljs');
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Participants');

      // Add headers
      const headers = [
        'ID', 'User Type', 'Registration Date', 'Status', 'QR Code', 
        'Check-in Time', 'Check-in Method'
      ];
      
      // Add dynamic field headers
      const fieldLabels = new Set<string>();
      participants.forEach(participant => {
        participant.fieldValues?.forEach((fieldValue: any) => {
          fieldLabels.add(fieldValue.RegistrationFormField.label);
        });
      });
      headers.push(...Array.from(fieldLabels));

      worksheet.addRow(headers);

      // Add data rows
      participants.forEach(participant => {
        const fieldValues: { [key: string]: string } = {};
        participant.fieldValues?.forEach((fieldValue: any) => {
          fieldValues[fieldValue.RegistrationFormField.label] = fieldValue.value || '';
        });

        const checkIn = participant.checkIns?.[0];
        const row = [
          participant.id,
          participant.userType?.name || '',
          participant.createdAt,
          participant.status,
          participant.qrCodeData,
          checkIn ? checkIn.checkInTime : '',
          checkIn ? checkIn.method : '',
          ...Array.from(fieldLabels).map(label => fieldValues[label] || '')
        ];
        worksheet.addRow(row);
      });

      // Set response headers for Excel download
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${event.title}-participants.xlsx"`);

      // Send Excel file
      await workbook.xlsx.write(res);
      res.end();
    }
  } catch (error) {
    console.error('Export participants error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/reports/events/{eventId}/summary:
 *   post:
 *     summary: Generate and save event report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       201:
 *         description: Report generated successfully
 */
router.post('/events/:eventId/summary', async (req: any, res: any) => {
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

    const totalRegistrations = await Participant.count({
      where: { eventId }
    });

    const totalCheckIns = await Participant.count({
      where: { 
        eventId,
        status: 'CHECKED_IN'
      }
    });

    const noShows = totalRegistrations - totalCheckIns;

    // Create or update report
    const [report] = await Report.findOrCreate({
      where: { eventId },
      defaults: {
        eventId,
        totalRegistrations,
        totalCheckIns,
        noShows
      }
    });

    if (!report.isNewRecord) {
      await report.update({
        totalRegistrations,
        totalCheckIns,
        noShows
      });
    }

    res.status(201).json({
      message: 'Report generated successfully',
      report
    });
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function to generate CSV export
function generateCSVExport(participants: any[]): string {
  if (participants.length === 0) {
    return 'No participants found';
  }

  // Get all unique field labels for headers
  const fieldLabels = new Set<string>();
  participants.forEach(participant => {
    participant.fieldValues?.forEach((fieldValue: any) => {
      fieldLabels.add(fieldValue.RegistrationFormField.label);
    });
  });

  // Create CSV headers
  const headers = [
    'ID',
    'User Type',
    'Registration Date',
    'Status',
    'QR Code',
    'Check-in Time',
    'Check-in Method',
    ...Array.from(fieldLabels)
  ];

  // Create CSV rows
  const rows = participants.map(participant => {
    const fieldValues: { [key: string]: string } = {};
    participant.fieldValues?.forEach((fieldValue: any) => {
      fieldValues[fieldValue.RegistrationFormField.label] = fieldValue.value || '';
    });

    const checkIn = participant.checkIns?.[0];

    return [
      participant.id,
      participant.userType?.name || '',
      new Date(participant.createdAt).toISOString(),
      participant.status,
      participant.qrCodeData,
      checkIn ? new Date(checkIn.checkInTime).toISOString() : '',
      checkIn ? checkIn.method : '',
      ...Array.from(fieldLabels).map(label => fieldValues[label] || '')
    ];
  });

  // Convert to CSV format
  const csvContent = [headers, ...rows]
    .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  return csvContent;
}

module.exports = router;