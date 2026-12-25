import mongoose from 'mongoose';
import { env } from './env.js';

export type DatabaseMode = 'mongodb' | 'local-store' | 'memory';

let activeMode: DatabaseMode = env.NODE_ENV === 'test' ? 'memory' : 'local-store';

export function getDatabaseMode(): DatabaseMode {
  if (mongoose.connection.readyState === 1) {
    return 'mongodb';
  }
  return activeMode;
}

export async function connectDatabase(): Promise<DatabaseMode> {
  if (env.NODE_ENV === 'test' || !env.MONGODB_URI || env.MONGODB_URI === 'memory') {
    activeMode = env.NODE_ENV === 'test' ? 'memory' : 'local-store';
    return activeMode;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000,
    });
    activeMode = 'mongodb';
    console.log('[DB] Connected to MongoDB via Mongoose.');
    return activeMode;
  } catch {
    activeMode = 'local-store';
    console.warn('[DB] MongoDB unavailable; running with local persistent JSON store.');
    return activeMode;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
