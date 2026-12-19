import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { AILabPage } from './pages/AILabPage';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage';
import { ChallengeModePage } from './pages/ChallengeModePage';
import { DashboardPage } from './pages/DashboardPage';
import { GameBoardPage } from './pages/GameBoardPage';
import { GameHistoryPage } from './pages/GameHistoryPage';
import { GameReplayPage } from './pages/GameReplayPage';
import { GameSelectionPage } from './pages/GameSelectionPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';

export const AppRoutes: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
    >
      Skip to main content
    </a>
    <Navbar />
    <main id="main-content" className="flex-1">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/play" element={<GameSelectionPage />} />
        <Route path="/game" element={<GameBoardPage />} />
        <Route path="/ai-lab" element={<AILabPage />} />
        <Route path="/challenges" element={<ChallengeModePage />} />
        <Route path="/analytics" element={<AnalyticsDashboardPage />} />
        <Route path="/history" element={<GameHistoryPage />} />
        <Route path="/replay/:id" element={<GameReplayPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
    <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
      XO Intelligence — Advanced AI Strategic Gaming Platform • Built with Minimax &amp; Alpha-Beta Pruning
    </footer>
  </div>
);

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <SettingsProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </SettingsProvider>
    </AuthProvider>
  );
};

export default App;
