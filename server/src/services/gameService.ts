import crypto from 'node:crypto';
import { analyzePosition, calculateAIMove } from '../algorithms/aiEngine.js';
import {
  applyMove,
  createEmptyBoard,
  evaluateBoardState,
  getOpponent,
  indexToRowCol,
  validateMove,
} from '../algorithms/gameEngine.js';
import {
  AIDecision,
  Difficulty,
  GameMode,
  GameRecord,
  GameResult,
  MoveRecord,
  Player,
} from '../types/index.js';
import { AppError } from '../utils/errors.js';
import { achievementService } from './achievementService.js';
import { repository } from './repository.js';

function determineResultForUser(
  winner: Player | 'draw' | null,
  humanSymbol: Player,
  mode: GameMode,
): GameResult {
  if (!winner) return 'in_progress';
  if (winner === 'draw') return 'draw';
  if (mode === 'human-vs-ai') {
    return winner === humanSymbol ? 'win' : 'loss';
  }
  // In Human vs Human, track relative to Player 1 (humanSymbol)
  return winner === humanSymbol ? 'win' : 'loss';
}

export const gameService = {
  async createGame(input: {
    userId: string;
    playerName: string;
    opponentName?: string;
    mode: GameMode;
    difficulty?: Difficulty;
    humanSymbol?: Player;
  }): Promise<{ game: GameRecord; aiOpeningDecision?: AIDecision }> {
    const humanSymbol: Player = input.humanSymbol ?? 'X';
    const aiSymbol: Player = getOpponent(humanSymbol);
    const difficulty: Difficulty | undefined =
      input.mode === 'human-vs-ai' || input.mode === 'ai-vs-ai'
        ? input.difficulty ?? 'medium'
        : undefined;

    const now = new Date().toISOString();
    let board = createEmptyBoard();
    const moves: MoveRecord[] = [];
    let currentTurn: Player = 'X';
    let aiOpeningDecision: AIDecision | undefined;

    // If Human vs AI and Human chose O, AI (X) makes the first move immediately
    if (input.mode === 'human-vs-ai' && aiSymbol === 'X' && difficulty) {
      const decision = calculateAIMove(board, aiSymbol, difficulty, {
        includeComparison: true,
        includeTree: false,
      });
      const applied = applyMove(board, decision.move, aiSymbol, 'X');
      board = applied.board;
      const { row, col } = indexToRowCol(decision.move);
      moves.push({
        moveNumber: 1,
        player: aiSymbol,
        index: decision.move,
        row,
        col,
        boardAfter: board,
        timestamp: new Date().toISOString(),
        timeSpentMs: Math.round(decision.executionTimeMs),
        isAI: true,
        intent: decision.intent,
        simpleExplanation: decision.simpleExplanation,
        technicalExplanation: decision.technicalExplanation,
        evaluatedStates: decision.evaluatedStates,
        prunedBranches: decision.prunedBranches,
        executionTimeMs: decision.executionTimeMs,
        optimalScore: decision.score,
        moveScore: decision.score,
        isMistake: false,
      });
      currentTurn = humanSymbol;
      aiOpeningDecision = decision;
    }

    const game: GameRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      playerName: input.playerName,
      opponentName:
        input.opponentName ||
        (input.mode === 'human-vs-ai'
          ? `XO AI (${(difficulty || 'medium').toUpperCase()})`
          : input.mode === 'ai-vs-ai'
            ? 'AI Agent O'
            : 'Friend (Player 2)'),
      mode: input.mode,
      difficulty,
      humanSymbol,
      aiSymbol,
      currentTurn,
      board,
      moves,
      status: 'active',
      winner: null,
      resultForUser: 'in_progress',
      winningLine: null,
      durationMs: 0,
      createdAt: now,
      completedAt: null,
    };

    const created = await repository.createGame(game);
    return { game: created, aiOpeningDecision };
  },

  async getGameById(gameId: string, userId: string): Promise<GameRecord> {
    const game = await repository.findGameById(gameId);
    if (!game) {
      throw new AppError(404, 'Game not found.', 'GAME_NOT_FOUND');
    }
    if (game.userId !== userId) {
      throw new AppError(403, 'You do not have permission to access this game.', 'FORBIDDEN');
    }
    return game;
  },

  async listUserGames(userId: string): Promise<GameRecord[]> {
    return repository.listGamesByUser(userId);
  },

  async submitMove(input: {
    gameId: string;
    userId: string;
    index: number;
    timeSpentMs?: number;
    durationMs?: number;
  }): Promise<{
    game: GameRecord;
    aiDecision?: AIDecision;
    unlockedAchievements: Array<{ type: string; title: string; description: string; icon: string }>;
  }> {
    const game = await this.getGameById(input.gameId, input.userId);
    if (game.status === 'completed') {
      throw new AppError(400, 'This game is already completed.', 'GAME_COMPLETED');
    }

    const moveCheck = validateMove(game.board, input.index, game.currentTurn, game.currentTurn);
    if (!moveCheck.valid) {
      throw new AppError(400, moveCheck.reason || 'Invalid move.', 'INVALID_MOVE');
    }

    // Evaluate move quality using AI analyzer before applying move (for replay analysis)
    const preAnalysis = analyzePosition(game.board, game.currentTurn, false);
    const chosenCandidate = preAnalysis.candidateMoves.find((c) => c.index === input.index);
    const moveScore = chosenCandidate?.score ?? 0;
    const isMistake =
      preAnalysis.score >= 0 && moveScore < 0; // Turned a non-losing position into a losing position

    const applied = applyMove(game.board, input.index, game.currentTurn, game.currentTurn);
    const { row, col } = indexToRowCol(input.index);

    game.board = applied.board;
    game.moves.push({
      moveNumber: game.moves.length + 1,
      player: game.currentTurn,
      index: input.index,
      row,
      col,
      boardAfter: applied.board,
      timestamp: new Date().toISOString(),
      timeSpentMs: input.timeSpentMs ?? 0,
      isAI: false,
      optimalScore: preAnalysis.score,
      moveScore,
      isMistake,
    });

    if (typeof input.durationMs === 'number' && input.durationMs >= 0) {
      game.durationMs = input.durationMs;
    }

    let aiDecision: AIDecision | undefined;

    if (applied.state.isTerminal) {
      game.status = 'completed';
      game.winner = applied.state.winner ?? 'draw';
      game.winningLine = applied.state.line;
      game.resultForUser = determineResultForUser(game.winner, game.humanSymbol, game.mode);
      game.completedAt = new Date().toISOString();
    } else {
      game.currentTurn = getOpponent(game.currentTurn);

      // If Human vs AI and it is now AI's turn, compute AI move automatically
      if (game.mode === 'human-vs-ai' && game.currentTurn === game.aiSymbol) {
        const diff = game.difficulty ?? 'medium';
        aiDecision = calculateAIMove(game.board, game.aiSymbol, diff, {
          includeComparison: true,
          includeTree: false,
        });
        const aiApplied = applyMove(game.board, aiDecision.move, game.aiSymbol, game.aiSymbol);
        const aiCoords = indexToRowCol(aiDecision.move);

        game.board = aiApplied.board;
        game.moves.push({
          moveNumber: game.moves.length + 1,
          player: game.aiSymbol,
          index: aiDecision.move,
          row: aiCoords.row,
          col: aiCoords.col,
          boardAfter: aiApplied.board,
          timestamp: new Date().toISOString(),
          timeSpentMs: Math.round(aiDecision.executionTimeMs),
          isAI: true,
          intent: aiDecision.intent,
          simpleExplanation: aiDecision.simpleExplanation,
          technicalExplanation: aiDecision.technicalExplanation,
          evaluatedStates: aiDecision.evaluatedStates,
          prunedBranches: aiDecision.prunedBranches,
          executionTimeMs: aiDecision.executionTimeMs,
          optimalScore: aiDecision.score,
          moveScore: aiDecision.score,
          isMistake: false,
        });

        if (aiApplied.state.isTerminal) {
          game.status = 'completed';
          game.winner = aiApplied.state.winner ?? 'draw';
          game.winningLine = aiApplied.state.line;
          game.resultForUser = determineResultForUser(game.winner, game.humanSymbol, game.mode);
          game.completedAt = new Date().toISOString();
        } else {
          game.currentTurn = getOpponent(game.aiSymbol);
        }
      }
    }

    const updated = await repository.updateGame(game.id, game);
    if (!updated) {
      throw new AppError(500, 'Failed to save game state.', 'SAVE_FAILED');
    }

    const unlockedAchievements =
      updated.status === 'completed'
        ? await achievementService.evaluateAndUnlockForUser(input.userId)
        : [];

    return {
      game: updated,
      aiDecision,
      unlockedAchievements,
    };
  },

  async undoMove(gameId: string, userId: string): Promise<GameRecord> {
    const game = await this.getGameById(gameId, userId);
    if (game.status === 'completed') {
      throw new AppError(400, 'Cannot undo moves after a game has completed.', 'GAME_COMPLETED');
    }
    if (game.moves.length === 0) {
      throw new AppError(400, 'There are no moves to undo.', 'NO_MOVES_TO_UNDO');
    }

    // In human-vs-ai, undo back to the user's previous turn (remove AI reply + human move)
    if (game.mode === 'human-vs-ai') {
      if (game.aiSymbol === 'X' && game.moves.length <= 1) {
        throw new AppError(400, 'Cannot undo the AI opening move.', 'CANNOT_UNDO_OPENING');
      }
      // Pop AI move if last move was AI
      if (game.moves[game.moves.length - 1]?.isAI) {
        game.moves.pop();
      }
      // Pop human move if available
      if (game.moves.length > 0 && !game.moves[game.moves.length - 1]?.isAI) {
        game.moves.pop();
      }
    } else {
      game.moves.pop();
    }

    if (game.moves.length === 0) {
      game.board = createEmptyBoard();
      game.currentTurn = 'X';
    } else {
      const lastMove = game.moves[game.moves.length - 1];
      game.board = [...lastMove.boardAfter] as GameRecord['board'];
      game.currentTurn = getOpponent(lastMove.player);
    }

    // Verify board consistency
    const check = evaluateBoardState(game.board);
    game.status = check.isTerminal ? 'completed' : 'active';
    game.winner = null;
    game.winningLine = null;
    game.resultForUser = 'in_progress';

    const updated = await repository.updateGame(game.id, game);
    if (!updated) {
      throw new AppError(500, 'Failed to update game after undo.', 'SAVE_FAILED');
    }
    return updated;
  },

  async saveCompletedMatch(input: {
    userId: string;
    playerName: string;
    opponentName: string;
    mode: GameMode;
    difficulty?: Difficulty;
    humanSymbol: Player;
    aiSymbol: Player;
    board: GameRecord['board'];
    moves: MoveRecord[];
    durationMs: number;
  }) {
    const state = evaluateBoardState(input.board);
    if (!state.isTerminal) {
      throw new AppError(400, 'Match is not yet completed.', 'GAME_NOT_TERMINAL');
    }
    const winner: Player | 'draw' = state.winner ?? 'draw';
    const now = new Date().toISOString();
    const record: GameRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      playerName: input.playerName,
      opponentName: input.opponentName,
      mode: input.mode,
      difficulty: input.difficulty,
      humanSymbol: input.humanSymbol,
      aiSymbol: input.aiSymbol,
      currentTurn: getOpponent(input.moves[input.moves.length - 1]?.player ?? 'X'),
      board: input.board,
      moves: input.moves,
      status: 'completed',
      winner,
      resultForUser: determineResultForUser(winner, input.humanSymbol, input.mode),
      winningLine: state.line,
      durationMs: input.durationMs,
      createdAt: now,
      completedAt: now,
    };

    const created = await repository.createGame(record);
    const unlockedAchievements = await achievementService.evaluateAndUnlockForUser(input.userId);
    return { game: created, unlockedAchievements };
  },
};
