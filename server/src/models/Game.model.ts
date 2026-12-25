import mongoose, { Schema } from 'mongoose';
import { GameRecord } from '../types/index.js';

const MoveRecordSchema = new Schema(
  {
    moveNumber: { type: Number, required: true },
    player: { type: String, enum: ['X', 'O'], required: true },
    index: { type: Number, required: true, min: 0, max: 8 },
    row: { type: Number, required: true, min: 1, max: 3 },
    col: { type: Number, required: true, min: 1, max: 3 },
    boardAfter: { type: [Schema.Types.Mixed], required: true },
    timestamp: { type: String, required: true },
    timeSpentMs: { type: Number, default: 0 },
    isAI: { type: Boolean, required: true },
    intent: { type: String },
    simpleExplanation: { type: String },
    technicalExplanation: { type: String },
    evaluatedStates: { type: Number },
    prunedBranches: { type: Number },
    executionTimeMs: { type: Number },
    optimalScore: { type: Number },
    moveScore: { type: Number },
    isMistake: { type: Boolean },
  },
  { _id: false },
);

const GameSchema = new Schema<GameRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    playerName: { type: String, required: true },
    opponentName: { type: String, required: true },
    mode: {
      type: String,
      enum: ['human-vs-ai', 'human-vs-human', 'ai-vs-ai', 'challenge'],
      required: true,
      index: true,
    },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
    humanSymbol: { type: String, enum: ['X', 'O'], required: true },
    aiSymbol: { type: String, enum: ['X', 'O'], required: true },
    currentTurn: { type: String, enum: ['X', 'O'], required: true },
    board: { type: [Schema.Types.Mixed], required: true },
    moves: { type: [MoveRecordSchema], default: [] },
    status: { type: String, enum: ['active', 'completed'], required: true, index: true },
    winner: { type: String, enum: ['X', 'O', 'draw', null], default: null },
    resultForUser: {
      type: String,
      enum: ['win', 'loss', 'draw', 'in_progress'],
      required: true,
    },
    winningLine: { type: [Number], default: null },
    durationMs: { type: Number, default: 0 },
    createdAt: { type: String, required: true, index: true },
    completedAt: { type: String, default: null },
  },
  { versionKey: false },
);

GameSchema.index({ userId: 1, createdAt: -1 });

export const GameModel =
  mongoose.models.Game || mongoose.model<GameRecord>('Game', GameSchema);
