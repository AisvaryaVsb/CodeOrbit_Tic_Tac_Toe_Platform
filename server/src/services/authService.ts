import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UserProfile, UserRecord } from '../types/index.js';
import { AppError } from '../utils/errors.js';
import { repository } from './repository.js';

const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Player',
  bio: 'Exploring strategic play with XO Intelligence.',
  avatarColor: '#3b82f6',
  preferredTheme: 'classic-blue',
  soundEnabled: true,
  reducedMotion: false,
  showTechnicalAIByDefault: false,
};

export function sanitizeUser(user: UserRecord): Omit<UserRecord, 'passwordHash'> {
  const { passwordHash: _removed, ...rest } = user;
  return rest;
}

function signToken(user: UserRecord): string {
  return jwt.sign(
    {
      userId: user.id,
      username: user.username,
      isGuest: user.isGuest,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] },
  );
}

export const authService = {
  async register(input: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
  }) {
    const existingByEmail = await repository.findUserByEmailOrUsername(input.email);
    if (existingByEmail) {
      throw new AppError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
    }
    const existingByUsername = await repository.findUserByEmailOrUsername(input.username);
    if (existingByUsername) {
      throw new AppError(409, 'This username is already taken.', 'USERNAME_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const now = new Date().toISOString();
    const user: UserRecord = {
      id: crypto.randomUUID(),
      username: input.username.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash,
      isGuest: false,
      profile: {
        ...DEFAULT_PROFILE,
        displayName: input.displayName?.trim() || input.username.trim(),
      },
      createdAt: now,
      updatedAt: now,
    };

    const created = await repository.createUser(user);
    const token = signToken(created);
    return { user: sanitizeUser(created), token };
  },

  async login(input: { identifier: string; password: string }) {
    const user = await repository.findUserByEmailOrUsername(input.identifier);
    if (!user || user.isGuest) {
      throw new AppError(401, 'Invalid email/username or password.', 'INVALID_CREDENTIALS');
    }

    const matches = await bcrypt.compare(input.password, user.passwordHash);
    if (!matches) {
      throw new AppError(401, 'Invalid email/username or password.', 'INVALID_CREDENTIALS');
    }

    const token = signToken(user);
    return { user: sanitizeUser(user), token };
  },

  async createGuestSession(displayName?: string) {
    const suffix = crypto.randomBytes(3).toString('hex');
    const now = new Date().toISOString();
    const guestName = displayName?.trim() || `Guest_${suffix}`;
    const user: UserRecord = {
      id: crypto.randomUUID(),
      username: `guest_${suffix}`,
      email: `guest_${suffix}@guest.local`,
      passwordHash: await bcrypt.hash(crypto.randomUUID(), 6),
      isGuest: true,
      profile: {
        ...DEFAULT_PROFILE,
        displayName: guestName,
        bio: 'Playing in Guest Mode.',
      },
      createdAt: now,
      updatedAt: now,
    };

    const created = await repository.createUser(user);
    const token = signToken(created);
    return { user: sanitizeUser(created), token };
  },

  async getProfile(userId: string) {
    const user = await repository.findUserById(userId);
    if (!user) {
      throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }
    return sanitizeUser(user);
  },

  async updateProfile(userId: string, profileUpdates: Partial<UserProfile>) {
    const user = await repository.findUserById(userId);
    if (!user) {
      throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }
    const updated = await repository.updateUser(userId, {
      profile: { ...user.profile, ...profileUpdates },
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }
    return sanitizeUser(updated);
  },
};
