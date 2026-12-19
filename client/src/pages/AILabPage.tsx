import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown, ChevronRight, Cpu, GitBranch, RotateCcw, Scissors, Sparkles } from 'lucide-react';
import { GameBoard } from '../components/GameBoard';
import { api } from '../services/api';
import { AIDecision, Board, DecisionTreeNode, Player } from '../types';

const PRESETS: Array<{ label: string; board: Board; turn: Player }> = [
  {
    label: 'Fork Decision',
    board: ['X', null, null, null, 'O', null, null, null, 'X'],
    turn: 'O',
  },
  {
    label: 'Midgame Defense',
    board: ['X', 'O', null, null, 'X', null, null, null, 'O'],
    turn: 'X',
  },
  {
    label: 'Endgame Win vs Draw',
    board: ['X', 'O', 'X', 'O', 'X', null, null, null, 'O'],
    turn: 'X',
  },
  {
    label: 'Empty Board Opening',
    board: [null, null, null, null, null, null, null, null, null],
    turn: 'X',
  },
];

const TreeNodeView: React.FC<{ node: DecisionTreeNode; defaultOpen?: boolean }> = ({
  node,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen || node.isOptimal);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="ml-3 border-l border-slate-200 pl-3 pt-1.5">
      <div
        className={`flex flex-wrap items-center gap-2 rounded-xl px-3 py-1.5 text-xs ${
          node.pruned
            ? 'border border-amber-200 bg-amber-50 text-amber-900'
            : node.isOptimal
              ? 'border border-blue-200 bg-blue-50 font-semibold text-blue-900'
              : 'bg-slate-50 text-slate-700'
        }`}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Collapse branch' : 'Expand branch'}
            className="rounded p-0.5 hover:bg-white"
          >
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="inline-block w-4" />
        )}

        <span>{node.label}</span>

        {node.isOptimal && !node.pruned && (
          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
            Optimal
          </span>
        )}
        {node.pruned && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-950">
            <Scissors className="h-3 w-3" aria-hidden="true" />
            Pruned (β ≤ α)
          </span>
        )}
        {node.alpha !== null && node.beta !== null && !node.pruned && (
          <span className="text-[11px] text-slate-500">
            α={node.alpha}, β={node.beta}
          </span>
        )}
      </div>

      {hasChildren && open && (
        <div className="mt-1 space-y-1">
          {node.children.map((child) => (
            <TreeNodeView key={child.id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
};

export const AILabPage: React.FC = () => {
  const [board, setBoard] = useState<Board>(PRESETS[0].board);
  const [playerToMove, setPlayerToMove] = useState<Player>(PRESETS[0].turn);
  const [brush, setBrush] = useState<'X' | 'O' | 'erase'>('X');
  const [analysis, setAnalysis] = useState<AIDecision | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runAnalysis = useCallback(async (targetBoard: Board, turn: Player) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.ai.analyze({
        board: targetBoard,
        playerToMove: turn,
        includeTree: true,
      });
      setAnalysis(res.analysis);
    } catch (err) {
      setAnalysis(null);
      setError(err instanceof Error ? err.message : 'Position could not be analyzed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runAnalysis(board, playerToMove);
  }, [board, playerToMove, runAnalysis]);

  const handleCellEdit = (index: number) => {
    const next = [...board] as Board;
    if (brush === 'erase') {
      next[index] = null;
    } else {
      next[index] = next[index] === brush ? null : brush;
    }
    setBoard(next);
  };

  const chartData = analysis
    ? [
        {
          algorithm: 'Plain Minimax',
          states: analysis.comparison.minimaxStates,
          timeMs: analysis.comparison.minimaxTimeMs,
        },
        {
          algorithm: 'Alpha-Beta Pruning',
          states: analysis.comparison.alphaBetaStates,
          timeMs: analysis.comparison.alphaBetaTimeMs,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            Optional Technical Explorer
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            AI Decision Explorer &amp; Lab
          </h1>
          <p className="mt-1 text-slate-600">
            Experiment with any board position to inspect Minimax evaluation scores, Alpha-Beta pruning, and decision trees.
          </p>
        </div>
      </div>

      {/* Presets */}
      <div className="mt-6 flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setBoard([...preset.board] as Board);
              setPlayerToMove(preset.turn);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setBoard([null, null, null, null, null, null, null, null, null]);
            setPlayerToMove('X');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
        >
          <RotateCcw className="h-4 w-4" />
          Clear Board
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Interactive Position Editor */}
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Interactive Position Editor</h2>
            <span className="text-xs font-semibold text-slate-500">Click squares to edit</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">Place:</span>
              {(['X', 'O', 'erase'] as const).map((tool) => (
                <button
                  key={tool}
                  type="button"
                  onClick={() => setBrush(tool)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    brush === tool
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tool === 'erase' ? 'Clear' : tool}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">Turn:</span>
              {(['X', 'O'] as Player[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlayerToMove(p)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    playerToMove === p
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Clickable Grid */}
          <div className="relative">
            <GameBoard
              board={board}
              size="md"
              candidateScores={analysis?.candidateMoves}
              hintIndex={analysis?.move ?? null}
            />
            <div className="mx-auto mt-3 grid max-w-[310px] grid-cols-3 gap-1.5">
              {board.map((cell, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCellEdit(idx)}
                  className="rounded-lg bg-slate-100 py-1 text-[11px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                >
                  {cell ? `Edit (${cell})` : `Set #${idx + 1}`}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {analysis && (
            <div className="rounded-2xl bg-blue-50/70 p-4 text-sm text-slate-800">
              <div className="flex items-center gap-2 font-bold text-blue-900">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Optimal Move: Row {Math.floor(analysis.move / 3) + 1}, Col {(analysis.move % 3) + 1}
              </div>
              <p className="mt-1 text-slate-700">{analysis.simpleExplanation}</p>
              <p className="mt-1.5 text-xs text-slate-600">{analysis.technicalExplanation}</p>
            </div>
          )}
        </div>

        {/* Right Side: Comparison, Candidate Table, and Decision Tree */}
        <div className="space-y-6 lg:col-span-7">
          {/* Minimax vs Alpha-Beta Performance Comparison */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Minimax vs. Alpha-Beta Pruning Comparison
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Alpha-Beta Pruning cuts away branches that cannot beat the best move already found, giving the exact same optimal move with far fewer calculations.
            </p>

            {loading ? (
              <p className="mt-4 text-sm text-slate-500">Running search algorithms...</p>
            ) : analysis ? (
              <>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <span className="text-xs font-semibold text-slate-500">Minimax States</span>
                    <span className="mt-1 block text-xl font-extrabold text-slate-900">
                      {analysis.comparison.minimaxStates.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-blue-50 p-3">
                    <span className="text-xs font-semibold text-blue-700">Alpha-Beta States</span>
                    <span className="mt-1 block text-xl font-extrabold text-blue-900">
                      {analysis.comparison.alphaBetaStates.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-amber-50 p-3">
                    <span className="text-xs font-semibold text-amber-800">Branches Pruned</span>
                    <span className="mt-1 block text-xl font-extrabold text-amber-900">
                      {analysis.comparison.prunedBranches.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-teal-50 p-3">
                    <span className="text-xs font-semibold text-teal-700">Search Saved</span>
                    <span className="mt-1 block text-xl font-extrabold text-teal-900">
                      {analysis.comparison.statesSavedPercent}%
                    </span>
                  </div>
                </div>

                <div className="mt-4 h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ left: 24, right: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" tick={{ fontSize: 12 }} />
                      <YAxis type="category" dataKey="algorithm" width={130} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="states" name="States Evaluated" fill="#3b82f6" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : null}
          </section>

          {/* Candidate Moves Evaluation */}
          {analysis && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Move Evaluation Scores</h2>
              <p className="mt-1 text-xs text-slate-500">
                Positive scores (+1 to +10) mean a forced win for {playerToMove}; 0 means a draw; negative scores mean a loss against optimal defense.
              </p>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Square</th>
                      <th className="py-2 pr-3">Score</th>
                      <th className="py-2 pr-3">Outcome</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analysis.candidateMoves.map((c) => (
                      <tr key={c.index}>
                        <td className="py-2 pr-3 font-semibold text-slate-800">
                          Row {c.row}, Col {c.col}
                        </td>
                        <td className="py-2 pr-3 font-bold text-slate-900">
                          {c.score > 0 ? `+${c.score}` : c.score}
                        </td>
                        <td className="py-2 pr-3 capitalize text-slate-600">{c.outcome}</td>
                        <td className="py-2">
                          {c.isOptimal ? (
                            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                              Optimal
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Suboptimal</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Decision Tree Visualizer */}
          {analysis?.decisionTree && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <GitBranch className="h-5 w-5 text-violet-600" aria-hidden="true" />
                <h2 className="text-lg font-bold text-slate-900">
                  Minimax &amp; Alpha-Beta Decision Tree
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Click arrows to expand or collapse game states. Highlighted blue paths show optimal play; amber nodes show branches eliminated by Alpha-Beta pruning.
              </p>

              <div className="mt-4 max-h-96 overflow-auto rounded-2xl border border-slate-100 bg-slate-50/50 p-3">
                <TreeNodeView node={analysis.decisionTree} defaultOpen />
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
