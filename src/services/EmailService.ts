import nodemailer from 'nodemailer';
import { EmailTemplate } from '../models/EmailTemplate';
import { Participant } from '../models/Participant';
import { ParticipantFieldValue } from '../models/ParticipantFieldValue';
import { RegistrationFormField } from '../models/RegistrationFormField';
import { Event } from '../models/Event';
import { UserType } from '../models/UserType';

export class EmailService {
  private static transporter: nodemailer.Transporter;

  static async initializeTransporter(): Promise<void> {
    try {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      // Verify connection configuration
      await this.transporter.verify();
      console.log('✅ Email service initialized successfully');
    } catch (error) {
      console.error('❌ Email service initialization failed:', error);
      throw new Error('Failed to initialize email service');
    }
  }

  static async getTransporter(): Promise<nodemailer.Transporter> {
    if (!this.transporter) {
      await this.initializeTransporter();
    }
    return this.transporter;
  }

  static async sendEmail(
    to: string, 
    subject: string, 
    html: string, 
    attachments?: any[]
  ): Promise<void> {
    try {
      const transporter = await this.getTransporter();
      
      const mailOptions = {
        from: process.env.SMTP_USER,
        to,
        subject,
        html,
        attachments: attachments || []
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', result.messageId);
    } catch (error) {
      console.error('Failed to send email:', error);
      throw new Error('Failed to send email');
    }
  }

  static async sendTemplateEmail(
    participantId: number, 
    templateId: number, 
    attachmentPath?: string
  ): Promise<void> {
    try {
      // Fetch participant data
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
          },
          {
            model: Event,
            as: 'event'
          },
          {
            model: UserType,
            as: 'userType'
          }
        ]
      });

      if (!participant) {
        throw new Error('Participant not found');
      }

      // Fetch email template
      const template = await EmailTemplate.findByPk(templateId);
      if (!template) {
        throw new Error('Email template not found');
      }

      // Extract participant data for template variables
      const participantData: any = {
        eventTitle: participant.event?.title || 'Event',
        eventDate: participant.event?.date ? new Date(participant.event.date).toLocaleDateString() : '',
        eventLocation: participant.event?.location || '',
        userType: participant.userType?.name || 'Participant',
        qrCode: participant.qrCodeData
      };

      // Get participant field values
      participant.fieldValues?.forEach(fieldValue => {
        const fieldLabel = fieldValue.formField?.label?.toLowerCase().replace(/\s+/g, '_');
        if (fieldLabel) {
          participantData[fieldLabel] = fieldValue.value;
        }
      });

      // Get participant email
      const participantEmail = participantData.email || participantData.email_address;
      if (!participantEmail) {
        throw new Error('Participant email not found');
      }

      // Process template variables
      let processedSubject = template.subject;
      let processedBody = template.body;

      // Replace template variables
      Object.entries(participantData).forEach(([key, value]) => {
        const placeholder = `{{${key}}}`;
        processedSubject = processedSubject.replace(new RegExp(placeholder, 'g'), String(value || ''));
        processedBody = processedBody.replace(new RegExp(placeholder, 'g'), String(value || ''));
      });

      // Add basic HTML styling if not present
      if (!processedBody.includes('<html>')) {
        const colors = template.colors as any || {};
        const primaryColor = colors.primary || '#007bff';
        const backgroundColor = colors.background || '#ffffff';
        
        processedBody = `
          <html>
            <body style="font-family: Arial, sans-serif; background-color: ${backgroundColor}; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto;">
                ${template.logo ? `<img src="${template.logo}" alt="Logo" style="max-width: 200px; margin-bottom: 20px;">` : ''}
                <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                  ${processedBody}
                </div>
                <div style="text-align: center; margin-top: 20px; color: #666; font-size: 12px;">
                  <p>This is an automated email from ${participantData.eventTitle}</p>
                </div>
              </div>
            </body>
          </html>
        `;
      }

      // Prepare attachments
      const attachments: any[] = [];
      if (attachmentPath) {
        attachments.push({
          filename: 'badge.pdf',
          path: attachmentPath
        });
      }

      // Send email
      await this.sendEmail(participantEmail, processedSubject, processedBody, attachments);

    } catch (error) {
      console.error('Failed to send template email:', error);
      throw new Error('Failed to send template email');
    }
  }

  static async sendWelcomeEmail(participantId: number): Promise<void> {
    try {
      const participant = await Participant.findByPk(participantId, {
        include: [
          {
            model: UserType,
            as: 'userType',
            include: [
              {
                model: EmailTemplate,
                as: 'emailTemplates',
                where: { type: 'WELCOME' }
              }
            ]
          }
        ]
      });

      if (participant?.userType?.emailTemplates?.[0]) {
        await this.sendTemplateEmail(participantId, participant.userType.emailTemplates[0].id);
      }
    } catch (error) {
      console.error('Failed to send welcome email:', error);
    }
  }

  static async sendReminderEmail(participantId: number): Promise<void> {
    try {
      const participant = await Participant.findByPk(participantId, {
        include: [
          {
            model: UserType,
            as: 'userType',
            include: [
              {
                model: EmailTemplate,
                as: 'emailTemplates',
                where: { type: 'REMINDER' }
              }
            ]
          }
        ]
      });

      if (participant?.userType?.emailTemplates?.[0]) {
        await this.sendTemplateEmail(participantId, participant.userType.emailTemplates[0].id);
      }
    } catch (error) {
      console.error('Failed to send reminder email:', error);
    }
  }

  static async sendBadgeEmail(participantId: number, badgeFilePath: string): Promise<void> {
    try {
      const participant = await Participant.findByPk(participantId, {
        include: [
          {
            model: UserType,
            as: 'userType',
            include: [
              {
                model: EmailTemplate,
                as: 'emailTemplates',
                where: { type: 'BADGE' }
              }
            ]
          }
        ]
      });

      if (participant?.userType?.emailTemplates?.[0]) {
        await this.sendTemplateEmail(participantId, participant.userType.emailTemplates[0].id, badgeFilePath);
      }
    } catch (error) {
      console.error('Failed to send badge email:', error);
    }
  }
}