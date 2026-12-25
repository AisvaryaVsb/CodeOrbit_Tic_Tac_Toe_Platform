import { Router } from 'express';
import { aiController } from '../controllers/ai.controller.js';
import { authController } from '../controllers/auth.controller.js';
import { gameController } from '../controllers/game.controller.js';
import { platformController } from '../controllers/platform.controller.js';
import { getDatabaseMode } from '../config/database.js';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'xo-intelligence-api',
      databaseMode: getDatabaseMode(),
      timestamp: new Date().toISOString(),
    },
  });
});

// Authentication & User Profile
apiRouter.post('/auth/register', authController.register);
apiRouter.post('/auth/login', authController.login);
apiRouter.post('/auth/guest', authController.guest);
apiRouter.get('/auth/me', requireAuth, authController.me);
apiRouter.get('/users/profile', requireAuth, authController.me);
apiRouter.patch('/users/profile', requireAuth, authController.updateProfile);

// Games & History
apiRouter.post('/games', requireAuth, gameController.createGame);
apiRouter.get('/games', requireAuth, gameController.listGames);
apiRouter.post('/games/complete', requireAuth, gameController.saveCompletedMatch);
apiRouter.get('/games/:id', requireAuth, gameController.getGame);
apiRouter.post('/games/:id/move', requireAuth, gameController.submitMove);
apiRouter.post('/games/:id/undo', requireAuth, gameController.undoMove);

// AI Engine & Decision Explorer
apiRouter.post('/ai/move', aiController.computeMove);
apiRouter.post('/ai/analyze', aiController.analyze);
apiRouter.post('/ai/hint', aiController.hint);

// Analytics, Leaderboard, Achievements, Challenges
apiRouter.get('/analytics', requireAuth, platformController.getAnalytics);
apiRouter.get('/leaderboard', optionalAuth, platformController.getLeaderboard);
apiRouter.get('/achievements', requireAuth, platformController.getAchievements);
apiRouter.get('/challenges', optionalAuth, platformController.listChallenges);
apiRouter.post('/challenges/:id/attempt', optionalAuth, platformController.attemptChallenge);
