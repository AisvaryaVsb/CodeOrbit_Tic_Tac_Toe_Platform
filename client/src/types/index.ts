export type Player = 'X' | 'O';
export type CellValue = Player | null;
export type Board = [
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
];

export type GameMode = 'human-vs-ai' | 'human-vs-human' | 'ai-vs-ai' | 'challenge';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type AlgorithmType = 'random-heuristic' | 'heuristic' | 'minimax' | 'alpha-beta';
export type BoardThemeId = 'classic-blue' | 'soft-violet' | 'fresh-teal' | 'high-contrast';

export interface CandidateMove {
  index: number;
  row: number;
  col: number;
  score: number;
  outcome: 'win' | 'draw' | 'loss';
  isOptimal: boolean;
  pruned?: boolean;
}

export interface DecisionTreeNode {
  id: string;
  move: number | null;
  player: Player | null;
  depth: number;
  score: number;
  alpha: number | null;
  beta: number | null;
  pruned: boolean;
  isOptimal: boolean;
  board: Board;
  label: string;
  children: DecisionTreeNode[];
}

export interface AlgorithmComparison {
  minimaxStates: number;
  alphaBetaStates: number;
  minimaxTimeMs: number;
  alphaBetaTimeMs: number;
  prunedBranches: number;
  statesSavedPercent: number;
}

export interface AIDecision {
  move: number;
  player: Player;
  difficulty: Difficulty;
  algorithm: AlgorithmType;
  intent: string;
  score: number;
  simpleExplanation: string;
  technicalExplanation: string;
  evaluatedStates: number;
  prunedBranches: number;
  executionTimeMs: number;
  comparison: AlgorithmComparison;
  candidateMoves: CandidateMove[];
  decisionTree?: DecisionTreeNode;
}

export interface MoveRecord {
  moveNumber: number;
  player: Player;
  index: number;
  row: number;
  col: number;
  boardAfter: Board;
  timestamp: string;
  timeSpentMs: number;
  isAI: boolean;
  intent?: string;
  simpleExplanation?: string;
  technicalExplanation?: string;
  evaluatedStates?: number;
  prunedBranches?: number;
  executionTimeMs?: number;
  optimalScore?: number;
  moveScore?: number;
  isMistake?: boolean;
}

export interface UserProfile {
  displayName: string;
  bio: string;
  avatarColor: string;
  preferredTheme: BoardThemeId;
  soundEnabled: boolean;
  reducedMotion: boolean;
  showTechnicalAIByDefault: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  isGuest: boolean;
  profile: UserProfile;
  createdAt: string;
  updatedAt: string;
}

export interface GameRecord {
  id: string;
  userId: string;
  playerName: string;
  opponentName: string;
  mode: GameMode;
  difficulty?: Difficulty;
  humanSymbol: Player;
  aiSymbol: Player;
  currentTurn: Player;
  board: Board;
  moves: MoveRecord[];
  status: 'active' | 'completed';
  winner: Player | 'draw' | null;
  resultForUser: 'win' | 'loss' | 'draw' | 'in_progress';
  winningLine: [number, number, number] | null;
  durationMs: number;
  createdAt: string;
  completedAt: string | null;
}

export interface Achievement {
  type: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface ChallengePuzzle {
  id: string;
  title: string;
  difficulty: Difficulty;
  description: string;
  hint: string;
  board: Board;
  playerToMove: Player;
  objective: string;
  optimalMoves: number[];
  explanation: string;
  solved?: boolean;
}

export interface AnalyticsData {
  summary: {
    totalGames: number;
    totalWins: number;
    totalLosses: number;
    totalDraws: number;
    winRate: number;
    drawPercentage: number;
    currentStreak: number;
    longestStreak: number;
    averageDurationSec: number;
    mostFrequentDifficulty: string;
  };
  charts: {
    outcomeDistribution: Array<{ name: string; value: number; color: string }>;
    performanceOverTime: Array<{
      gameLabel: string;
      date: string;
      result: string;
      winRate: number;
      durationSec: number;
    }>;
    difficultyComparison: Array<{
      difficulty: string;
      games: number;
      wins: number;
      draws: number;
      losses: number;
      winRate: number;
    }>;
  };
  recentMatches: GameRecord[];
  recommendations: Array<{
    id: string;
    title: string;
    message: string;
    actionLabel: string;
    actionRoute: string;
  }>;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  avatarColor: string;
  isGuest: boolean;
  totalGames: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  longestStreak: number;
  achievementsCount: number;
}
