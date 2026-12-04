import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let connected = false;

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongodbUri || env.isTest) {
    logger.info('No MONGODB_URI configured; running with in-memory repository store.');
    return false;
  }
  if (!env.mongodbUri.startsWith('mongodb://') && !env.mongodbUri.startsWith('mongodb+srv://')) {
    throw new Error(
      'Invalid MONGODB_URI format: connection string must start with "mongodb://" or "mongodb+srv://" (check backend/.env).'
    );
  }
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });
  connected = true;
  logger.info('Connected to MongoDB.');
  return true;
}

export async function disconnectDatabase(): Promise<void> {
  if (connected) {
    await mongoose.disconnect();
    connected = false;
  }
}

export function isDatabaseConnected(): boolean {
  return connected && mongoose.connection.readyState === 1;
}
