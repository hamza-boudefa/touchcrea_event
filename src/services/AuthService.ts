import { sign, verify, SignOptions } from 'jsonwebtoken';
import { SuperAdmin } from '../models/SuperAdmin';
import { Organizer } from '../models/Organizer';
import { JwtPayload } from '../types';

export class AuthService {
  static generateToken(payload: JwtPayload): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }
    const options: SignOptions = { 
      expiresIn: '24h'
    };
    return sign(payload, secret, options);
  }

  static async authenticateSuperAdmin(email: string, password: string): Promise<{ token: string; user: SuperAdmin } | null> {
    try {
      const superAdmin = await SuperAdmin.findOne({ where: { email, status: 'ACTIVE' } });
      if (!superAdmin || !await superAdmin.authenticate(password)) {
        return null;
      }

      // Update last login
      superAdmin.lastLogin = new Date();
      await superAdmin.save();

      const token = this.generateToken({
        id: superAdmin.id,
        role: 'SUPER_ADMIN'
      });

      return { token, user: superAdmin };
    } catch (error) {
      console.error('SuperAdmin authentication error:', error);
      return null;
    }
  }

  static async authenticateOrganizer(email: string, password?: string): Promise<{ token: string; user: Organizer } | null> {
    try {
      const organizer = await Organizer.findOne({ 
        where: { email, status: 'APPROVED' } 
      });
      
      if (!organizer) {
        return null;
      }

      // SECURITY FIX: Only allow LOCAL authentication through this method
      // OAuth providers (Google, Outlook) must use separate OAuth endpoints
      if (organizer.authProvider !== 'LOCAL') {
        console.warn(`Authentication attempted for non-LOCAL provider: ${organizer.authProvider}`);
        return null;
      }

      // Verify password for local authentication
      if (!password || !await organizer.authenticate(password)) {
        return null;
      }

      const token = this.generateToken({
        id: organizer.id,
        role: 'ORGANIZER',
        organizerId: organizer.id
      });

      return { token, user: organizer };
    } catch (error) {
      console.error('Organizer authentication error:', error);
      return null;
    }
  }

  // TODO: Implement OAuth authentication methods for production use
  // These would verify Google/Microsoft ID tokens before issuing JWTs
  static async authenticateWithGoogle(idToken: string): Promise<{ token: string; user: Organizer } | null> {
    // Implementation would verify Google ID token with Google's OAuth API
    // and then find or create organizer with verified email and providerId
    throw new Error('OAuth authentication not implemented - implement Google ID token verification');
  }

  static async authenticateWithMicrosoft(idToken: string): Promise<{ token: string; user: Organizer } | null> {
    // Implementation would verify Microsoft ID token with Microsoft's OAuth API
    // and then find or create organizer with verified email and providerId
    throw new Error('OAuth authentication not implemented - implement Microsoft ID token verification');
  }
}