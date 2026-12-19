import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Bot, Cpu, Play, Puzzle, Shield, Smile, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Difficulty, GameMode, Player } from '../types';

export const GameSelectionPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { ensureSession } = useAuth();

  const initialMode = (searchParams.get('mode') as GameMode) || 'human-vs-ai';
  const [mode, setMode] = useState<GameMode>(
    ['human-vs-ai', 'human-vs-human', 'ai-vs-ai'].includes(initialMode)
      ? initialMode
      : 'human-vs-ai',
  );
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [humanSymbol, setHumanSymbol] = useState<Player>('X');
  const [friendName, setFriendName] = useState('Friend');
  const [aiXDifficulty, setAiXDifficulty] = useState<Difficulty>('medium');
  const [aiODifficulty, setAiODifficulty] = useState<Difficulty>('hard');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const handleStart = async () => {
    setStarting(true);
    setError('');
    try {
      await ensureSession();
      const params = new URLSearchParams({
        mode,
        difficulty,
        symbol: humanSymbol,
      });
      if (mode === 'human-vs-human' && friendName.trim()) {
        params.set('opponent', friendName.trim());
      }
      if (mode === 'ai-vs-ai') {
        params.set('aiX', aiXDifficulty);
        params.set('aiO', aiODifficulty);
      }
      navigate(`/game?${params.toString()}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the game server. Please try again.',
      );
    } finally {
      setStarting(false);
    }
  };

  const difficultyCards: Array<{
    id: Difficulty;
    title: string;
    description: string;
    badge: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    {
      id: 'easy',
      title: 'Easy',
      description: "Just getting started? Let's have some fun!",
      badge: 'Beginner Friendly',
      icon: Smile,
      accent: 'border-teal-300 bg-teal-50/70 text-teal-800',
    },
    {
      id: 'medium',
      title: 'Medium',
      description: 'Ready for a little challenge?',
      badge: 'Balanced Strategy',
      icon: Sparkles,
      accent: 'border-blue-300 bg-blue-50/70 text-blue-800',
    },
    {
      id: 'hard',
      title: 'Hard',
      description: 'Can you beat our smartest AI?',
      badge: 'Unbeatable Minimax',
      icon: Shield,
      accent: 'border-violet-300 bg-violet-50/70 text-violet-800',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-slate-900">Choose How You Want to Play</h1>
        <p className="mt-2 text-base text-slate-600">
          Pick a game mode below—you can change settings anytime.
        </p>
      </div>

      {/* Step 1: Game Mode */}
      <section className="mt-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          1. Select Game Mode
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setMode('human-vs-ai')}
            className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
              mode === 'human-vs-ai'
                ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <Bot className="h-6 w-6 text-blue-600" aria-hidden="true" />
            <span className="mt-2 font-bold text-slate-900">Play vs Computer</span>
            <span className="mt-0.5 text-xs text-slate-600">Solo match with AI</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('human-vs-human')}
            className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
              mode === 'human-vs-human'
                ? 'border-teal-600 bg-teal-50/70 shadow-sm'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <Users className="h-6 w-6 text-teal-600" aria-hidden="true" />
            <span className="mt-2 font-bold text-slate-900">Play with Friend</span>
            <span className="mt-0.5 text-xs text-slate-600">2 players, same screen</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('ai-vs-ai')}
            className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
              mode === 'ai-vs-ai'
                ? 'border-violet-600 bg-violet-50/70 shadow-sm'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <Cpu className="h-6 w-6 text-violet-600" aria-hidden="true" />
            <span className="mt-2 font-bold text-slate-900">Watch AI vs AI</span>
            <span className="mt-0.5 text-xs text-slate-600">Compare two AI minds</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/challenges')}
            className="flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-4 text-left transition hover:border-amber-300 hover:bg-amber-50/40"
          >
            <Puzzle className="h-6 w-6 text-amber-600" aria-hidden="true" />
            <span className="mt-2 font-bold text-slate-900">Challenge Puzzles</span>
            <span className="mt-0.5 text-xs text-slate-600">Find the winning move</span>
          </button>
        </div>
      </section>

      {/* Step 2: Mode Specific Options */}
      {mode === 'human-vs-ai' && (
        <section className="mt-8 space-y-6">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              2. Pick Computer Difficulty
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {difficultyCards.map((card) => {
                const Icon = card.icon;
                const selected = difficulty === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setDifficulty(card.id)}
                    className={`flex flex-col items-start rounded-2xl border-2 p-5 text-left transition ${
                      selected
                        ? `${card.accent} shadow-sm`
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                        {card.badge}
                      </span>
                    </div>
                    <h3 className="mt-3 text-xl font-extrabold text-slate-900">{card.title}</h3>
                    <p className="mt-1 text-sm text-slate-700">{card.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              3. Choose Your Symbol
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
              <button
                type="button"
                onClick={() => setHumanSymbol('X')}
                className={`rounded-2xl border-2 p-4 text-center transition ${
                  humanSymbol === 'X'
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="block text-3xl font-extrabold text-blue-600">X</span>
                <span className="mt-1 block text-sm font-bold">Play as X (Go First)</span>
              </button>
              <button
                type="button"
                onClick={() => setHumanSymbol('O')}
                className={`rounded-2xl border-2 p-4 text-center transition ${
                  humanSymbol === 'O'
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="block text-3xl font-extrabold text-teal-600">O</span>
                <span className="mt-1 block text-sm font-bold">Play as O (Go Second)</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {mode === 'human-vs-human' && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Friend Match Setup</h2>
          <p className="mt-1 text-sm text-slate-600">
            Player 1 uses <strong className="text-blue-600">X</strong> and goes first. Player 2 uses{' '}
            <strong className="text-teal-600">O</strong>.
          </p>
          <div className="mt-4 max-w-sm">
            <label htmlFor="friend-name" className="block text-sm font-semibold text-slate-700">
              Friend&apos;s Name
            </label>
            <input
              id="friend-name"
              type="text"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="Friend"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>
        </section>
      )}

      {mode === 'ai-vs-ai' && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">AI vs AI Matchup</h2>
          <p className="mt-1 text-sm text-slate-600">
            Watch two computer strategies play step-by-step and compare how many positions they check.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ai-x-diff" className="block text-sm font-semibold text-slate-700">
                Agent X Strategy
              </label>
              <select
                id="ai-x-diff"
                value={aiXDifficulty}
                onChange={(e) => setAiXDifficulty(e.target.value as Difficulty)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base"
              >
                <option value="easy">Easy (Random + Basic Rules)</option>
                <option value="medium">Medium (Heuristic Tactics)</option>
                <option value="hard">Hard (Minimax + Alpha-Beta)</option>
              </select>
            </div>
            <div>
              <label htmlFor="ai-o-diff" className="block text-sm font-semibold text-slate-700">
                Agent O Strategy
              </label>
              <select
                id="ai-o-diff"
                value={aiODifficulty}
                onChange={(e) => setAiODifficulty(e.target.value as Difficulty)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base"
              >
                <option value="easy">Easy (Random + Basic Rules)</option>
                <option value="medium">Medium (Heuristic Tactics)</option>
                <option value="hard">Hard (Minimax + Alpha-Beta)</option>
              </select>
            </div>
          </div>
        </section>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Start Match Button */}
      <div className="mt-8 flex justify-center">
        <button
          type="button"
          disabled={starting}
          onClick={handleStart}
          className="inline-flex items-center gap-2.5 rounded-2xl bg-blue-600 px-8 py-4 text-lg font-bold text-white shadow-md transition hover:bg-blue-700 disabled:opacity-60"
        >
          <Play className="h-5 w-5 fill-current" aria-hidden="true" />
          {starting ? 'Preparing Board...' : 'Start Game'}
        </button>
      </div>
    </div>
  );
};
