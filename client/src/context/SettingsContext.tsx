import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { BoardThemeId } from '../types';
import { BOARD_THEMES, BoardThemeConfig } from '../utils/themes';
import { useAuth } from './AuthContext';

interface SettingsState {
  themeId: BoardThemeId;
  soundEnabled: boolean;
  reducedMotion: boolean;
  showTechnicalAIByDefault: boolean;
}

interface SettingsContextValue extends SettingsState {
  theme: BoardThemeConfig;
  updateSettings: (updates: Partial<SettingsState>) => Promise<void>;
}

const STORAGE_KEY = 'xo_intelligence_settings';

const DEFAULT_SETTINGS: SettingsState = {
  themeId: 'classic-blue',
  soundEnabled: true,
  reducedMotion: false,
  showTechnicalAIByDefault: false,
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, updateProfile } = useAuth();
  const [settings, setSettings] = useState<SettingsState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage error
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return { ...DEFAULT_SETTINGS, reducedMotion: Boolean(prefersReduced) };
  });

  useEffect(() => {
    if (user?.profile) {
      setSettings((prev) => ({
        themeId: user.profile.preferredTheme ?? prev.themeId,
        soundEnabled: user.profile.soundEnabled ?? prev.soundEnabled,
        reducedMotion: user.profile.reducedMotion ?? prev.reducedMotion,
        showTechnicalAIByDefault:
          user.profile.showTechnicalAIByDefault ?? prev.showTechnicalAIByDefault,
      }));
    }
  }, [user]);

  const updateSettings = useCallback(
    async (updates: Partial<SettingsState>) => {
      setSettings((prev) => {
        const next = { ...prev, ...updates };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });

      if (user) {
        try {
          await updateProfile({
            preferredTheme: updates.themeId,
            soundEnabled: updates.soundEnabled,
            reducedMotion: updates.reducedMotion,
            showTechnicalAIByDefault: updates.showTechnicalAIByDefault,
          });
        } catch {
          // Keep local settings even if profile sync fails
        }
      }
    },
    [user, updateProfile],
  );

  return (
    <SettingsContext.Provider
      value={{
        ...settings,
        theme: BOARD_THEMES[settings.themeId] ?? BOARD_THEMES['classic-blue'],
        updateSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
