import { describe, expect, it } from 'vitest';
import {
  applyMove,
  createEmptyBoard,
  evaluateBoardState,
  getAvailableMoves,
  validateMove,
} from '../server/src/algorithms/gameEngine.js';
import { Board } from '../server/src/types/index.js';

describe('Core Tic-Tac-Toe Game Engine', () => {
  it('detects row, column, and diagonal wins accurately', () => {
    const rowWin: Board = ['X', 'X', 'X', 'O', 'O', null, null, null, null];
    expect(evaluateBoardState(rowWin)).toEqual({
      winner: 'X',
      line: [0, 1, 2],
      isDraw: false,
      isTerminal: true,
    });

    const colWin: Board = ['X', 'O', null, 'X', 'O', null, null, 'O', 'X'];
    expect(evaluateBoardState(colWin)).toEqual({
      winner: 'O',
      line: [1, 4, 7],
      isDraw: false,
      isTerminal: true,
    });

    const diagWin: Board = ['X', 'O', null, null, 'X', 'O', null, null, 'X'];
    expect(evaluateBoardState(diagWin)).toEqual({
      winner: 'X',
      line: [0, 4, 8],
      isDraw: false,
      isTerminal: true,
    });
  });

  it('detects draw states when all 9 cells are filled with no winner', () => {
    const drawBoard: Board = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
    expect(evaluateBoardState(drawBoard)).toEqual({
      winner: null,
      line: null,
      isDraw: true,
      isTerminal: true,
    });
    expect(getAvailableMoves(drawBoard)).toHaveLength(0);
  });

  it('prevents duplicate moves, out-of-range moves, wrong turns, and post-game moves', () => {
    const board: Board = ['X', 'O', null, null, null, null, null, null, null];

    expect(validateMove(board, 0, 'X')).toEqual({
      valid: false,
      reason: 'Cell 0 is already occupied.',
    });
    expect(validateMove(board, -1, 'X').valid).toBe(false);
    expect(validateMove(board, 9, 'X').valid).toBe(false);
    expect(validateMove(board, 2, 'O', 'X').valid).toBe(false);

    const completed: Board = ['X', 'X', 'X', 'O', 'O', null, null, null, null];
    expect(validateMove(completed, 5, 'O')).toEqual({
      valid: false,
      reason: 'Cannot make a move after the game has ended.',
    });
  });

  it('transitions board state cleanly and does not mutate original board', () => {
    const initial = createEmptyBoard();
    const { board: next, state } = applyMove(initial, 4, 'X', 'X');
    expect(initial[4]).toBeNull();
    expect(next[4]).toBe('X');
    expect(state.isTerminal).toBe(false);
  });
});
