import { Request } from 'express';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    role: 'SUPER_ADMIN' | 'ORGANIZER';
    organizerId?: number;
  };
}

export interface JwtPayload {
  id: number;
  role: 'SUPER_ADMIN' | 'ORGANIZER';
  organizerId?: number;
}

export interface CreateOrganizerDTO {
  name: string;
  email: string;
  password?: string;
  authProvider: 'LOCAL' | 'GOOGLE' | 'OUTLOOK';
  providerId?: string;
}

export interface CreateEventDTO {
  title: string;
  date: Date;
  location: string;
  logo?: string;
  colors?: string;
}

export interface CreateUserTypeDTO {
  name: string;
  description: string;
  eventId: number;
}

export interface CreateFormFieldDTO {
  label: string;
  type: 'TEXT' | 'EMAIL' | 'NUMBER' | 'SELECT' | 'CHECKBOX' | 'DATE';
  required: boolean;
  options?: string;
}

export interface ParticipantRegistrationDTO {
  userTypeId: number;
  fieldValues: Array<{
    formFieldId: number;
    value: string;
  }>;
}

export interface BadgeTemplateDTO {
  width: number;
  height: number;
  layout: string;
  variables: string;
}

export interface EmailTemplateDTO {
  subject: string;
  body: string;
  colors?: string;
  logo?: string;
}