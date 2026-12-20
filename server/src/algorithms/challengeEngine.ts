import { analyzePosition } from './aiEngine.js';
import { applyMove, formatCellName, validateMove } from './gameEngine.js';
import { ChallengePuzzle } from '../types/index.js';
import { AppError } from '../utils/errors.js';

export const CHALLENGE_PUZZLES: ChallengePuzzle[] = [
  {
    id: 'challenge-1',
    title: 'Spot the Winning Line',
    difficulty: 'easy',
    description:
      'You are playing as X. You have two X marks in the top row. Find the move that wins immediately!',
    hint: 'Look along the top row to complete three in a row.',
    board: ['X', 'X', null, 'O', 'O', null, null, null, null],
    playerToMove: 'X',
    objective: 'win-now',
    optimalMoves: [2],
    explanation:
      'Playing in the top-right corner completes the top row (squares 1, 2, 3) for an instant win.',
  },
  {
    id: 'challenge-2',
    title: 'Diagonal Finish',
    difficulty: 'easy',
    description: 'You are X. Find the square that completes a winning diagonal.',
    hint: 'Check the line from top-left to bottom-right.',
    board: ['X', 'O', null, 'O', 'X', null, null, null, null],
    playerToMove: 'X',
    objective: 'win-now',
    optimalMoves: [8],
    explanation:
      'The bottom-right corner completes the main diagonal through the center square.',
  },
  {
    id: 'challenge-3',
    title: 'Stop the Threat',
    difficulty: 'easy',
    description: 'O is about to win on their next turn! Find the only square that blocks O.',
    hint: 'Check the right column carefully.',
    board: ['X', null, 'O', null, 'X', 'O', null, null, null],
    playerToMove: 'X',
    objective: 'block-win',
    optimalMoves: [8],
    explanation:
      'O already holds the top-right and middle-right squares, so you must play bottom-right to block.',
  },
  {
    id: 'challenge-4',
    title: 'Create a Double Threat (Fork)',
    difficulty: 'medium',
    description:
      'Play as X and find the move that creates two different ways to win at the same time!',
    hint: 'Look at the empty corners that connect with your existing X marks.',
    board: ['X', null, null, null, 'O', null, null, 'O', 'X'],
    playerToMove: 'X',
    objective: 'create-fork',
    optimalMoves: [2, 6],
    explanation:
      'Playing in either empty corner (top-right or bottom-left) creates two simultaneous threats that O cannot both block.',
  },
  {
    id: 'challenge-5',
    title: 'Corner Fork Setup',
    difficulty: 'medium',
    description:
      'You are X with the center and top-left corner. Which move guarantees a win on your next turn?',
    hint: 'Try the bottom-left or top-right corner to build two winning lines.',
    board: ['X', 'O', null, null, 'X', null, null, null, 'O'],
    playerToMove: 'X',
    objective: 'create-fork',
    optimalMoves: [6],
    explanation:
      'Playing the bottom-left corner threatens both the left column and the anti-diagonal at once!',
  },
  {
    id: 'challenge-6',
    title: 'Prevent the Opponent Fork',
    difficulty: 'hard',
    description:
      'O holds two opposite corners and threatens a fork. Play the smart defensive move as X!',
    hint: 'Against opposite corners, an edge square forces O to defend instead of setting up a fork.',
    board: ['O', null, null, null, 'X', null, null, null, 'O'],
    playerToMove: 'X',
    objective: 'force-draw',
    optimalMoves: [1, 3, 5, 7],
    explanation:
      'Playing any middle edge square creates an immediate threat for X, forcing O to block instead of creating a corner fork!',
  },
  {
    id: 'challenge-7',
    title: 'Endgame Precision',
    difficulty: 'hard',
    description: 'Only one move keeps X from losing against perfect play. Find the saving move!',
    hint: 'Check which square stops O from winning on the next turn.',
    board: ['O', 'X', null, null, 'O', null, 'X', null, null],
    playerToMove: 'X',
    objective: 'force-draw',
    optimalMoves: [8],
    explanation:
      'O has top-left and center, threatening the main diagonal. Only bottom-right prevents an immediate loss.',
  },
  {
    id: 'challenge-8',
    title: 'Master Fork Trap',
    difficulty: 'hard',
    description:
      'Find the single best move for X that leads to a forced victory using Minimax evaluation.',
    hint: 'Look for a move that threatens two lines while stopping O.',
    board: ['X', null, null, null, 'O', null, 'O', null, 'X'],
    playerToMove: 'X',
    objective: 'create-fork',
    optimalMoves: [2],
    explanation:
      'Playing the top-right corner blocks O’s diagonal AND simultaneously creates two winning threats (top row and right column)!',
  },
];

export function evaluateChallengeMove(challengeId: string, selectedMove: number) {
  const puzzle = CHALLENGE_PUZZLES.find((p) => p.id === challengeId);
  if (!puzzle) {
    throw new AppError(404, 'Challenge puzzle not found.', 'CHALLENGE_NOT_FOUND');
  }

  const validation = validateMove(puzzle.board, selectedMove, puzzle.playerToMove);
  if (!validation.valid) {
    throw new AppError(400, validation.reason || 'Invalid move for this puzzle.', 'INVALID_MOVE');
  }

  const analysis = analyzePosition(puzzle.board, puzzle.playerToMove, false);
  const selectedCandidate = analysis.candidateMoves.find((c) => c.index === selectedMove);
  const bestScore = analysis.score;
  const isOptimal =
    puzzle.optimalMoves.includes(selectedMove) ||
    (selectedCandidate !== undefined && selectedCandidate.score === bestScore && bestScore > 0);

  const { board: boardAfter } = applyMove(puzzle.board, selectedMove, puzzle.playerToMove);

  let feedback: string;
  if (isOptimal) {
    feedback = `Great move! ${puzzle.explanation}`;
  } else {
    const optimalNames = puzzle.optimalMoves.map((idx) => formatCellName(idx)).join(' or ');
    const outcomeHint =
      selectedCandidate && selectedCandidate.score < 0
        ? 'That move allows the opponent to win on a following turn.'
        : 'That move misses a stronger tactical advantage.';
    feedback = `Not quite! ${outcomeHint} Try the ${optimalNames} instead. (${puzzle.explanation})`;
  }

  return {
    challengeId: puzzle.id,
    selectedMove,
    solved: isOptimal,
    feedback,
    optimalMoves: puzzle.optimalMoves,
    selectedScore: selectedCandidate?.score ?? 0,
    bestScore,
    boardAfter,
    aiAnalysis: {
      evaluatedStates: analysis.evaluatedStates,
      executionTimeMs: analysis.executionTimeMs,
      candidateMoves: analysis.candidateMoves,
    },
  };
}
