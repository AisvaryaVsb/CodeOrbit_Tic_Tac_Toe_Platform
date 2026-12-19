import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Clock, Flame, Play, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { AnalyticsData } from '../types';

export const AnalyticsDashboardPage: React.FC = () => {
  const { ensureSession } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await ensureSession();
        const res = await api.analytics.get();
        setData(res);
      } finally {
        setLoading(false);
      }
    })();
  }, [ensureSession]);

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-center text-slate-600">Loading your progress...</div>;
  }

  if (!data) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-center text-slate-600">Unable to load analytics right now.</div>;
  }

  const { summary, charts, recentMatches } = data;
  const nonZeroPie = charts.outcomeDistribution.filter((d) => d.value > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-extrabold text-slate-900">
            <BarChart3 className="h-7 w-7 text-blue-600" aria-hidden="true" />
            Your Progress &amp; Analytics
          </h1>
          <p className="mt-1 text-slate-600">
            Clear summaries and charts calculated directly from your real matches.
          </p>
        </div>

        <Link
          to="/play"
          className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          <Play className="h-4 w-4 fill-current" />
          Play Another Game
        </Link>
      </div>

      {/* Friendly Plain-Language Summary */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">Total Games</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{summary.totalGames}</p>
          <p className="mt-1 text-sm text-slate-600">You have played {summary.totalGames} games.</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">Victories</p>
          <p className="mt-1 text-3xl font-extrabold text-teal-700">{summary.totalWins}</p>
          <p className="mt-1 text-sm text-slate-600">
            You won {summary.totalWins} games (and drew {summary.totalDraws}).
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">Winning Rate</p>
          <p className="mt-1 text-3xl font-extrabold text-blue-700">{summary.winRate}%</p>
          <p className="mt-1 text-sm text-slate-600">
            Your winning rate is {summary.winRate}% (Draw rate: {summary.drawPercentage}%).
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">Streaks &amp; Time</p>
          <div className="mt-1 flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-2xl font-extrabold text-amber-600">
              <Flame className="h-5 w-5" />
              {summary.currentStreak}
            </span>
            <span className="inline-flex items-center gap-1 text-lg font-bold text-slate-700">
              <Clock className="h-4 w-4 text-slate-400" />
              {summary.averageDurationSec}s avg
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Best streak: {summary.longestStreak} • Favorite: {summary.mostFrequentDifficulty}
          </p>
        </div>
      </section>

      {/* Interactive Charts */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Win/Loss/Draw Pie Chart */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Win, Draw &amp; Loss Breakdown</h2>
          <p className="text-sm text-slate-500">Overall outcomes across all completed matches.</p>

          <div className="mt-4 h-64 w-full">
            {nonZeroPie.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Complete at least one game to see your outcome chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroPie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {nonZeroPie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Difficulty Comparison Bar Chart */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Results by Computer Difficulty</h2>
          <p className="text-sm text-slate-500">How you perform on Easy, Medium, and Hard.</p>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.difficultyComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="difficulty" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="wins" name="Wins" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="draws" name="Draws" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="losses" name="Losses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Performance Over Time Line Chart */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">Winning Rate Over Time</h2>
          <p className="text-sm text-slate-500">
            Track how your win percentage improves across recent games.
          </p>

          <div className="mt-4 h-64 w-full">
            {charts.performanceOverTime.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Play a few matches to chart your progress over time.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.performanceOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="gameLabel" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="winRate"
                    name="Win Rate (%)"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Recent Match History */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
            Recent Match History
          </h2>
          <Link to="/history" className="text-sm font-bold text-blue-600 hover:underline">
            See All Matches →
          </Link>
        </div>

        {recentMatches.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No matches recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Opponent</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3">Result</th>
                  <th className="py-2 pr-3">Moves</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentMatches.map((g) => (
                  <tr key={g.id}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{g.opponentName}</td>
                    <td className="py-2.5 pr-3 capitalize text-slate-600">{g.mode.replace(/-/g, ' ')}</td>
                    <td className="py-2.5 pr-3">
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
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{g.moves.length}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{Math.round(g.durationMs / 1000)}s</td>
                    <td className="py-2.5">
                      <Link to={`/replay/${g.id}`} className="font-bold text-blue-600 hover:underline">
                        Replay
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
