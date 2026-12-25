import mongoose, { Schema } from 'mongoose';
import { UserRecord } from '../types/index.js';

const UserProfileSchema = new Schema(
  {
    displayName: { type: String, required: true, trim: true, maxlength: 50 },
    bio: { type: String, default: '', maxlength: 240 },
    avatarColor: { type: String, default: '#3b82f6' },
    preferredTheme: {
      type: String,
      enum: ['classic-blue', 'soft-violet', 'fresh-teal', 'high-contrast'],
      default: 'classic-blue',
    },
    soundEnabled: { type: Boolean, default: true },
    reducedMotion: { type: Boolean, default: false },
    showTechnicalAIByDefault: { type: Boolean, default: false },
  },
  { _id: false },
);

const UserSchema = new Schema<UserRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    isGuest: { type: Boolean, default: false },
    profile: { type: UserProfileSchema, required: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

export const UserModel =
  mongoose.models.User || mongoose.model<UserRecord>('User', UserSchema);
