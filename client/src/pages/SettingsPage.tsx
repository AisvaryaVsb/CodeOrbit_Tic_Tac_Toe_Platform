import React from 'react';
import { Palette, Settings as SettingsIcon, Sparkles, Volume2 } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { BoardThemeId } from '../types';
import { BOARD_THEMES } from '../utils/themes';

export const SettingsPage: React.FC = () => {
  const {
    themeId,
    soundEnabled,
    reducedMotion,
    showTechnicalAIByDefault,
    updateSettings,
  } = useSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-3xl font-extrabold text-slate-900">
        <SettingsIcon className="h-7 w-7 text-blue-600" aria-hidden="true" />
        Settings &amp; Preferences
      </h1>
      <p className="mt-1 text-slate-600">
        Customize the look, sound, and comfort of XO Intelligence.
      </p>

      {/* Board Theme Customization */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Palette className="h-5 w-5 text-violet-600" aria-hidden="true" />
          Board Theme
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Choose a clean, comfortable color palette for the 3×3 game board.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
            const cfg = BOARD_THEMES[id];
            const selected = themeId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updateSettings({ themeId: id })}
                className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${
                  selected
                    ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 font-extrabold ${cfg.boardBg}`}
                >
                  <span className={cfg.xColor}>X</span>
                  <span className={`ml-0.5 ${cfg.oColor}`}>O</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">{cfg.name}</span>
                  <p className="mt-0.5 text-xs text-slate-600">{cfg.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Accessibility & Audio */}
      <section className="mt-6 space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Volume2 className="h-5 w-5 text-teal-600" aria-hidden="true" />
          Audio &amp; Accessibility
        </h2>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4">
          <div>
            <span className="block font-bold text-slate-900">Sound Effects</span>
            <span className="text-sm text-slate-600">
              Play gentle chimes for moves, hints, wins, and draws.
            </span>
          </div>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
            className="h-5 w-5 accent-blue-600"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4">
          <div>
            <span className="block font-bold text-slate-900">Reduced Motion</span>
            <span className="text-sm text-slate-600">
              Minimize animations on the board for extra visual comfort.
            </span>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
            className="h-5 w-5 accent-blue-600"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
            <div>
              <span className="block font-bold text-slate-900">
                Always Show Technical AI Details
              </span>
              <span className="text-sm text-slate-600">
                Automatically expand Minimax state counts and Alpha-Beta metrics during games.
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={showTechnicalAIByDefault}
            onChange={(e) => updateSettings({ showTechnicalAIByDefault: e.target.checked })}
            className="h-5 w-5 accent-blue-600"
          />
        </label>
      </section>
    </div>
  );
};
