import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import dotenv from 'dotenv';
dotenv.config({ path: __dirname + '/.env' });

import { sequelize } from './config/database';
import { EmailService } from './services/EmailService';
import { ReminderScheduler } from './services/ReminderScheduler';

// Load environment variables

const app = express();

const PORT = parseInt(process.env.PORT || '5000');

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false // Disable for Swagger UI
}));
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-domain.com'] 
    : ['http://localhost:3000', 'http://0.0.0.0:5000'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TouchEvent API',
      version: '1.0.0',
      description: 'Event management system with registration, badges, and check-ins',
    },
    servers: [
      {
        url: process.env.NODE_ENV === 'production' 
          ? 'https://your-domain.com'
          : `http://localhost:${PORT}`,
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'], // Path to the API files
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Routes
try {
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api/organizers', require('./routes/organizers'));
  app.use('/api/events', require('./routes/events'));
  app.use('/api/participants', require('./routes/participants'));
  app.use('/api/badges', require('./routes/badges'));
  app.use('/api/kiosk', require('./routes/kiosk-enhanced'));
  app.use('/api/forms', require('./routes/forms'));
  app.use('/api/reports', require('./routes/reports'));
  app.use('/api/reminders', require('./routes/reminders'));
  console.log('✅ API routes loaded successfully');
} catch (error) {
  console.error('❌ Error loading API routes:', error);
}

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
});

// 404 handler  
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Database connection and server start
async function startServer() {
  try {
    // Test database connection
    await sequelize.authenticate();
    console.log('✅ Database connection established successfully.');

    // Sync database models
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ force: false }); // Set to true to reset database
      console.log('✅ Database models synchronized.');
    }

    // Initialize email service (optional - only if SMTP credentials are provided)
    try {
      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        await EmailService.initializeTransporter();
      } else {
        console.log('ℹ️  SMTP credentials not provided - email service disabled');
      }
    } catch (emailError) {
      console.log('⚠️  Email service initialization failed - continuing without email functionality');
    }

    // Initialize reminder scheduler for automated reminders
    ReminderScheduler.initialize();

    // Start server
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 TouchEvent server running on http://0.0.0.0:${PORT}`);
      console.log(`📚 API Documentation available at http://0.0.0.0:${PORT}/api-docs`);
      console.log(`🏥 Health check available at http://0.0.0.0:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Unable to start server:', error);
    process.exit(1);
  }
}

startServer();

