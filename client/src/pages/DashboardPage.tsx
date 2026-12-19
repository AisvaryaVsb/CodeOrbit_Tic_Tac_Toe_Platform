import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BarChart3,
  Bot,
  Cpu,
  History,
  Lightbulb,
  Play,
  Puzzle,
  Trophy,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Achievement, AnalyticsData } from '../types';

export const DashboardPage: React.FC = () => {
  const { user, ensureSession } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await ensureSession();
        const [aData, achData] = await Promise.all([
          api.analytics.get(),
          api.achievements.list(),
        ]);
        if (active) {
          setAnalytics(aData);
          setAchievements(achData.achievements);
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Could not reach the game server to load your stats.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [ensureSession]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const summary = analytics?.summary;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Hello, {user?.profile.displayName || 'Player'}!
          </h1>
          <p className="mt-1 text-slate-600">
            Ready for your next match? Pick a mode below or review your progress.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/play')}
          className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-base font-bold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Play className="h-5 w-5 fill-current" aria-hidden="true" />
          Start New Game
        </button>
      </div>

      {/* Friendly Plain-English Stats Banner */}
      {loadError && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{loadError}</span>
        </div>
      )}

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <p className="text-slate-500">Loading your summary...</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl bg-blue-50/70 p-4">
              <p className="text-sm font-semibold text-blue-800">Games Played</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">
                {summary?.totalGames ?? 0}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                You have played {summary?.totalGames ?? 0} games.
              </p>
            </div>

            <div className="rounded-2xl bg-teal-50/70 p-4">
              <p className="text-sm font-semibold text-teal-800">Games Won</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">
                {summary?.totalWins ?? 0}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                You won {summary?.totalWins ?? 0} games.
              </p>
            </div>

            <div className="rounded-2xl bg-violet-50/70 p-4">
              <p className="text-sm font-semibold text-violet-800">Winning Rate</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">
                {summary?.winRate ?? 0}%
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Your winning rate is {summary?.winRate ?? 0}%.
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50/70 p-4">
              <p className="text-sm font-semibold text-amber-800">Badges Earned</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">
                {unlockedCount} / {achievements.length || 6}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Best streak: {summary?.longestStreak ?? 0} wins in a row.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Quick Modes & Smart Recommendations */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">Choose What to Do</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              to="/play?mode=human-vs-ai"
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
            >
              <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                <Bot className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Play with Computer</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Easy, Medium, or unbeatable Hard AI.
                </p>
              </div>
            </Link>

            <Link
              to="/play?mode=human-vs-human"
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300"
            >
              <div className="rounded-xl bg-teal-100 p-3 text-teal-700">
                <Users className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Play with Friend</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Take turns together on this device.
                </p>
              </div>
            </Link>

            <Link
              to="/challenges"
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-300"
            >
              <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
                <Puzzle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Tactical Challenges</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Find winning moves in tricky board puzzles.
                </p>
              </div>
            </Link>

            <Link
              to="/ai-lab"
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300"
            >
              <div className="rounded-xl bg-indigo-100 p-3 text-indigo-700">
                <Cpu className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">AI Decision Explorer</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Visualize Minimax trees &amp; Alpha-Beta pruning.
                </p>
              </div>
            </Link>
          </div>

          {/* Recent Matches */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-bold text-slate-900">
                <History className="h-5 w-5 text-slate-500" aria-hidden="true" />
                Recent Matches
              </h3>
              <Link to="/history" className="text-sm font-semibold text-blue-600 hover:underline">
                View All →
              </Link>
            </div>

            {analytics?.recentMatches.length ? (
              <ul className="mt-3 divide-y divide-slate-100">
                {analytics.recentMatches.slice(0, 4).map((g) => (
                  <li key={g.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-semibold text-slate-800">
                        vs {g.opponentName}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {g.moves.length} moves • {Math.round(g.durationMs / 1000)}s
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          g.resultForUser === 'win'
                            ? 'bg-teal-100 text-teal-800'
                            : g.resultForUser === 'draw'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {g.resultForUser}
                      </span>
                      <Link
                        to={`/replay/${g.id}`}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        Replay
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No completed games yet. Play your first match to see it here!
              </p>
            )}
          </div>
        </div>

        {/* Smart Recommendations & Quick Links */}
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Lightbulb className="h-5 w-5 text-amber-500" aria-hidden="true" />
            Smart Suggestions
          </h2>

          <div className="space-y-3">
            {(analytics?.recommendations || []).map((rec) => (
              <div
                key={rec.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <h3 className="font-bold text-slate-900">{rec.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{rec.message}</p>
                <Link
                  to={rec.actionRoute}
                  className="mt-3 inline-block text-sm font-bold text-blue-600 hover:underline"
                >
                  {rec.actionLabel} →
                </Link>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-bold text-slate-900">
                <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Achievements
              </span>
              <Link to="/leaderboard" className="text-sm font-semibold text-blue-600 hover:underline">
                Leaderboard →
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {achievements.slice(0, 4).map((ach) => (
                <div
                  key={ach.type}
                  className={`rounded-xl p-2.5 text-xs ${
                    ach.unlocked
                      ? 'bg-teal-50 text-teal-900 ring-1 ring-teal-200'
                      : 'bg-slate-50 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-1 font-bold">
                    <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{ach.title}</span>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/analytics"
              className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              View Detailed Progress
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
