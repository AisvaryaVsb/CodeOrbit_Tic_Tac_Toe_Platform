import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lightbulb, Puzzle, RotateCcw, XCircle } from 'lucide-react';
import { GameBoard } from '../components/GameBoard';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { Board, ChallengePuzzle } from '../types';
import { soundFX } from '../utils/sound';

export const ChallengeModePage: React.FC = () => {
  const { ensureSession } = useAuth();
  const { soundEnabled } = useSettings();
  const [challenges, setChallenges] = useState<ChallengePuzzle[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [displayBoard, setDisplayBoard] = useState<Board | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{
    solved: boolean;
    message: string;
    optimalMoves: number[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        await ensureSession();
        const res = await api.challenges.list();
        setChallenges(res.challenges);
        if (res.challenges[0]) {
          setDisplayBoard(res.challenges[0].board);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load challenges.');
      } finally {
        setLoading(false);
      }
    })();
  }, [ensureSession]);

  const activePuzzle = challenges[activeIdx];

  const selectPuzzle = (idx: number) => {
    setActiveIdx(idx);
    setDisplayBoard(challenges[idx].board);
    setShowHint(false);
    setFeedback(null);
  };

  const handleMoveAttempt = async (cellIndex: number) => {
    if (!activePuzzle || submitting || feedback?.solved) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.challenges.attempt(activePuzzle.id, cellIndex);
      setDisplayBoard(res.boardAfter);
      setFeedback({
        solved: res.solved,
        message: res.feedback,
        optimalMoves: res.optimalMoves,
      });

      if (res.solved) {
        soundFX.playWin(soundEnabled);
        setChallenges((prev) =>
          prev.map((c) => (c.id === activePuzzle.id ? { ...c, solved: true } : c)),
        );
      } else {
        soundFX.playDraw(soundEnabled);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate your move.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-center text-slate-600">Loading puzzles...</div>;
  }

  if (error && !activePuzzle) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <AlertCircle className="mx-auto mb-2 h-6 w-6 text-rose-600" aria-hidden="true" />
          <p className="font-bold">{error}</p>
        </div>
      </div>
    );
  }

  if (!activePuzzle || !displayBoard) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-center text-slate-600">No challenges available.</div>;
  }

  const solvedCount = challenges.filter((c) => c.solved).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-extrabold text-slate-900">
            <Puzzle className="h-7 w-7 text-violet-600" aria-hidden="true" />
            Tactical Challenge Mode
          </h1>
          <p className="mt-1 text-slate-600">
            Practice spotting winning moves, blocks, and double threats in real board positions.
          </p>
        </div>

        <div className="rounded-2xl bg-teal-50 px-4 py-2 text-sm font-bold text-teal-800 ring-1 ring-teal-200">
          Solved: {solvedCount} / {challenges.length}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Puzzle List */}
        <aside className="space-y-2.5 lg:col-span-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Select a Puzzle
          </h2>
          {challenges.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => selectPuzzle(idx)}
              className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                idx === activeIdx
                  ? 'border-blue-500 bg-blue-50/70 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div>
                <span className="text-xs font-bold uppercase text-slate-500">
                  #{idx + 1} • {c.difficulty}
                </span>
                <p className="font-bold text-slate-900">{c.title}</p>
              </div>
              {c.solved && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600" aria-label="Solved" />
              )}
            </button>
          ))}
        </aside>

        {/* Active Puzzle Board */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold uppercase text-violet-800">
              {activePuzzle.difficulty} Puzzle
            </span>
            <span className="text-sm font-bold text-blue-700">
              Playing as {activePuzzle.playerToMove}
            </span>
          </div>

          <h2 className="mt-3 text-2xl font-extrabold text-slate-900">{activePuzzle.title}</h2>
          <p className="mt-1.5 text-base text-slate-600">{activePuzzle.description}</p>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">
            <GameBoard
              board={displayBoard}
              onCellClick={handleMoveAttempt}
              disabled={submitting || Boolean(feedback?.solved)}
              hintIndex={showHint ? activePuzzle.optimalMoves[0] : null}
            />
          </div>

          {showHint && (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <strong>Hint:</strong> {activePuzzle.hint}
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 text-sm ${
                feedback.solved
                  ? 'border-teal-200 bg-teal-50 text-teal-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {feedback.solved ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              )}
              <div>
                <p className="font-bold">
                  {feedback.solved ? 'Correct Move!' : 'Try Another Square'}
                </p>
                <p className="mt-1">{feedback.message}</p>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 hover:bg-amber-100"
            >
              <Lightbulb className="h-4 w-4" />
              {showHint ? 'Hide Hint' : 'Show Hint'}
            </button>

            <button
              type="button"
              onClick={() => {
                setDisplayBoard(activePuzzle.board);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Puzzle
            </button>

            {activeIdx < challenges.length - 1 && (
              <button
                type="button"
                onClick={() => selectPuzzle(activeIdx + 1)}
                className="rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Next Puzzle →
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
