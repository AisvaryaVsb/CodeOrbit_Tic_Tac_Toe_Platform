import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, History, Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { GameRecord } from '../types';

export const GameHistoryPage: React.FC = () => {
  const { ensureSession } = useAuth();
  const [games, setGames] = useState<GameRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'win' | 'draw' | 'loss'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await ensureSession();
        const res = await api.games.list();
        setGames(res.games.filter((g) => g.status === 'completed'));
      } finally {
        setLoading(false);
      }
    })();
  }, [ensureSession]);

  const filtered = games.filter((g) => (filter === 'all' ? true : g.resultForUser === filter));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-extrabold text-slate-900">
            <History className="h-7 w-7 text-blue-600" aria-hidden="true" />
            Game History
          </h1>
          <p className="mt-1 text-slate-600">
            Review past matches, inspect your moves, and replay any game step by step.
          </p>
        </div>

        <Link
          to="/play"
          className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          <Play className="h-4 w-4 fill-current" />
          New Match
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(['all', 'win', 'draw', 'loss'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-xl px-4 py-2 text-sm font-bold capitalize transition ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {f === 'all' ? `All (${games.length})` : f}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="mt-8 text-slate-500">Loading match history...</p>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-lg font-bold text-slate-800">No matches found for this filter.</p>
          <p className="mt-1 text-sm text-slate-500">
            Play a game to record it in your personal history!
          </p>
          <Link
            to="/play"
            className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            Start Playing
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((g) => (
            <div
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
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
                  <h2 className="font-bold text-slate-900">
                    {g.playerName} ({g.humanSymbol}) vs {g.opponentName}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(g.createdAt).toLocaleString()} • {g.moves.length} moves •{' '}
                  {Math.round(g.durationMs / 1000)}s
                </p>
              </div>

              <Link
                to={`/replay/${g.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Replay &amp; Analyze
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
