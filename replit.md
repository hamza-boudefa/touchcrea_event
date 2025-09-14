# Overview

TouchCrea Event Manager is a comprehensive event management platform that enables organizers to create, manage, and track events with custom registration forms, digital badges, check-ins, and automated reminders. The system supports both online and on-site registration through kiosks, instant badge generation with QR codes, and real-time event reporting. It features multi-tenant architecture with super admin oversight and organizer self-service capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Backend Framework
The application is built on Node.js with Express.js as the web framework, using TypeScript for type safety. The server implements a RESTful API architecture with comprehensive middleware for security, rate limiting, and authentication.

## Database Architecture
- **ORM**: Sequelize-TypeScript provides database modeling and migrations
- **Database**: PostgreSQL for relational data storage
- **Models**: Complete entity relationship modeling with proper foreign keys and associations covering Users (SuperAdmin, Organizer), Events, Participants, Forms, Badges, and Check-ins

## Authentication & Authorization
- **JWT-based authentication** with role-based access control (RBAC)
- **Multi-provider OAuth support** including Google and Microsoft authentication via Passport.js
- **Password encryption** using bcryptjs for local authentication
- **Middleware protection** for route-level authorization (Super Admin vs Organizer permissions)

## File Generation & Processing
- **PDF Badge Generation**: PDFKit for creating custom badge layouts with QR codes
- **QR Code Generation**: Built-in QR code generation for participant check-ins
- **Excel Export**: ExcelJS for participant data exports
- **CSV Processing**: Fast-CSV for data import/export operations

## Email & Notification System
- **Nodemailer integration** for SMTP-based email delivery
- **Template engine** for customizable email designs with dynamic variables
- **Automated reminders** using node-cron for scheduled email notifications
- **Badge delivery** via email attachments (PDF/PNG formats)

## Kiosk System
- **Stateless kiosk sessions** for on-site registration and check-ins
- **Rate limiting** specifically configured for kiosk operations
- **Real-time badge printing** integration for instant participant processing
- **Session management** without requiring user authentication

## Security Implementation
- **Helmet.js** for HTTP security headers
- **CORS protection** with environment-specific origin whitelisting
- **Express rate limiting** to prevent API abuse
- **Input validation** using class-validator decorators
- **SQL injection protection** through Sequelize ORM parameterized queries

## API Documentation
- **Swagger/OpenAPI integration** using swagger-jsdoc and swagger-ui-express
- **Comprehensive endpoint documentation** with request/response schemas
- **Interactive API testing** interface for development and debugging

# External Dependencies

## Core Infrastructure
- **PostgreSQL Database**: Primary data storage with pg driver and pg-hstore for JSON data types
- **SMTP Email Service**: Configurable email provider (Gmail by default) for transactional emails and notifications

## Authentication Providers
- **Google OAuth 2.0**: Via passport-google-oauth20 for organizer authentication
- **Microsoft OAuth**: Via passport-microsoft for enterprise integration
- **JWT Token Management**: Self-managed using jsonwebtoken library

## File & Document Services
- **Badge Generation**: Self-hosted using PDFKit and QRCode libraries
- **File Storage**: Local filesystem storage for generated badges and uploads
- **Excel/CSV Processing**: Client-side processing using ExcelJS and Fast-CSV

## Development & Monitoring
- **Swagger UI**: API documentation and testing interface
- **Nodemon**: Development server with hot-reload capabilities
- **TypeScript Compiler**: Build system for production deployment

## Optional Integrations
- **Printer Integration**: Kiosk badge printing support (hardware-dependent)
- **QR Code Scanners**: Mobile or dedicated scanner support for check-ins
- **Cloud Storage**: Configurable for badge file storage (currently filesystem-based)