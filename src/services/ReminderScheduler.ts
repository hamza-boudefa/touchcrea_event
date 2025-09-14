import cron from 'node-cron';
import { Reminder } from '../models/Reminder';
import { Participant } from '../models/Participant';
import { ParticipantFieldValue } from '../models/ParticipantFieldValue';
import { RegistrationFormField } from '../models/RegistrationFormField';
import { Event } from '../models/Event';
import { EmailService } from './EmailService';
import { Op, Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export class ReminderScheduler {
  private static isInitialized = false;
  private static instanceId = `scheduler-${process.pid}-${Date.now()}`;

  static initialize(): void {
    if (this.isInitialized) {
      return;
    }

    // Check for due reminders every minute
    cron.schedule('* * * * *', async () => {
      try {
        await this.processDueReminders();
      } catch (error) {
        console.error('Error processing due reminders:', error);
      }
    });

    this.isInitialized = true;
    console.log(`📅 Reminder scheduler initialized (instance: ${this.instanceId})`);
  }

  private static async processDueReminders(): Promise<void> {
    const now = new Date();
    
    // Find reminders that are due and not being processed by another instance
    const dueReminders = await Reminder.findAll({
      where: {
        scheduledAt: {
          [Op.lte]: now
        },
        status: 'SCHEDULED',
        [Op.or]: [
          { processedBy: null },
          { processedBy: this.instanceId }
        ]
      },
      include: [{
        model: Event,
        attributes: ['id', 'title', 'date']
      }],
      limit: 10 // Process max 10 reminders per run to prevent overload
    });

    if (dueReminders.length === 0) {
      return;
    }

    console.log(`📧 [${this.instanceId}] Processing ${dueReminders.length} due reminders`);

    for (const reminder of dueReminders) {
      await this.processReminderWithLock(reminder);
    }
  }

  private static async processReminderWithLock(reminder: Reminder): Promise<void> {
    const transaction = await sequelize.transaction();

    try {
      // Atomic lock: Update status to SENDING and claim with instanceId
      const [affectedRows] = await Reminder.update(
        { 
          status: 'SENDING', 
          processedBy: this.instanceId 
        },
        {
          where: {
            id: reminder.id,
            status: 'SCHEDULED'
          },
          transaction
        }
      );

      // If no rows affected, another instance claimed this reminder
      if (affectedRows === 0) {
        await transaction.rollback();
        console.log(`📧 [${this.instanceId}] Reminder ${reminder.id} already claimed by another instance`);
        return;
      }

      await transaction.commit();
      
      // Now safely process the reminder
      await this.sendReminder(reminder);

    } catch (error) {
      await transaction.rollback();
      console.error(`[${this.instanceId}] Failed to process reminder ${reminder.id}:`, error);
      
      // Mark as failed with detailed error info
      await reminder.update({
        status: 'FAILED',
        failedReason: error instanceof Error ? error.message : 'Unknown error',
        processedBy: this.instanceId
      });
    }
  }

  private static async sendReminder(reminder: Reminder): Promise<void> {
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

    console.log(`📧 Reminder ${reminder.id} sent to ${sentCount} participants (${failedCount} failed)`);
  }

  static stop(): void {
    // Note: node-cron doesn't provide a direct way to stop all tasks
    // In a production environment, you'd want to track task references
    console.log('📅 Reminder scheduler stopped');
    this.isInitialized = false;
  }
}