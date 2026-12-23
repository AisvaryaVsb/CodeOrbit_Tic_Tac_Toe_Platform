import { NextFunction, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { authService } from '../services/authService.js';
import { gameService } from '../services/gameService.js';
import { AppError } from '../utils/errors.js';

const createGameSchema = z.object({
  mode: z.enum(['human-vs-ai', 'human-vs-human', 'ai-vs-ai', 'challenge']),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  humanSymbol: z.enum(['X', 'O']).optional(),
  opponentName: z.string().trim().max(50).optional(),
});

const moveSchema = z.object({
  index: z.number().int().min(0).max(8),
  timeSpentMs: z.number().nonnegative().optional(),
  durationMs: z.number().nonnegative().optional(),
});

const boardCellSchema = z.enum(['X', 'O']).nullable();

const moveRecordSchema = z.object({
  moveNumber: z.number().int().min(1).max(9),
  player: z.enum(['X', 'O']),
  index: z.number().int().min(0).max(8),
  row: z.number().int().min(1).max(3),
  col: z.number().int().min(1).max(3),
  boardAfter: z.array(boardCellSchema).length(9),
  timestamp: z.string(),
  timeSpentMs: z.number().nonnegative(),
  isAI: z.boolean(),
  intent: z.string().optional(),
  simpleExplanation: z.string().optional(),
  technicalExplanation: z.string().optional(),
  evaluatedStates: z.number().nonnegative().optional(),
  prunedBranches: z.number().nonnegative().optional(),
  executionTimeMs: z.number().nonnegative().optional(),
  optimalScore: z.number().optional(),
  moveScore: z.number().optional(),
  isMistake: z.boolean().optional(),
});

const completeMatchSchema = z.object({
  mode: z.enum(['human-vs-ai', 'human-vs-human', 'ai-vs-ai', 'challenge']),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  humanSymbol: z.enum(['X', 'O']),
  aiSymbol: z.enum(['X', 'O']),
  opponentName: z.string().trim().max(50),
  board: z.array(boardCellSchema).length(9),
  moves: z.array(moveRecordSchema).max(9),
  durationMs: z.number().nonnegative(),
});

export const gameController = {
  async createGame(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const payload = createGameSchema.parse(req.body);
      const user = await authService.getProfile(req.user.userId);
      const result = await gameService.createGame({
        userId: user.id,
        playerName: user.profile.displayName,
        mode: payload.mode,
        difficulty: payload.difficulty,
        humanSymbol: payload.humanSymbol,
        opponentName: payload.opponentName,
      });
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async listGames(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const games = await gameService.listUserGames(req.user.userId);
      res.status(200).json({ success: true, data: { games } });
    } catch (err) {
      next(err);
    }
  },

  async getGame(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const game = await gameService.getGameById(String(req.params.id), req.user.userId);
      res.status(200).json({ success: true, data: { game } });
    } catch (err) {
      next(err);
    }
  },

  async submitMove(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const payload = moveSchema.parse(req.body);
      const result = await gameService.submitMove({
        gameId: String(req.params.id),
        userId: req.user.userId,
        index: payload.index,
        timeSpentMs: payload.timeSpentMs,
        durationMs: payload.durationMs,
      });
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async undoMove(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const game = await gameService.undoMove(String(req.params.id), req.user.userId);
      res.status(200).json({ success: true, data: { game } });
    } catch (err) {
      next(err);
    }
  },

  async saveCompletedMatch(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new AppError(401, 'Not authenticated.', 'UNAUTHORIZED');
      const payload = completeMatchSchema.parse(req.body);
      const user = await authService.getProfile(req.user.userId);
      const result = await gameService.saveCompletedMatch({
        userId: user.id,
        playerName: user.profile.displayName,
        opponentName: payload.opponentName,
        mode: payload.mode,
        difficulty: payload.difficulty,
        humanSymbol: payload.humanSymbol,
        aiSymbol: payload.aiSymbol,
        board: payload.board as [
          'X' | 'O' | null,
          'X' | 'O' | null,
          'X' | 'O' | null,
          'X' | 'O' | null,
          'X' | 'O' | null,
          'X' | 'O' | null,
          'X' | 'O' | null,
          'X' | 'O' | null,
          'X' | 'O' | null,
        ],
        moves: payload.moves as import('../types/index.js').MoveRecord[],
        durationMs: payload.durationMs,
      });
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};
