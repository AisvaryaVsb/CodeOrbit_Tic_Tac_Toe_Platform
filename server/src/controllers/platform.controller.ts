import { NextFunction, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { achievementService } from '../services/achievementService.js';
import { analyticsService } from '../services/analyticsService.js';
import { challengeService } from '../services/challengeService.js';
import { AppError } from '../utils/errors.js';

const challengeAttemptSchema = z.object({
  selectedMove: z.number().int().min(0).max(8),
});

export const platformController = {
  async getAnalytics(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const analytics = await analyticsService.getUserAnalytics(req.user.userId);
      res.status(200).json({ success: true, data: analytics });
    } catch (err) {
      next(err);
    }
  },

  async getLeaderboard(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const leaderboard = await analyticsService.getLeaderboard();
      res.status(200).json({ success: true, data: leaderboard });
    } catch (err) {
      next(err);
    }
  },

  async getAchievements(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const achievements = await achievementService.getUserAchievements(req.user.userId);
      res.status(200).json({ success: true, data: { achievements } });
    } catch (err) {
      next(err);
    }
  },

  async listChallenges(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const challenges = await challengeService.listChallenges(req.user?.userId);
      res.status(200).json({ success: true, data: { challenges } });
    } catch (err) {
      next(err);
    }
  },

  async attemptChallenge(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const payload = challengeAttemptSchema.parse(req.body);
      const result = await challengeService.attemptChallenge(
        String(req.params.id),
        payload.selectedMove,
        req.user?.userId,
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};
