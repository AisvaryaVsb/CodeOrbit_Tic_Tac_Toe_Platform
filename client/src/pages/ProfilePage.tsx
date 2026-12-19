import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Save, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Achievement, AnalyticsData } from '../types';

const AVATAR_COLORS = ['#3b82f6', '#0d9488', '#7c3aed', '#e11d48', '#d97706', '#0284c7'];

export const ProfilePage: React.FC = () => {
  const { user, ensureSession, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarColor, setAvatarColor] = useState('#3b82f6');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const current = await ensureSession();
      setDisplayName(current.profile.displayName);
      setBio(current.profile.bio);
      setAvatarColor(current.profile.avatarColor);
      const [aData, achData] = await Promise.all([api.analytics.get(), api.achievements.list()]);
      setAnalytics(aData);
      setAchievements(achData.achievements);
    })();
  }, [ensureSession]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await updateProfile({ displayName, bio, avatarColor });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-3xl font-extrabold text-slate-900">
        <UserIcon className="h-7 w-7 text-blue-600" aria-hidden="true" />
        Your Profile
      </h1>

      <div className="mt-6 grid gap-6 md:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-7"
        >
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-extrabold text-white shadow-sm"
              style={{ backgroundColor: avatarColor }}
            >
              {(displayName || 'P').charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900">{displayName || 'Player'}</p>
              <p className="text-sm text-slate-500">
                @{user?.username} {user?.isGuest ? '• Guest Session' : `• ${user?.email}`}
              </p>
            </div>
          </div>

          {user?.isGuest && (
            <div className="rounded-2xl bg-blue-50 p-3.5 text-sm text-blue-900">
              You are currently in Guest Mode.{' '}
              <Link to="/register" className="font-bold underline">
                Create a permanent account
              </Link>{' '}
              to keep your stats across devices.
            </div>
          )}

          <div>
            <label htmlFor="profile-name" className="block text-sm font-semibold text-slate-700">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-sm font-semibold text-slate-700">
              Short Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-slate-700">Avatar Color</span>
            <div className="mt-2 flex gap-2.5">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Select color ${c}`}
                  onClick={() => setAvatarColor(c)}
                  className={`h-8 w-8 rounded-full transition ${
                    avatarColor === c ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {savedNotice && (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-teal-700">
              <CheckCircle2 className="h-4 w-4" />
              Profile updated successfully!
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div className="space-y-4 md:col-span-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Personal Stats</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Games Played</dt>
                <dd className="font-bold text-slate-900">{analytics?.summary.totalGames ?? 0}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Wins</dt>
                <dd className="font-bold text-teal-700">{analytics?.summary.totalWins ?? 0}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Win Rate</dt>
                <dd className="font-bold text-blue-700">{analytics?.summary.winRate ?? 0}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Longest Win Streak</dt>
                <dd className="font-bold text-slate-900">{analytics?.summary.longestStreak ?? 0}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Award className="h-5 w-5 text-amber-500" />
              Unlocked Badges
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {achievements
                .filter((a) => a.unlocked)
                .map((a) => (
                  <li key={a.type} className="rounded-xl bg-teal-50 px-3 py-2 font-semibold text-teal-900">
                    {a.title}
                  </li>
                ))}
              {achievements.filter((a) => a.unlocked).length === 0 && (
                <li className="text-slate-500">Win your first match to unlock a badge!</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
