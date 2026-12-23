import {
  Achievement,
  AIDecision,
  AnalyticsData,
  Board,
  ChallengePuzzle,
  Difficulty,
  GameMode,
  GameRecord,
  LeaderboardEntry,
  MoveRecord,
  Player,
  User,
  UserProfile,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const TOKEN_STORAGE_KEY = 'xo_intelligence_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: { message?: string };
  };

  if (!response.ok || !payload.success) {
    throw new Error(payload.error?.message || `Request failed (${response.status})`);
  }

  return payload.data as T;
}

export const api = {
  auth: {
    register(body: { username: string; email: string; password: string; displayName?: string }) {
      return request<{ user: User; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    login(body: { identifier: string; password: string }) {
      return request<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    guest(displayName?: string) {
      return request<{ user: User; token: string }>('/auth/guest', {
        method: 'POST',
        body: JSON.stringify({ displayName }),
      });
    },
    me() {
      return request<{ user: User }>('/auth/me');
    },
    updateProfile(updates: Partial<UserProfile>) {
      return request<{ user: User }>('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    },
  },
  games: {
    create(body: {
      mode: GameMode;
      difficulty?: Difficulty;
      humanSymbol?: Player;
      opponentName?: string;
    }) {
      return request<{ game: GameRecord; aiOpeningDecision?: AIDecision }>('/games', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    list() {
      return request<{ games: GameRecord[] }>('/games');
    },
    get(id: string) {
      return request<{ game: GameRecord }>(`/games/${id}`);
    },
    move(id: string, body: { index: number; timeSpentMs?: number; durationMs?: number }) {
      return request<{
        game: GameRecord;
        aiDecision?: AIDecision;
        unlockedAchievements: Array<{ type: string; title: string; description: string; icon: string }>;
      }>(`/games/${id}/move`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    undo(id: string) {
      return request<{ game: GameRecord }>(`/games/${id}/undo`, {
        method: 'POST',
      });
    },
    saveCompleted(body: {
      mode: GameMode;
      difficulty?: Difficulty;
      humanSymbol: Player;
      aiSymbol: Player;
      opponentName: string;
      board: Board;
      moves: MoveRecord[];
      durationMs: number;
    }) {
      return request<{
        game: GameRecord;
        unlockedAchievements: Array<{ type: string; title: string; description: string; icon: string }>;
      }>('/games/complete', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
  },
  ai: {
    computeMove(body: {
      board: Board;
      aiPlayer: Player;
      difficulty: Difficulty;
      algorithm?: string;
      includeComparison?: boolean;
      includeTree?: boolean;
    }) {
      return request<{ decision: AIDecision }>('/ai/move', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    analyze(body: { board: Board; playerToMove: Player; includeTree?: boolean }) {
      return request<{ analysis: AIDecision }>('/ai/analyze', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    hint(body: { board: Board; playerToMove: Player }) {
      return request<{
        hintMove: number;
        intent: string;
        simpleExplanation: string;
        technicalExplanation: string;
        score: number;
      }>('/ai/hint', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
  },
  analytics: {
    get() {
      return request<AnalyticsData>('/analytics');
    },
  },
  leaderboard: {
    get() {
      return request<{
        byWinRate: LeaderboardEntry[];
        byMostGames: LeaderboardEntry[];
        byStreak: LeaderboardEntry[];
      }>('/leaderboard');
    },
  },
  achievements: {
    list() {
      return request<{ achievements: Achievement[] }>('/achievements');
    },
  },
  challenges: {
    list() {
      return request<{ challenges: ChallengePuzzle[] }>('/challenges');
    },
    attempt(id: string, selectedMove: number) {
      return request<{
        challengeId: string;
        selectedMove: number;
        solved: boolean;
        feedback: string;
        optimalMoves: number[];
        selectedScore: number;
        bestScore: number;
        boardAfter: Board;
        aiAnalysis?: {
          evaluatedStates: number;
          executionTimeMs: number;
          candidateMoves: Array<{
            index: number;
            row: number;
            col: number;
            score: number;
            outcome: 'win' | 'draw' | 'loss';
            isOptimal: boolean;
          }>;
        };
      }>(`/challenges/${id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ selectedMove }),
      });
    },
  },
};
