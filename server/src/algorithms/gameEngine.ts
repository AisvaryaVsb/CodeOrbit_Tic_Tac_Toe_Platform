import { Board, CellValue, Player, WinCheckResult } from '../types/index.js';

export const WINNING_LINES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2], // Top row
  [3, 4, 5], // Middle row
  [6, 7, 8], // Bottom row
  [0, 3, 6], // Left column
  [1, 4, 7], // Middle column
  [2, 5, 8], // Right column
  [0, 4, 8], // Main diagonal
  [2, 4, 6], // Anti-diagonal
];

export function createEmptyBoard(): Board {
  return [null, null, null, null, null, null, null, null, null];
}

export function cloneBoard(board: ReadonlyArray<CellValue>): Board {
  if (board.length !== 9) {
    throw new Error(`Invalid board length: expected 9, received ${board.length}`);
  }
  return [...board] as Board;
}

export function getOpponent(player: Player): Player {
  return player === 'X' ? 'O' : 'X';
}

export function getAvailableMoves(board: ReadonlyArray<CellValue>): number[] {
  const moves: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) {
      moves.push(i);
    }
  }
  return moves;
}

export function evaluateBoardState(board: ReadonlyArray<CellValue>): WinCheckResult {
  if (board.length !== 9) {
    throw new Error('Board must have exactly 9 cells.');
  }

  for (const [a, b, c] of WINNING_LINES) {
    const cellA = board[a];
    if (cellA !== null && cellA === board[b] && cellA === board[c]) {
      return {
        winner: cellA,
        line: [a, b, c],
        isDraw: false,
        isTerminal: true,
      };
    }
  }

  const hasEmpty = board.some((cell) => cell === null);
  return {
    winner: null,
    line: null,
    isDraw: !hasEmpty,
    isTerminal: !hasEmpty,
  };
}

export function isValidBoardStructure(board: unknown): board is Board {
  if (!Array.isArray(board) || board.length !== 9) {
    return false;
  }
  return board.every((cell) => cell === 'X' || cell === 'O' || cell === null);
}

export function isBalancedBoardTurnOrder(board: ReadonlyArray<CellValue>): boolean {
  let xCount = 0;
  let oCount = 0;
  for (const cell of board) {
    if (cell === 'X') xCount++;
    else if (cell === 'O') oCount++;
  }
  // X moves first normally, or O if configured; difference cannot exceed 1
  return Math.abs(xCount - oCount) <= 1;
}

export function getNextTurnFromBoard(board: ReadonlyArray<CellValue>, startingPlayer: Player = 'X'): Player {
  let xCount = 0;
  let oCount = 0;
  for (const cell of board) {
    if (cell === 'X') xCount++;
    else if (cell === 'O') oCount++;
  }
  if (startingPlayer === 'X') {
    return xCount <= oCount ? 'X' : 'O';
  }
  return oCount <= xCount ? 'O' : 'X';
}

export function validateMove(
  board: ReadonlyArray<CellValue>,
  index: number,
  player: Player,
  expectedTurn?: Player,
): { valid: boolean; reason?: string } {
  if (!isValidBoardStructure(board)) {
    return { valid: false, reason: 'Invalid board state.' };
  }
  if (!Number.isInteger(index) || index < 0 || index > 8) {
    return { valid: false, reason: 'Move index must be an integer between 0 and 8.' };
  }
  if (player !== 'X' && player !== 'O') {
    return { valid: false, reason: 'Player must be X or O.' };
  }
  if (expectedTurn && player !== expectedTurn) {
    return { valid: false, reason: `It is ${expectedTurn}'s turn, not ${player}'s turn.` };
  }
  const state = evaluateBoardState(board);
  if (state.isTerminal) {
    return { valid: false, reason: 'Cannot make a move after the game has ended.' };
  }
  if (board[index] !== null) {
    return { valid: false, reason: `Cell ${index} is already occupied.` };
  }
  return { valid: true };
}

export function applyMove(
  board: ReadonlyArray<CellValue>,
  index: number,
  player: Player,
  expectedTurn?: Player,
): { board: Board; state: WinCheckResult } {
  const check = validateMove(board, index, player, expectedTurn);
  if (!check.valid) {
    throw new Error(check.reason || 'Invalid move.');
  }
  const nextBoard = cloneBoard(board);
  nextBoard[index] = player;
  const state = evaluateBoardState(nextBoard);
  return { board: nextBoard, state };
}

export function indexToRowCol(index: number): { row: number; col: number } {
  return {
    row: Math.floor(index / 3) + 1,
    col: (index % 3) + 1,
  };
}

export function formatCellName(index: number): string {
  const names = [
    'top-left corner',
    'top-middle square',
    'top-right corner',
    'middle-left square',
    'center square',
    'middle-right square',
    'bottom-left corner',
    'bottom-middle square',
    'bottom-right corner',
  ];
  return names[index] ?? `square ${index + 1}`;
}
