import { NextFunction, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { authService } from '../services/authService.js';
import { AppError } from '../utils/errors.js';

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(30, 'Username cannot exceed 30 characters.')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only use letters, numbers, underscores, and hyphens.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters long.'),
  displayName: z.string().trim().min(1).max(50).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Please enter your email or username.'),
  password: z.string().min(1, 'Please enter your password.'),
});

const guestSchema = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
});

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
  bio: z.string().trim().max(240).optional(),
  avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  preferredTheme: z
    .enum(['classic-blue', 'soft-violet', 'fresh-teal', 'high-contrast'])
    .optional(),
  soundEnabled: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  showTechnicalAIByDefault: z.boolean().optional(),
});

export const authController = {
  async register(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const payload = registerSchema.parse(req.body);
      const result = await authService.register(payload);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async login(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const payload = loginSchema.parse(req.body);
      const result = await authService.login(payload);
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async guest(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const payload = guestSchema.parse(req.body || {});
      const result = await authService.createGuestSession(payload.displayName);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      }
      const user = await authService.getProfile(req.user.userId);
      res.status(200).json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      }
      const updates = updateProfileSchema.parse(req.body);
      const user = await authService.updateProfile(req.user.userId, updates);
      res.status(200).json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  },
};
