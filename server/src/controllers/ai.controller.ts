import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { analyzePosition, calculateAIMove } from '../algorithms/aiEngine.js';
import {
  evaluateBoardState,
  isBalancedBoardTurnOrder,
  isValidBoardStructure,
} from '../algorithms/gameEngine.js';
import { Board } from '../types/index.js';
import { AppError } from '../utils/errors.js';

const boardSchema = z.array(z.enum(['X', 'O']).nullable()).length(9);

const aiMoveRequestSchema = z.object({
  board: boardSchema,
  aiPlayer: z.enum(['X', 'O']),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('hard'),
  algorithm: z.enum(['random-heuristic', 'heuristic', 'minimax', 'alpha-beta']).optional(),
  includeComparison: z.boolean().optional(),
  includeTree: z.boolean().optional(),
});

const analyzeRequestSchema = z.object({
  board: boardSchema,
  playerToMove: z.enum(['X', 'O']),
  includeTree: z.boolean().optional(),
});

function validateActiveBoard(board: unknown): Board {
  if (!isValidBoardStructure(board)) {
    throw new AppError(400, 'Invalid board structure.', 'INVALID_BOARD');
  }
  if (!isBalancedBoardTurnOrder(board)) {
    throw new AppError(400, 'Board has an invalid turn count imbalance.', 'INVALID_BOARD_PARITY');
  }
  const state = evaluateBoardState(board);
  if (state.isTerminal) {
    throw new AppError(400, 'This board position is already finished.', 'GAME_COMPLETED');
  }
  return board;
}

export const aiController = {
  computeMove(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = aiMoveRequestSchema.parse(req.body);
      const board = validateActiveBoard(payload.board);
      const decision = calculateAIMove(board, payload.aiPlayer, payload.difficulty, {
        algorithm: payload.algorithm,
        includeComparison: payload.includeComparison ?? true,
        includeTree: payload.includeTree ?? false,
      });
      res.status(200).json({ success: true, data: { decision } });
    } catch (err) {
      next(err);
    }
  },

  analyze(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = analyzeRequestSchema.parse(req.body);
      const board = validateActiveBoard(payload.board);
      const analysis = analyzePosition(
        board,
        payload.playerToMove,
        payload.includeTree ?? true,
      );
      res.status(200).json({ success: true, data: { analysis } });
    } catch (err) {
      next(err);
    }
  },

  hint(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = analyzeRequestSchema.parse(req.body);
      const board = validateActiveBoard(payload.board);
      const analysis = analyzePosition(board, payload.playerToMove, false);
      res.status(200).json({
        success: true,
        data: {
          hintMove: analysis.move,
          intent: analysis.intent,
          simpleExplanation: analysis.simpleExplanation.replace(/^I /, 'Try this move: '),
          technicalExplanation: analysis.technicalExplanation,
          score: analysis.score,
          candidateMoves: analysis.candidateMoves,
        },
      });
    } catch (err) {
      next(err);
    }
  },
};
