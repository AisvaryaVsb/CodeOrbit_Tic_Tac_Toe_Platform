import mongoose, { Schema } from 'mongoose';
import { AchievementRecord, ChallengeAttemptRecord } from '../types/index.js';

const AchievementSchema = new Schema<AchievementRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    unlockedAt: { type: String, required: true },
  },
  { versionKey: false },
);

AchievementSchema.index({ userId: 1, type: 1 }, { unique: true });

const ChallengeAttemptSchema = new Schema<ChallengeAttemptRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    challengeId: { type: String, required: true, index: true },
    selectedMove: { type: Number, required: true, min: 0, max: 8 },
    solved: { type: Boolean, required: true },
    attemptedAt: { type: String, required: true },
  },
  { versionKey: false },
);

export const AchievementModel =
  mongoose.models.Achievement ||
  mongoose.model<AchievementRecord>('Achievement', AchievementSchema);

export const ChallengeAttemptModel =
  mongoose.models.ChallengeAttempt ||
  mongoose.model<ChallengeAttemptRecord>('ChallengeAttempt', ChallengeAttemptSchema);
