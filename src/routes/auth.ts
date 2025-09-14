import express from 'express';
import { AuthService } from '../services/AuthService';
import { SuperAdmin } from '../models/SuperAdmin';
import { Organizer } from '../models/Organizer';
import { validateEntity } from '../utils/validation';

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *         password:
 *           type: string
 *           minLength: 6
 *     LoginResponse:
 *       type: object
 *       properties:
 *         token:
 *           type: string
 *         user:
 *           type: object
 */

/**
 * @swagger
 * /api/auth/superadmin/login:
 *   post:
 *     summary: Super Admin login
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       401:
 *         description: Invalid credentials
 */
router.post('/createAdmin',async(req:any,res:any)=>{
  try {
    const superAdmin = await SuperAdmin.create({
      name: 'Super Administrator',
      email: 'admin@example.com',
      passwordHash: '$2a$12$nt/lk4GmWDBd.NQq2zsmve6w3LXJXqWR9uxCcnKE9dpRScrsAoRnu', // 123
      role: 'SUPER_ADMIN',
      status: 'ACTIVE'
    });
    
    console.log('Super admin created successfully:', superAdmin.toJSON());
  } catch (error) {
    console.error('Error creating super admin:', error);
  }
})

router.post('/superadmin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
console.log(password)
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await AuthService.authenticateSuperAdmin(email, password);
    if (!result) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.json({
      message: 'Login successful',
      token: result.token,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role
      }
    });
  } catch (error) {
    console.error('SuperAdmin login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/auth/organizer/login:
 *   post:
 *     summary: Organizer login
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials or account not approved
 */
router.post('/organizer/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required for local authentication' });
    }

    const result = await AuthService.authenticateOrganizer(email, password);
    if (!result) {
      return res.status(401).json({ 
        error: 'Invalid credentials, account not approved, or non-local authentication provider. Use OAuth endpoints for Google/Outlook login.' 
      });
    }

    res.json({
      message: 'Login successful',
      token: result.token,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        authProvider: result.user.authProvider
      }
    });
  } catch (error) {
    console.error('Organizer login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/auth/organizer/register:
 *   post:
 *     summary: Organizer registration
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 6
 *     responses:
 *       201:
 *         description: Registration successful, awaiting approval
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already exists
 */
router.post('/organizer/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    // Check if email already exists
    const existingOrganizer = await Organizer.findOne({ where: { email } });
    if (existingOrganizer) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Create new organizer
    const organizer = await Organizer.create({
      name,
      email,
      passwordHash: password, // Will be hashed by beforeCreate hook
      authProvider: 'LOCAL',
      status: 'PENDING'
    });

    res.status(201).json({
      message: 'Registration successful. Your account is pending approval by a Super Admin.',
      organizer: {
        id: organizer.id,
        name: organizer.name,
        email: organizer.email,
        status: organizer.status
      }
    });
  } catch (error) {
    console.error('Organizer registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;