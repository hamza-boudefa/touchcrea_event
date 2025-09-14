import { Sequelize } from 'sequelize-typescript';
import { SuperAdmin } from '../models/SuperAdmin';
import { Organizer } from '../models/Organizer';
import { Event } from '../models/Event';
import { UserType } from '../models/UserType';
import { RegistrationForm } from '../models/RegistrationForm';
import { RegistrationFormField } from '../models/RegistrationFormField';
import { Participant } from '../models/Participant';
import { ParticipantFieldValue } from '../models/ParticipantFieldValue';
import { CheckIn } from '../models/CheckIn';
import { Report } from '../models/Report';
import { Reminder } from '../models/Reminder';
import { BadgeTemplate } from '../models/BadgeTemplate';
import { Badge } from '../models/Badge';
import { EmailTemplate } from '../models/EmailTemplate';
import { KioskSession } from '../models/KioskSession';

export const sequelize = new Sequelize(process.env.DATABASE_URL!, {
  dialect: 'postgres',
  models: [
    SuperAdmin,
    Organizer,
    Event,
    UserType,
    RegistrationForm,
    RegistrationFormField,
    Participant,
    ParticipantFieldValue,
    CheckIn,
    Report,
    Reminder,
    BadgeTemplate,
    Badge,
    EmailTemplate,
    KioskSession
  ],
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
});