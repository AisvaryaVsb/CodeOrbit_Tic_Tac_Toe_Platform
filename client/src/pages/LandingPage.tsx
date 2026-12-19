import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Cpu,
  Puzzle,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, continueAsGuest } = useAuth();
  const [showLearnGuide, setShowLearnGuide] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleQuickStart = async (target: string) => {
    setBusy(true);
    try {
      if (!user) {
        await continueAsGuest();
      }
    } catch {
      // Allow navigation even if guest session creation is temporarily offline
    } finally {
      setBusy(false);
      navigate(target);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Hero Section */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-sm font-semibold text-blue-700">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Friendly Smart Tic-Tac-Toe for Everyone
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Welcome to XO Intelligence!
          </h1>
          <p className="mt-3 text-lg font-medium text-slate-600 sm:text-xl">
            Play, Learn and Challenge Your Mind.
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-base text-slate-500">
            Jump right into a quick match in seconds, play with a friend beside you, or explore how our smart computer opponent thinks step by step.
          </p>
        </div>

        {/* Three Large Primary Options */}
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleQuickStart('/play?mode=human-vs-ai')}
            className="group flex flex-col items-start rounded-2xl border-2 border-blue-200 bg-blue-50/60 p-6 text-left transition hover:border-blue-400 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
              <Bot className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">1. Play with Computer</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Pick Easy, Medium, or Hard and enjoy a friendly match against our intelligent AI.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-blue-700 group-hover:underline">
              Start Playing →
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleQuickStart('/play?mode=human-vs-human')}
            className="group flex flex-col items-start rounded-2xl border-2 border-teal-200 bg-teal-50/60 p-6 text-left transition hover:border-teal-400 hover:bg-teal-50 focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">2. Play with Friend</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Take turns on the same screen with a friend or family member and keep score together.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-teal-700 group-hover:underline">
              Play Together →
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowLearnGuide((prev) => !prev)}
            aria-expanded={showLearnGuide}
            aria-controls="beginner-tips-panel"
            className="group flex flex-col items-start rounded-2xl border-2 border-violet-200 bg-violet-50/60 p-6 text-left transition hover:border-violet-400 hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-600"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-sm">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">3. Learn How to Play</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Never played before? Read our simple 30-second guide and start playing with confidence.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-violet-700 group-hover:underline">
              {showLearnGuide ? 'Hide Beginner Tips ↑' : 'Show Beginner Tips ↓'}
            </span>
          </button>
        </div>

        {/* Beginner Explanation */}
        <div
          id="learn-how-to-play"
          className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 transition"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">
              How Tic-Tac-Toe Works (Simple 3-Step Guide)
            </h3>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
              Takes 30 seconds to learn
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200/80">
              <div className="flex items-center gap-2 font-bold text-blue-700">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                Step 1: Take Turns
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                One player uses <strong className="text-blue-600">X</strong> and the other uses{' '}
                <strong className="text-teal-600">O</strong>. Click any empty square on the 3×3 grid to place your mark.
              </p>
            </div>

            <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200/80">
              <div className="flex items-center gap-2 font-bold text-teal-700">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                Step 2: Make 3 in a Row
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                Win by lining up three of your marks across a row, down a column, or diagonally from corner to corner.
              </p>
            </div>

            <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200/80">
              <div className="flex items-center gap-2 font-bold text-violet-700">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                Step 3: Block &amp; Win
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                Watch if your opponent has two marks in a line—block the third square! Stuck? Tap the{' '}
                <strong>Hint</strong> button anytime.
              </p>
            </div>
          </div>

          {showLearnGuide && (
            <div
              id="beginner-tips-panel"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-900"
            >
              <span>
                <strong>Pro Beginner Tip:</strong> Starting in the <strong>center</strong> or a{' '}
                <strong>corner</strong> gives you the most ways to build three in a row!
              </span>
              <button
                type="button"
                onClick={() => handleQuickStart('/game?mode=human-vs-ai&difficulty=easy')}
                className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
              >
                Try an Easy Game Now
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Optional Extras for Curious Players & Students */}
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link
          to="/challenges"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
        >
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <Puzzle className="h-5 w-5 text-violet-600" aria-hidden="true" />
            Tactical Challenges
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Solve bite-sized board puzzles and learn how to spot winning moves and double threats.
          </p>
        </Link>

        <Link
          to="/ai-lab"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
        >
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <Cpu className="h-5 w-5 text-blue-600" aria-hidden="true" />
            AI Decision Explorer (Optional)
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Curious how the computer thinks? Inspect Minimax trees, Alpha-Beta pruning, and move scores.
          </p>
        </Link>

        <button
          type="button"
          onClick={() => handleQuickStart('/dashboard')}
          className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300"
        >
          <div className="flex items-center gap-2.5 font-bold text-slate-900">
            <Zap className="h-5 w-5 text-teal-600" aria-hidden="true" />
            Track Your Progress
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            {user
              ? 'Open your dashboard to view simple win stats, replays, and achievements.'
              : 'Sign in or play as a guest to save your game history, streaks, and badges.'}
          </p>
        </button>
      </section>
    </div>
  );
};
