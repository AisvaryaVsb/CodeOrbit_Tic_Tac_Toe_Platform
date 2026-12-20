import { performance } from 'node:perf_hooks';
import {
  AIDecision,
  AlgorithmComparison,
  AlgorithmType,
  Board,
  CandidateMove,
  DecisionTreeNode,
  Difficulty,
  MoveIntent,
  Player,
} from '../types/index.js';
import {
  cloneBoard,
  evaluateBoardState,
  formatCellName,
  getAvailableMoves,
  getOpponent,
  indexToRowCol,
  isValidBoardStructure,
} from './gameEngine.js';

const CORNERS = [0, 2, 6, 8] as const;
const EDGES = [1, 3, 5, 7] as const;
const OPPOSITE_CORNERS: Record<number, number> = { 0: 8, 2: 6, 6: 2, 8: 0 };

function scoreOutcome(winner: Player | null, depth: number, aiPlayer: Player): number {
  if (winner === aiPlayer) return 10 - depth;
  if (winner !== null) return depth - 10;
  return 0;
}

function scoreToOutcome(score: number): 'win' | 'draw' | 'loss' {
  if (score > 0) return 'win';
  if (score < 0) return 'loss';
  return 'draw';
}

function findImmediateWinningMoves(board: Board, player: Player): number[] {
  const winningMoves: number[] = [];
  for (const idx of getAvailableMoves(board)) {
    const test = cloneBoard(board);
    test[idx] = player;
    if (evaluateBoardState(test).winner === player) {
      winningMoves.push(idx);
    }
  }
  return winningMoves;
}

function findForkMoves(board: Board, player: Player): number[] {
  const forks: number[] = [];
  for (const idx of getAvailableMoves(board)) {
    const test = cloneBoard(board);
    test[idx] = player;
    if (evaluateBoardState(test).winner === player) continue;
    const threats = findImmediateWinningMoves(test, player);
    if (threats.length >= 2) {
      forks.push(idx);
    }
  }
  return forks;
}

function classifyIntent(
  boardBefore: Board,
  move: number,
  player: Player,
  difficulty: Difficulty,
): MoveIntent {
  const opponent = getOpponent(player);
  const immediateWins = findImmediateWinningMoves(boardBefore, player);
  if (immediateWins.includes(move)) {
    return 'winning';
  }

  const immediateBlocks = findImmediateWinningMoves(boardBefore, opponent);
  if (immediateBlocks.includes(move)) {
    return 'blocking';
  }

  const forks = findForkMoves(boardBefore, player);
  if (forks.includes(move)) {
    return 'fork';
  }

  const oppForks = findForkMoves(boardBefore, opponent);
  if (oppForks.includes(move)) {
    return 'block-fork';
  }

  if (move === 4) {
    return 'center';
  }

  const emptyCount = getAvailableMoves(boardBefore).length;
  if (emptyCount >= 8) {
    return 'opening';
  }

  if (difficulty === 'easy') {
    return 'random';
  }

  return CORNERS.includes(move as (typeof CORNERS)[number]) ? 'strategic' : 'defending';
}

function buildSimpleExplanation(intent: MoveIntent, move: number, score: number): string {
  const cellName = formatCellName(move);
  switch (intent) {
    case 'winning':
      return `I selected the ${cellName} because it completes three in a row and wins the game.`;
    case 'blocking':
      return `I placed my mark in the ${cellName} to block your winning line.`;
    case 'fork':
      return `I chose the ${cellName} because it creates two ways to win on my next turn.`;
    case 'block-fork':
      return `I selected the ${cellName} to stop you from setting up a double threat.`;
    case 'center':
      return `I picked the center square because it gives me the most ways to line up three in a row.`;
    case 'opening':
      return `I started in the ${cellName} to build strong options early in the game.`;
    case 'strategic':
      return score > 0
        ? `I selected the ${cellName} because it puts me in a winning position.`
        : `I selected the ${cellName} to keep my best chances of winning or drawing.`;
    case 'defending':
      return `I chose the ${cellName} to protect the board and prevent a loss.`;
    case 'random':
    default:
      return `I chose the ${cellName} to keep the game moving and explore new lines.`;
  }
}

function buildTechnicalExplanation(
  algorithm: AlgorithmType,
  move: number,
  score: number,
  evaluatedStates: number,
  prunedBranches: number,
  executionTimeMs: number,
  intent: MoveIntent,
): string {
  const { row, col } = indexToRowCol(move);
  const outcomeLabel = score > 0 ? 'forced win' : score < 0 ? 'defensive delay' : 'draw-guaranteed';

  if (algorithm === 'random-heuristic') {
    return `Easy mode (${intent}): Selected cell (${row}, ${col}) after inspecting ${evaluatedStates} immediate states in ${executionTimeMs.toFixed(2)} ms.`;
  }
  if (algorithm === 'heuristic') {
    return `Heuristic evaluation (${intent}): Prioritized tactical rules (win → block → fork → center → corner) and chose (${row}, ${col}) across ${evaluatedStates} candidate states in ${executionTimeMs.toFixed(2)} ms.`;
  }
  if (algorithm === 'minimax') {
    return `Minimax search selected (${row}, ${col}) with depth-adjusted score ${score >= 0 ? `+${score}` : score} (${outcomeLabel}) after evaluating ${evaluatedStates.toLocaleString()} game states in ${executionTimeMs.toFixed(2)} ms.`;
  }
  return `Minimax with Alpha-Beta Pruning selected (${row}, ${col}) with optimal score ${score >= 0 ? `+${score}` : score} (${outcomeLabel}). Evaluated ${evaluatedStates.toLocaleString()} states and pruned ${prunedBranches.toLocaleString()} suboptimal branches in ${executionTimeMs.toFixed(2)} ms.`;
}

/**
 * Pure Minimax algorithm without pruning (used for comparison and testing).
 */
export function runPlainMinimax(
  board: Board,
  aiPlayer: Player,
): { bestMove: number; bestScore: number; evaluatedStates: number; executionTimeMs: number } {
  const start = performance.now();
  let evaluatedStates = 0;

  function minimax(currentBoard: Board, depth: number, isMaximizing: boolean): number {
    evaluatedStates++;
    const status = evaluateBoardState(currentBoard);
    if (status.isTerminal) {
      return scoreOutcome(status.winner, depth, aiPlayer);
    }

    const activePlayer = isMaximizing ? aiPlayer : getOpponent(aiPlayer);
    const available = getAvailableMoves(currentBoard);

    if (isMaximizing) {
      let best = -Infinity;
      for (const idx of available) {
        currentBoard[idx] = activePlayer;
        const val = minimax(currentBoard, depth + 1, false);
        currentBoard[idx] = null;
        if (val > best) best = val;
      }
      return best;
    } else {
      let best = Infinity;
      for (const idx of available) {
        currentBoard[idx] = activePlayer;
        const val = minimax(currentBoard, depth + 1, true);
        currentBoard[idx] = null;
        if (val < best) best = val;
      }
      return best;
    }
  }

  const working = cloneBoard(board);
  const available = getAvailableMoves(working);
  let bestMove = available[0] ?? -1;
  let bestScore = -Infinity;

  for (const idx of available) {
    working[idx] = aiPlayer;
    const score = minimax(working, 1, false);
    working[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }

  const executionTimeMs = Math.max(0.01, Number((performance.now() - start).toFixed(3)));
  return { bestMove, bestScore, evaluatedStates, executionTimeMs };
}

/**
 * Minimax with Alpha-Beta Pruning and optional decision tree snapshot for AI Lab.
 */
export function runAlphaBetaMinimax(
  board: Board,
  aiPlayer: Player,
  options: { includeTree?: boolean; maxTreeDepth?: number } = {},
): {
  bestMove: number;
  bestScore: number;
  evaluatedStates: number;
  prunedBranches: number;
  executionTimeMs: number;
  candidateMoves: CandidateMove[];
  decisionTree?: DecisionTreeNode;
} {
  const start = performance.now();
  const includeTree = options.includeTree ?? false;
  const maxTreeDepth = options.maxTreeDepth ?? 3;
  let evaluatedStates = 0;
  let prunedBranches = 0;
  let nodeCounter = 0;

  // Order moves (center, corners, edges) to maximize alpha-beta pruning efficiency
  const ORDER_PRIORITY = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  function getOrderedMoves(b: Board): number[] {
    return ORDER_PRIORITY.filter((idx) => b[idx] === null);
  }

  function alphaBeta(
    currentBoard: Board,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    buildTree: boolean,
    moveIndex: number | null,
    movePlayer: Player | null,
  ): { score: number; node?: DecisionTreeNode } {
    evaluatedStates++;
    const status = evaluateBoardState(currentBoard);

    if (status.isTerminal) {
      const terminalScore = scoreOutcome(status.winner, depth, aiPlayer);
      return {
        score: terminalScore,
        node: buildTree
          ? {
              id: `node-${++nodeCounter}`,
              move: moveIndex,
              player: movePlayer,
              depth,
              score: terminalScore,
              alpha: Number.isFinite(alpha) ? alpha : null,
              beta: Number.isFinite(beta) ? beta : null,
              pruned: false,
              isOptimal: false,
              board: cloneBoard(currentBoard),
              label: status.winner
                ? `${status.winner} wins (${terminalScore >= 0 ? '+' : ''}${terminalScore})`
                : 'Draw (0)',
              children: [],
            }
          : undefined,
      };
    }

    const activePlayer = isMaximizing ? aiPlayer : getOpponent(aiPlayer);
    const available = getOrderedMoves(currentBoard);
    const children: DecisionTreeNode[] = [];
    const shouldExpandChildren = buildTree && depth < maxTreeDepth;

    let bestScore = isMaximizing ? -Infinity : Infinity;
    let localAlpha = alpha;
    let localBeta = beta;

    for (let i = 0; i < available.length; i++) {
      const idx = available[i];
      currentBoard[idx] = activePlayer;

      const childResult = alphaBeta(
        currentBoard,
        depth + 1,
        localAlpha,
        localBeta,
        !isMaximizing,
        shouldExpandChildren,
        idx,
        activePlayer,
      );

      if (shouldExpandChildren && childResult.node) {
        children.push(childResult.node);
      }

      currentBoard[idx] = null;

      if (isMaximizing) {
        if (childResult.score > bestScore) {
          bestScore = childResult.score;
        }
        if (bestScore > localAlpha) {
          localAlpha = bestScore;
        }
      } else {
        if (childResult.score < bestScore) {
          bestScore = childResult.score;
        }
        if (bestScore < localBeta) {
          localBeta = bestScore;
        }
      }

      if (localBeta <= localAlpha) {
        const remaining = available.length - (i + 1);
        if (remaining > 0) {
          prunedBranches += remaining;
          if (shouldExpandChildren) {
            for (let j = i + 1; j < available.length; j++) {
              const prunedIdx = available[j];
              const prunedBoard = cloneBoard(currentBoard);
              prunedBoard[prunedIdx] = activePlayer;
              const { row, col } = indexToRowCol(prunedIdx);
              children.push({
                id: `node-${++nodeCounter}`,
                move: prunedIdx,
                player: activePlayer,
                depth: depth + 1,
                score: 0,
                alpha: Number.isFinite(localAlpha) ? localAlpha : null,
                beta: Number.isFinite(localBeta) ? localBeta : null,
                pruned: true,
                isOptimal: false,
                board: prunedBoard,
                label: `Pruned (${row},${col})`,
                children: [],
              });
            }
          }
        }
        break;
      }
    }

    // Mark optimal child in tree
    if (shouldExpandChildren && children.length > 0) {
      let bestChild: DecisionTreeNode | null = null;
      for (const child of children) {
        if (child.pruned) continue;
        if (!bestChild) {
          bestChild = child;
        } else if (isMaximizing ? child.score > bestChild.score : child.score < bestChild.score) {
          bestChild = child;
        }
      }
      if (bestChild) {
        bestChild.isOptimal = true;
      }
    }

    const { row, col } = moveIndex !== null ? indexToRowCol(moveIndex) : { row: 0, col: 0 };
    return {
      score: bestScore,
      node: buildTree
        ? {
            id: `node-${++nodeCounter}`,
            move: moveIndex,
            player: movePlayer,
            depth,
            score: bestScore,
            alpha: Number.isFinite(localAlpha) ? localAlpha : null,
            beta: Number.isFinite(localBeta) ? localBeta : null,
            pruned: false,
            isOptimal: false,
            board: cloneBoard(currentBoard),
            label:
              moveIndex === null
                ? `Root (${aiPlayer} to move)`
                : `${movePlayer} → (${row},${col}) [${bestScore >= 0 ? '+' : ''}${bestScore}]`,
            children,
          }
        : undefined,
    };
  }

  const working = cloneBoard(board);
  const available = getOrderedMoves(working);
  const candidateMoves: CandidateMove[] = [];
  const rootChildren: DecisionTreeNode[] = [];

  let bestMove = available[0] ?? -1;
  let bestScore = -Infinity;
  let rootAlpha = -Infinity;
  const rootBeta = Infinity;

  for (let i = 0; i < available.length; i++) {
    const idx = available[i];
    working[idx] = aiPlayer;
    const res = alphaBeta(
      working,
      1,
      rootAlpha,
      rootBeta,
      false,
      includeTree,
      idx,
      aiPlayer,
    );
    working[idx] = null;

    const { row, col } = indexToRowCol(idx);
    candidateMoves.push({
      index: idx,
      row,
      col,
      score: res.score,
      outcome: scoreToOutcome(res.score),
      isOptimal: false,
      pruned: false,
    });

    if (includeTree && res.node) {
      rootChildren.push(res.node);
    }

    if (res.score > bestScore) {
      bestScore = res.score;
      bestMove = idx;
    }
    if (bestScore > rootAlpha) {
      rootAlpha = bestScore;
    }
  }

  // Sort candidates by score descending, then index ascending for predictable display
  candidateMoves.sort((a, b) => b.score - a.score || a.index - b.index);
  for (const c of candidateMoves) {
    if (c.score === bestScore) {
      c.isOptimal = true;
    }
  }

  if (includeTree) {
    for (const child of rootChildren) {
      if (child.move === bestMove) {
        child.isOptimal = true;
      }
    }
  }

  const executionTimeMs = Math.max(0.01, Number((performance.now() - start).toFixed(3)));

  const decisionTree: DecisionTreeNode | undefined = includeTree
    ? {
        id: 'node-root',
        move: null,
        player: null,
        depth: 0,
        score: bestScore,
        alpha: Number.isFinite(rootAlpha) ? rootAlpha : null,
        beta: null,
        pruned: false,
        isOptimal: true,
        board: cloneBoard(board),
        label: `Root (${aiPlayer} to move) [${bestScore >= 0 ? '+' : ''}${bestScore}]`,
        children: rootChildren,
      }
    : undefined;

  return {
    bestMove,
    bestScore,
    evaluatedStates,
    prunedBranches,
    executionTimeMs,
    candidateMoves,
    decisionTree,
  };
}

function chooseEasyMove(
  board: Board,
  aiPlayer: Player,
  randomFn: () => number,
): { move: number; evaluatedStates: number; executionTimeMs: number } {
  const start = performance.now();
  const available = getAvailableMoves(board);
  let evaluatedStates = available.length;

  // Occasionally (~30%) use simple immediate win or block rules
  if (randomFn() < 0.3) {
    const wins = findImmediateWinningMoves(board, aiPlayer);
    evaluatedStates += available.length;
    if (wins.length > 0) {
      return {
        move: wins[0],
        evaluatedStates,
        executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
      };
    }

    const blocks = findImmediateWinningMoves(board, getOpponent(aiPlayer));
    evaluatedStates += available.length;
    if (blocks.length > 0) {
      return {
        move: blocks[0],
        evaluatedStates,
        executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
      };
    }
  }

  const randomIndex = Math.floor(randomFn() * available.length);
  const move = available[randomIndex];
  return {
    move,
    evaluatedStates,
    executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
  };
}

function chooseMediumMove(
  board: Board,
  aiPlayer: Player,
): { move: number; evaluatedStates: number; executionTimeMs: number } {
  const start = performance.now();
  const opponent = getOpponent(aiPlayer);
  const available = getAvailableMoves(board);
  let evaluatedStates = 0;

  // 1. Immediate winning move
  evaluatedStates += available.length;
  const wins = findImmediateWinningMoves(board, aiPlayer);
  if (wins.length > 0) {
    return {
      move: wins[0],
      evaluatedStates,
      executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
    };
  }

  // 2. Immediate block against opponent
  evaluatedStates += available.length;
  const blocks = findImmediateWinningMoves(board, opponent);
  if (blocks.length > 0) {
    return {
      move: blocks[0],
      evaluatedStates,
      executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
    };
  }

  // 3. Create a fork
  evaluatedStates += available.length * 2;
  const forks = findForkMoves(board, aiPlayer);
  if (forks.length > 0) {
    return {
      move: forks[0],
      evaluatedStates,
      executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
    };
  }

  // 4. Block opponent's fork (or force defense if multiple forks exist)
  evaluatedStates += available.length * 2;
  const oppForks = findForkMoves(board, opponent);
  if (oppForks.length === 1) {
    return {
      move: oppForks[0],
      evaluatedStates,
      executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
    };
  }
  if (oppForks.length > 1) {
    // Force opponent to defend on a cell that isn't a fork for them
    for (const idx of available) {
      const test = cloneBoard(board);
      test[idx] = aiPlayer;
      const aiThreats = findImmediateWinningMoves(test, aiPlayer);
      if (aiThreats.length > 0 && !oppForks.includes(aiThreats[0])) {
        return {
          move: idx,
          evaluatedStates,
          executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
        };
      }
    }
    return {
      move: oppForks[0],
      evaluatedStates,
      executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
    };
  }

  // 5. Center
  evaluatedStates += 1;
  if (board[4] === null) {
    return {
      move: 4,
      evaluatedStates,
      executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
    };
  }

  // 6. Opposite corner
  for (const corner of CORNERS) {
    evaluatedStates += 1;
    const opp = OPPOSITE_CORNERS[corner];
    if (board[corner] === opponent && board[opp] === null) {
      return {
        move: opp,
        evaluatedStates,
        executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
      };
    }
  }

  // 7. Empty corner
  for (const corner of CORNERS) {
    evaluatedStates += 1;
    if (board[corner] === null) {
      return {
        move: corner,
        evaluatedStates,
        executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
      };
    }
  }

  // 8. Empty edge
  for (const edge of EDGES) {
    evaluatedStates += 1;
    if (board[edge] === null) {
      return {
        move: edge,
        evaluatedStates,
        executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
      };
    }
  }

  return {
    move: available[0],
    evaluatedStates,
    executionTimeMs: Math.max(0.01, Number((performance.now() - start).toFixed(3))),
  };
}

export function calculateAIMove(
  board: Board,
  aiPlayer: Player,
  difficulty: Difficulty,
  options: {
    algorithm?: AlgorithmType;
    includeComparison?: boolean;
    includeTree?: boolean;
    randomFn?: () => number;
  } = {},
): AIDecision {
  if (!isValidBoardStructure(board)) {
    throw new Error('Invalid board structure provided to AI engine.');
  }
  const boardStatus = evaluateBoardState(board);
  if (boardStatus.isTerminal) {
    throw new Error('Cannot calculate AI move on a completed board.');
  }

  const available = getAvailableMoves(board);
  if (available.length === 0) {
    throw new Error('No legal moves available.');
  }

  const includeComparison = options.includeComparison ?? true;
  const includeTree = options.includeTree ?? false;
  const randomFn = options.randomFn ?? Math.random;

  // Always compute exact alpha-beta analysis for candidate moves & comparison when requested
  const alphaBetaResult = runAlphaBetaMinimax(board, aiPlayer, {
    includeTree,
    maxTreeDepth: 3,
  });

  const plainMinimaxResult = includeComparison
    ? runPlainMinimax(board, aiPlayer)
    : {
        bestMove: alphaBetaResult.bestMove,
        bestScore: alphaBetaResult.bestScore,
        evaluatedStates: alphaBetaResult.evaluatedStates,
        executionTimeMs: alphaBetaResult.executionTimeMs,
      };

  const statesSavedPercent =
    plainMinimaxResult.evaluatedStates > 0
      ? Number(
          Math.max(
            0,
            ((plainMinimaxResult.evaluatedStates - alphaBetaResult.evaluatedStates) /
              plainMinimaxResult.evaluatedStates) *
              100,
          ).toFixed(1),
        )
      : 0;

  const comparison: AlgorithmComparison = {
    minimaxStates: plainMinimaxResult.evaluatedStates,
    alphaBetaStates: alphaBetaResult.evaluatedStates,
    minimaxTimeMs: plainMinimaxResult.executionTimeMs,
    alphaBetaTimeMs: alphaBetaResult.executionTimeMs,
    prunedBranches: alphaBetaResult.prunedBranches,
    statesSavedPercent,
  };

  if (difficulty === 'easy') {
    const easy = chooseEasyMove(board, aiPlayer, randomFn);
    const chosenCandidate = alphaBetaResult.candidateMoves.find((c) => c.index === easy.move);
    const score = chosenCandidate?.score ?? 0;
    const intent = classifyIntent(board, easy.move, aiPlayer, 'easy');
    return {
      move: easy.move,
      player: aiPlayer,
      difficulty,
      algorithm: 'random-heuristic',
      intent,
      score,
      simpleExplanation: buildSimpleExplanation(intent, easy.move, score),
      technicalExplanation: buildTechnicalExplanation(
        'random-heuristic',
        easy.move,
        score,
        easy.evaluatedStates,
        0,
        easy.executionTimeMs,
        intent,
      ),
      evaluatedStates: easy.evaluatedStates,
      prunedBranches: 0,
      executionTimeMs: easy.executionTimeMs,
      comparison,
      candidateMoves: alphaBetaResult.candidateMoves,
      decisionTree: alphaBetaResult.decisionTree,
    };
  }

  if (difficulty === 'medium') {
    const med = chooseMediumMove(board, aiPlayer);
    const chosenCandidate = alphaBetaResult.candidateMoves.find((c) => c.index === med.move);
    const score = chosenCandidate?.score ?? 0;
    const intent = classifyIntent(board, med.move, aiPlayer, 'medium');
    return {
      move: med.move,
      player: aiPlayer,
      difficulty,
      algorithm: 'heuristic',
      intent,
      score,
      simpleExplanation: buildSimpleExplanation(intent, med.move, score),
      technicalExplanation: buildTechnicalExplanation(
        'heuristic',
        med.move,
        score,
        med.evaluatedStates,
        0,
        med.executionTimeMs,
        intent,
      ),
      evaluatedStates: med.evaluatedStates,
      prunedBranches: 0,
      executionTimeMs: med.executionTimeMs,
      comparison,
      candidateMoves: alphaBetaResult.candidateMoves,
      decisionTree: alphaBetaResult.decisionTree,
    };
  }

  // HARD difficulty (or explicit minimax / alpha-beta)
  const chosenAlgo: AlgorithmType =
    options.algorithm === 'minimax' ? 'minimax' : 'alpha-beta';

  const selectedMove =
    chosenAlgo === 'minimax' ? plainMinimaxResult.bestMove : alphaBetaResult.bestMove;
  const selectedScore =
    chosenAlgo === 'minimax' ? plainMinimaxResult.bestScore : alphaBetaResult.bestScore;
  const evaluatedStates =
    chosenAlgo === 'minimax'
      ? plainMinimaxResult.evaluatedStates
      : alphaBetaResult.evaluatedStates;
  const prunedBranches =
    chosenAlgo === 'minimax' ? 0 : alphaBetaResult.prunedBranches;
  const executionTimeMs =
    chosenAlgo === 'minimax'
      ? plainMinimaxResult.executionTimeMs
      : alphaBetaResult.executionTimeMs;

  const intent = classifyIntent(board, selectedMove, aiPlayer, 'hard');
  return {
    move: selectedMove,
    player: aiPlayer,
    difficulty: 'hard',
    algorithm: chosenAlgo,
    intent,
    score: selectedScore,
    simpleExplanation: buildSimpleExplanation(intent, selectedMove, selectedScore),
    technicalExplanation: buildTechnicalExplanation(
      chosenAlgo,
      selectedMove,
      selectedScore,
      evaluatedStates,
      prunedBranches,
      executionTimeMs,
      intent,
    ),
    evaluatedStates,
    prunedBranches,
    executionTimeMs,
    comparison,
    candidateMoves: alphaBetaResult.candidateMoves,
    decisionTree: alphaBetaResult.decisionTree,
  };
}

export function analyzePosition(
  board: Board,
  playerToMove: Player,
  includeTree = true,
): AIDecision {
  return calculateAIMove(board, playerToMove, 'hard', {
    algorithm: 'alpha-beta',
    includeComparison: true,
    includeTree,
  });
}
