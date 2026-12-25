import fs from 'node:fs';
import path from 'node:path';
import { getDatabaseMode } from '../config/database.js';
import { UserModel } from '../models/User.model.js';
import { GameModel } from '../models/Game.model.js';
import { AchievementModel, ChallengeAttemptModel } from '../models/Achievement.model.js';
import {
  AchievementRecord,
  ChallengeAttemptRecord,
  GameRecord,
  UserRecord,
} from '../types/index.js';

interface LocalStoreData {
  users: UserRecord[];
  games: GameRecord[];
  achievements: AchievementRecord[];
  challengeAttempts: ChallengeAttemptRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'xo-intelligence-db.json');

let memoryStore: LocalStoreData = {
  users: [],
  games: [],
  achievements: [],
  challengeAttempts: [],
};

let loadedFromDisk = false;

function ensureLoaded(): void {
  if (getDatabaseMode() === 'memory' || loadedFromDisk) {
    return;
  }
  loadedFromDisk = true;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
      memoryStore = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        games: Array.isArray(parsed.games) ? parsed.games : [],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
        challengeAttempts: Array.isArray(parsed.challengeAttempts)
          ? parsed.challengeAttempts
          : [],
      };
    }
  } catch {
    // Keep empty memoryStore if file is unreadable
  }
}

function persistToDisk(): void {
  if (getDatabaseMode() !== 'local-store') {
    return;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(memoryStore, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function resetMemoryStore(): void {
  memoryStore = {
    users: [],
    games: [],
    achievements: [],
    challengeAttempts: [],
  };
  loadedFromDisk = true;
}

export const repository = {
  async createUser(user: UserRecord): Promise<UserRecord> {
    if (getDatabaseMode() === 'mongodb') {
      const created = await UserModel.create(user);
      return created.toObject();
    }
    ensureLoaded();
    memoryStore.users.push(clone(user));
    persistToDisk();
    return clone(user);
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (getDatabaseMode() === 'mongodb') {
      return (await UserModel.findOne({ id }).lean<UserRecord>()) ?? null;
    }
    ensureLoaded();
    const found = memoryStore.users.find((u) => u.id === id);
    return found ? clone(found) : null;
  },

  async findUserByEmailOrUsername(identifier: string): Promise<UserRecord | null> {
    const normalized = identifier.trim().toLowerCase();
    if (getDatabaseMode() === 'mongodb') {
      return (
        (await UserModel.findOne({
          $or: [
            { email: normalized },
            { username: new RegExp(`^${normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
          ],
        }).lean<UserRecord>()) ?? null
      );
    }
    ensureLoaded();
    const found = memoryStore.users.find(
      (u) => u.email.toLowerCase() === normalized || u.username.toLowerCase() === normalized,
    );
    return found ? clone(found) : null;
  },

  async listUsers(): Promise<UserRecord[]> {
    if (getDatabaseMode() === 'mongodb') {
      return await UserModel.find({}).lean<UserRecord[]>();
    }
    ensureLoaded();
    return clone(memoryStore.users);
  },

  async updateUser(id: string, updates: Partial<UserRecord>): Promise<UserRecord | null> {
    if (getDatabaseMode() === 'mongodb') {
      return (
        (await UserModel.findOneAndUpdate({ id }, updates, { new: true }).lean<UserRecord>()) ??
        null
      );
    }
    ensureLoaded();
    const idx = memoryStore.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    memoryStore.users[idx] = { ...memoryStore.users[idx], ...clone(updates) };
    persistToDisk();
    return clone(memoryStore.users[idx]);
  },

  async createGame(game: GameRecord): Promise<GameRecord> {
    if (getDatabaseMode() === 'mongodb') {
      const created = await GameModel.create(game);
      return created.toObject();
    }
    ensureLoaded();
    memoryStore.games.push(clone(game));
    persistToDisk();
    return clone(game);
  },

  async findGameById(id: string): Promise<GameRecord | null> {
    if (getDatabaseMode() === 'mongodb') {
      return (await GameModel.findOne({ id }).lean<GameRecord>()) ?? null;
    }
    ensureLoaded();
    const found = memoryStore.games.find((g) => g.id === id);
    return found ? clone(found) : null;
  },

  async updateGame(id: string, game: GameRecord): Promise<GameRecord | null> {
    if (getDatabaseMode() === 'mongodb') {
      return (
        (await GameModel.findOneAndUpdate({ id }, game, { new: true }).lean<GameRecord>()) ?? null
      );
    }
    ensureLoaded();
    const idx = memoryStore.games.findIndex((g) => g.id === id);
    if (idx === -1) return null;
    memoryStore.games[idx] = clone(game);
    persistToDisk();
    return clone(game);
  },

  async listGamesByUser(userId: string): Promise<GameRecord[]> {
    if (getDatabaseMode() === 'mongodb') {
      return await GameModel.find({ userId }).sort({ createdAt: -1 }).lean<GameRecord[]>();
    }
    ensureLoaded();
    return clone(
      memoryStore.games
        .filter((g) => g.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },

  async listAllCompletedGames(): Promise<GameRecord[]> {
    if (getDatabaseMode() === 'mongodb') {
      return await GameModel.find({ status: 'completed' }).lean<GameRecord[]>();
    }
    ensureLoaded();
    return clone(memoryStore.games.filter((g) => g.status === 'completed'));
  },

  async listAchievementsByUser(userId: string): Promise<AchievementRecord[]> {
    if (getDatabaseMode() === 'mongodb') {
      return await AchievementModel.find({ userId }).lean<AchievementRecord[]>();
    }
    ensureLoaded();
    return clone(memoryStore.achievements.filter((a) => a.userId === userId));
  },

  async unlockAchievement(record: AchievementRecord): Promise<AchievementRecord | null> {
    if (getDatabaseMode() === 'mongodb') {
      const exists = await AchievementModel.findOne({
        userId: record.userId,
        type: record.type,
      }).lean();
      if (exists) return null;
      const created = await AchievementModel.create(record);
      return created.toObject();
    }
    ensureLoaded();
    const exists = memoryStore.achievements.some(
      (a) => a.userId === record.userId && a.type === record.type,
    );
    if (exists) return null;
    memoryStore.achievements.push(clone(record));
    persistToDisk();
    return clone(record);
  },

  async createChallengeAttempt(
    attempt: ChallengeAttemptRecord,
  ): Promise<ChallengeAttemptRecord> {
    if (getDatabaseMode() === 'mongodb') {
      const created = await ChallengeAttemptModel.create(attempt);
      return created.toObject();
    }
    ensureLoaded();
    memoryStore.challengeAttempts.push(clone(attempt));
    persistToDisk();
    return clone(attempt);
  },

  async listChallengeAttemptsByUser(userId: string): Promise<ChallengeAttemptRecord[]> {
    if (getDatabaseMode() === 'mongodb') {
      return await ChallengeAttemptModel.find({ userId }).lean<ChallengeAttemptRecord[]>();
    }
    ensureLoaded();
    return clone(memoryStore.challengeAttempts.filter((c) => c.userId === userId));
  },
};
