import { describe, expect, it } from 'vitest';
import {
  calculateAIMove,
  runAlphaBetaMinimax,
  runPlainMinimax,
} from '../server/src/algorithms/aiEngine.js';
import {
  CHALLENGE_PUZZLES,
  evaluateChallengeMove,
} from '../server/src/algorithms/challengeEngine.js';
import {
  cloneBoard,
  createEmptyBoard,
  evaluateBoardState,
  getAvailableMoves,
} from '../server/src/algorithms/gameEngine.js';
import { Board, Player } from '../server/src/types/index.js';

describe('Intelligent AI Engine (Easy, Medium, Hard Minimax & Alpha-Beta)', () => {
  it('selects immediate winning move and blocks opponent threats on Medium & Hard', () => {
    // Immediate win at index 2 for O
    const winOpportunity: Board = ['O', 'O', null, 'X', 'X', null, null, null, null];
    expect(calculateAIMove(winOpportunity, 'O', 'medium').move).toBe(2);
    expect(calculateAIMove(winOpportunity, 'O', 'hard').move).toBe(2);

    // Must block X at index 2
    const mustBlock: Board = ['X', 'X', null, 'O', null, null, null, null, null];
    expect(calculateAIMove(mustBlock, 'O', 'medium').move).toBe(2);
    expect(calculateAIMove(mustBlock, 'O', 'hard').move).toBe(2);
  });

  it('matches plain Minimax optimal score while evaluating fewer states via Alpha-Beta Pruning', () => {
    const midgame: Board = ['X', null, null, null, 'O', null, null, null, null];
    const minimax = runPlainMinimax(midgame, 'X');
    const alphaBeta = runAlphaBetaMinimax(midgame, 'X', { includeTree: true });

    expect(alphaBeta.bestScore).toBe(minimax.bestScore);
    expect(alphaBeta.evaluatedStates).toBeLessThan(minimax.evaluatedStates);
    expect(alphaBeta.prunedBranches).toBeGreaterThan(0);
    expect(alphaBeta.decisionTree).toBeDefined();
    expect(alphaBeta.decisionTree?.children.length).toBeGreaterThan(0);

    // Winning board depth-score parity check
    const winBoard: Board = ['X', 'X', null, 'O', 'O', null, null, null, null];
    expect(runAlphaBetaMinimax(winBoard, 'X').bestScore).toBe(
      runPlainMinimax(winBoard, 'X').bestScore,
    );
  });

  it('evaluates Challenge Mode puzzles using Minimax analysis', () => {
    expect(CHALLENGE_PUZZLES.length).toBeGreaterThanOrEqual(8);

    const solved = evaluateChallengeMove('challenge-1', 2);
    expect(solved.solved).toBe(true);
    expect(solved.bestScore).toBeGreaterThan(0);

    const wrong = evaluateChallengeMove('challenge-1', 6);
    expect(wrong.solved).toBe(false);
    expect(wrong.optimalMoves).toContain(2);
  });

  it('never selects an occupied cell across Easy, Medium, and Hard difficulties', () => {
    const crowded: Board = ['X', 'O', 'X', 'O', 'X', 'O', null, 'X', null];
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      for (let run = 0; run < 10; run++) {
        const decision = calculateAIMove(crowded, 'O', diff, { includeComparison: false });
        expect(crowded[decision.move]).toBeNull();
        expect([6, 8]).toContain(decision.move);
      }
    }
  });

  it('Hard AI (Alpha-Beta Minimax) NEVER loses against ANY possible opponent line', () => {
    function verifyUnbeatable(board: Board, currentTurn: Player, aiSymbol: Player) {
      const status = evaluateBoardState(board);
      if (status.isTerminal) {
        expect(status.winner).not.toBe(aiSymbol === 'X' ? 'O' : 'X');
        return;
      }

      if (currentTurn === aiSymbol) {
        const decision = runAlphaBetaMinimax(board, aiSymbol);
        const next = cloneBoard(board);
        next[decision.bestMove] = aiSymbol;
        verifyUnbeatable(next, aiSymbol === 'X' ? 'O' : 'X', aiSymbol);
      } else {
        for (const move of getAvailableMoves(board)) {
          const next = cloneBoard(board);
          next[move] = currentTurn;
          verifyUnbeatable(next, aiSymbol, aiSymbol);
        }
      }
    }

    // Verify both when AI plays second (O) and when AI plays first (X)
    verifyUnbeatable(createEmptyBoard(), 'X', 'O');
    verifyUnbeatable(createEmptyBoard(), 'X', 'X');
  });
});
