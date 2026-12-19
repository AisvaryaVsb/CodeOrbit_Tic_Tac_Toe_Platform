import React, { useEffect, useState } from 'react';
import { Award, Flame, Gamepad2, Medal, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Achievement, LeaderboardEntry } from '../types';

export const LeaderboardPage: React.FC = () => {
  const { user, ensureSession } = useAuth();
  const [tab, setTab] = useState<'byWinRate' | 'byMostGames' | 'byStreak'>('byWinRate');
  const [boardData, setBoardData] = useState<{
    byWinRate: LeaderboardEntry[];
    byMostGames: LeaderboardEntry[];
    byStreak: LeaderboardEntry[];
  }>({ byWinRate: [], byMostGames: [], byStreak: [] });
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await ensureSession();
        const [lb, ach] = await Promise.all([api.leaderboard.get(), api.achievements.list()]);
        setBoardData(lb);
        setAchievements(ach.achievements);
      } finally {
        setLoading(false);
      }
    })();
  }, [ensureSession]);

  const rows = boardData[tab];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-3xl font-extrabold text-slate-900">
        <Trophy className="h-7 w-7 text-amber-500" aria-hidden="true" />
        Leaderboard &amp; Achievements
      </h1>
      <p className="mt-1 text-slate-600">
        See top players ranked by real matches and unlock achievement badges as you play.
      </p>

      {/* Ranking Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('byWinRate')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'byWinRate'
              ? 'bg-blue-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Medal className="h-4 w-4" />
          Highest Win Rate
        </button>
        <button
          type="button"
          onClick={() => setTab('byMostGames')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'byMostGames'
              ? 'bg-blue-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Gamepad2 className="h-4 w-4" />
          Most Games Played
        </button>
        <button
          type="button"
          onClick={() => setTab('byStreak')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'byStreak'
              ? 'bg-blue-600 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Flame className="h-4 w-4" />
          Longest Win Streak
        </button>
      </div>

      {/* Leaderboard Table */}
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <p className="text-slate-500">Loading leaderboard...</p>
        ) : rows.length === 0 ? (
          <p className="text-slate-500">
            No completed games recorded yet. Play a match to appear on the leaderboard!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 pr-3">Player</th>
                  <th className="py-2 pr-3">Games</th>
                  <th className="py-2 pr-3">Wins</th>
                  <th className="py-2 pr-3">Win Rate</th>
                  <th className="py-2 pr-3">Best Streak</th>
                  <th className="py-2">Badges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((entry, idx) => (
                  <tr
                    key={entry.userId}
                    className={entry.userId === user?.id ? 'bg-blue-50/50' : ''}
                  >
                    <td className="py-3 pr-3 font-extrabold text-slate-900">#{idx + 1}</td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: entry.avatarColor }}
                        >
                          {entry.displayName.charAt(0).toUpperCase()}
                        </span>
                        <span className="font-bold text-slate-900">{entry.displayName}</span>
                        {entry.userId === user?.id && (
                          <span className="rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-slate-700">{entry.totalGames}</td>
                    <td className="py-3 pr-3 font-semibold text-teal-700">{entry.wins}</td>
                    <td className="py-3 pr-3 font-bold text-blue-700">{entry.winRate}%</td>
                    <td className="py-3 pr-3 text-slate-700">{entry.longestStreak}</td>
                    <td className="py-3 text-slate-700">{entry.achievementsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Achievement Badges */}
      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <Award className="h-6 w-6 text-violet-600" aria-hidden="true" />
          Your Achievement Badges
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((ach) => (
            <div
              key={ach.type}
              className={`rounded-2xl border p-5 transition ${
                ach.unlocked
                  ? 'border-teal-300 bg-teal-50/60 shadow-sm'
                  : 'border-slate-200 bg-white opacity-70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{ach.title}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    ach.unlocked
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {ach.unlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-600">{ach.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
