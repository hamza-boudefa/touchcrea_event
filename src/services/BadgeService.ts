import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { BadgeTemplate } from '../models/BadgeTemplate';
import { Badge } from '../models/Badge';
import { Participant } from '../models/Participant';
import { ParticipantFieldValue } from '../models/ParticipantFieldValue';
import { RegistrationFormField } from '../models/RegistrationFormField';

export class BadgeService {
  private static readonly BADGE_DIR = process.env.BADGE_DIR || 'badges';

  static async ensureBadgeDirectory(): Promise<void> {
    const dir = path.join(process.cwd(), this.BADGE_DIR);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  static async generateQRCode(data: string): Promise<string> {
    try {
      return await QRCode.toDataURL(data, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        margin: 1,
        width: 200
      });
    } catch (error) {
      console.error('QR Code generation failed:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  static async generateBadgePDF(participantId: number, badgeTemplateId: number): Promise<string> {
    try {
      await this.ensureBadgeDirectory();

      // Fetch participant data with all related information
      const participant = await Participant.findByPk(participantId, {
        include: [
          {
            model: ParticipantFieldValue,
            as: 'fieldValues',
            include: [
              {
                model: RegistrationFormField,
                as: 'formField'
              }
            ]
          }
        ]
      });

      if (!participant) {
        throw new Error('Participant not found');
      }

      // Fetch badge template
      const template = await BadgeTemplate.findByPk(badgeTemplateId);
      if (!template) {
        throw new Error('Badge template not found');
      }

      // Generate QR code
      const qrCodeDataUrl = await this.generateQRCode(participant.qrCodeData);
      const qrCodeBuffer = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');

      // Create PDF document
      const doc = new PDFDocument({
        size: [template.width, template.height],
        margins: { top: 20, bottom: 20, left: 20, right: 20 }
      });

      // Generate filename
      const filename = `badge_${participantId}_${Date.now()}.pdf`;
      const filePath = path.join(process.cwd(), this.BADGE_DIR, filename);
      
      // Pipe the PDF to a file
      doc.pipe(fs.createWriteStream(filePath));

      // Extract participant data for template variables
      const participantData: any = {};
      participant.fieldValues?.forEach(fieldValue => {
        const fieldLabel = fieldValue.formField?.label?.toLowerCase().replace(/\s+/g, '_');
        if (fieldLabel) {
          participantData[fieldLabel] = fieldValue.value;
        }
      });

      // Add basic styling
      doc.fontSize(16)
         .fillColor('#333333');

      // Process template layout
      try {
        const layout = JSON.parse(template.layout || '{}');
        const variables = template.variables as any || {};

        // Add event/company logo if available
        if (layout.logo) {
          doc.fontSize(20)
             .text(layout.logo.text || 'EVENT NAME', 50, 50);
        }

        // Add participant name (most common field)
        const nameField = participantData.name || participantData.full_name || 'Participant';
        doc.fontSize(18)
           .fillColor('#000000')
           .text(nameField, 50, 100);

        // Add other participant details
        let yPosition = 140;
        Object.entries(participantData).forEach(([key, value]) => {
          if (key !== 'name' && key !== 'full_name' && value) {
            doc.fontSize(12)
               .fillColor('#666666')
               .text(`${key.replace(/_/g, ' ').toUpperCase()}: ${value}`, 50, yPosition);
            yPosition += 20;
          }
        });

        // Add QR code
        doc.image(qrCodeBuffer, template.width - 120, template.height - 120, { width: 100 });

      } catch (layoutError) {
        console.warn('Failed to parse template layout, using default:', layoutError);
        
        // Fallback to simple layout
        doc.fontSize(24)
           .fillColor('#000000')
           .text('EVENT BADGE', 50, 50);

        const nameField = participantData.name || participantData.full_name || 'Participant';
        doc.fontSize(20)
           .text(nameField, 50, 100);

        // Add QR code
        doc.image(qrCodeBuffer, template.width - 120, template.height - 120, { width: 100 });
      }

      // Finalize the PDF
      doc.end();

      // Create badge record
      await Badge.create({
        participantId,
        badgeTemplateId,
        format: 'PDF',
        qrCodeData: participant.qrCodeData,
        filePath: filePath,
        status: 'GENERATED'
      });

      return filePath;
    } catch (error) {
      console.error('Badge generation failed:', error);
      throw new Error('Failed to generate badge PDF');
    }
  }

  static async generateBadgePNG(participantId: number, badgeTemplateId: number): Promise<string> {
    // For now, return PDF path - PNG generation would require additional libraries like Canvas
    // This can be extended with libraries like node-canvas or puppeteer for HTML-to-image conversion
    const pdfPath = await this.generateBadgePDF(participantId, badgeTemplateId);
    
    // Update the badge record to indicate PNG was requested
    const badge = await Badge.findOne({ 
      where: { participantId, badgeTemplateId },
      order: [['createdAt', 'DESC']]
    });
    
    if (badge) {
      badge.format = 'PNG';
      await badge.save();
    }
    
    return pdfPath;
  }

  static async getBadgeFilePath(participantId: number, badgeTemplateId: number): Promise<string | null> {
    const badge = await Badge.findOne({
      where: { participantId, badgeTemplateId },
      order: [['createdAt', 'DESC']]
    });

    return badge?.filePath || null;
  }

  static async markBadgeAsPrinted(participantId: number, badgeTemplateId: number): Promise<void> {
    const badge = await Badge.findOne({
      where: { participantId, badgeTemplateId },
      order: [['createdAt', 'DESC']]
    });

    if (badge) {
      badge.status = 'PRINTED';
      await badge.save();
    }
  }

  static async markBadgeAsEmailed(participantId: number, badgeTemplateId: number): Promise<void> {
    const badge = await Badge.findOne({
      where: { participantId, badgeTemplateId },
      order: [['createdAt', 'DESC']]
    });

    if (badge) {
      badge.status = 'EMAILED';
      await badge.save();
    }
  }
}