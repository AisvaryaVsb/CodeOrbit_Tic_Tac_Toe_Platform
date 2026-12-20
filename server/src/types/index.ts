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

export type MoveIntent =
  | 'winning'
  | 'blocking'
  | 'fork'
  | 'block-fork'
  | 'center'
  | 'strategic'
  | 'defending'
  | 'opening'
  | 'random';

export interface WinCheckResult {
  winner: Player | null;
  line: [number, number, number] | null;
  isDraw: boolean;
  isTerminal: boolean;
}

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
  intent: MoveIntent;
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
  intent?: MoveIntent;
  simpleExplanation?: string;
  technicalExplanation?: string;
  evaluatedStates?: number;
  prunedBranches?: number;
  executionTimeMs?: number;
  optimalScore?: number;
  moveScore?: number;
  isMistake?: boolean;
}

export type GameResult = 'win' | 'loss' | 'draw' | 'in_progress';

export interface UserProfile {
  displayName: string;
  bio: string;
  avatarColor: string;
  preferredTheme: 'classic-blue' | 'soft-violet' | 'fresh-teal' | 'high-contrast';
  soundEnabled: boolean;
  reducedMotion: boolean;
  showTechnicalAIByDefault: boolean;
}

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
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
  resultForUser: GameResult;
  winningLine: [number, number, number] | null;
  durationMs: number;
  createdAt: string;
  completedAt: string | null;
}

export interface AchievementDefinition {
  type: string;
  title: string;
  description: string;
  icon: string;
  category: 'victory' | 'streak' | 'ai' | 'mastery';
}

export interface AchievementRecord {
  id: string;
  userId: string;
  type: string;
  unlockedAt: string;
}

export interface ChallengePuzzle {
  id: string;
  title: string;
  difficulty: Difficulty;
  description: string;
  hint: string;
  board: Board;
  playerToMove: Player;
  objective: 'win-now' | 'block-win' | 'create-fork' | 'force-draw';
  optimalMoves: number[];
  explanation: string;
}

export interface ChallengeAttemptRecord {
  id: string;
  userId: string;
  challengeId: string;
  selectedMove: number;
  solved: boolean;
  attemptedAt: string;
}
