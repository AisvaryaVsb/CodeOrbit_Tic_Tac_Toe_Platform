import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { GameBoard } from '../components/GameBoard';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Board, GameRecord } from '../types';

const EMPTY_BOARD: Board = [null, null, null, null, null, null, null, null, null];

export const GameReplayPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { ensureSession } = useAuth();
  const [game, setGame] = useState<GameRecord | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        await ensureSession();
        const res = await api.games.get(id);
        setGame(res.game);
        setStep(res.game.moves.length);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load match replay.');
      } finally {
        setLoading(false);
      }
    })();
  }, [ensureSession, id]);

  useEffect(() => {
    if (!playing || !game) return;
    if (step >= game.moves.length) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStep((s) => s + 1), 900);
    return () => window.clearTimeout(timer);
  }, [game, playing, step]);

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-center text-slate-600">Loading match replay...</div>;
  }

  if (error || !game) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="font-semibold text-rose-700">{error || 'Match not found.'}</p>
        <Link to="/history" className="mt-4 inline-block text-sm font-bold text-blue-600 hover:underline">
          ← Back to History
        </Link>
      </div>
    );
  }

  const totalSteps = game.moves.length;
  const currentMove = step > 0 ? game.moves[step - 1] : null;
  const boardToShow: Board = currentMove ? currentMove.boardAfter : EMPTY_BOARD;
  const showWinningLine = step === totalSteps ? game.winningLine : null;
  const mistakes = game.moves.filter((m) => !m.isAI && m.isMistake);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        to="/history"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Game History
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Match Replay: {game.playerName} vs {game.opponentName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Outcome: <strong className="uppercase">{game.resultForUser}</strong> • {totalSteps} moves •{' '}
            {Math.round(game.durationMs / 1000)}s
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Board & Replay Controls */}
        <div className="flex flex-col items-center lg:col-span-6">
          <GameBoard
            board={boardToShow}
            winningLine={showWinningLine}
            lastMoveIndex={currentMove?.index ?? null}
          />

          <div className="mt-5 w-full max-w-[380px] space-y-3">
            <input
              type="range"
              aria-label="Replay move scrubber"
              min={0}
              max={totalSteps}
              value={step}
              onChange={(e) => {
                setPlaying(false);
                setStep(Number(e.target.value));
              }}
              className="w-full accent-blue-600"
            />

            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Start</span>
              <span>
                Move {step} of {totalSteps}
              </span>
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStep(0);
                }}
                aria-label="Reset to start"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={step === 0}
                onClick={() => {
                  setPlaying(false);
                  setStep((s) => Math.max(0, s - 1));
                }}
                aria-label="Previous move"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (step >= totalSteps) setStep(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                {playing ? 'Pause' : 'Auto Replay'}
              </button>
              <button
                type="button"
                disabled={step >= totalSteps}
                onClick={() => {
                  setPlaying(false);
                  setStep((s) => Math.min(totalSteps, s + 1));
                }}
                aria-label="Next move"
                className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Move-by-Move Analysis */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Move-by-Move Review</h2>
            <p className="mt-1 text-sm text-slate-600">
              {mistakes.length === 0
                ? 'Clean match! No critical mistakes were detected.'
                : `Found ${mistakes.length} move${mistakes.length > 1 ? 's' : ''} where a stronger square was available.`}
            </p>

            <ol className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
              {game.moves.map((m, idx) => {
                const isSelected = step === idx + 1;
                return (
                  <li key={m.moveNumber}>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setStep(idx + 1);
                      }}
                      className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3 text-left text-sm transition ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/70'
                          : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-500">#{m.moveNumber}</span>
                          <span
                            className={`font-extrabold ${
                              m.player === 'X' ? 'text-blue-600' : 'text-teal-600'
                            }`}
                          >
                            {m.player}
                          </span>
                          <span className="font-semibold text-slate-900">
                            Row {m.row}, Col {m.col}
                          </span>
                          <span className="text-xs text-slate-500">
                            ({m.isAI ? 'Computer' : 'Player'})
                          </span>
                        </div>
                        {m.simpleExplanation && (
                          <p className="mt-1 text-xs text-slate-600">{m.simpleExplanation}</p>
                        )}
                      </div>

                      {!m.isAI && (
                        <span className="shrink-0">
                          {m.isMistake ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                              <AlertTriangle className="h-3 w-3" />
                              Mistake
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-800">
                              <CheckCircle2 className="h-3 w-3" />
                              Good
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
