import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { initPubSub } from './config/redis.js';
import { attachWebSocketHub } from './integrations/websocketHub.js';
import { startBackgroundWorker, stopBackgroundWorker } from './jobs/backgroundWorker.js';
import { initRepository } from './repositories/index.js';

async function bootstrap() {
  await initRepository();
  startBackgroundWorker();

  const app = createApp();
  const server = http.createServer(app);
  attachWebSocketHub(server);

  await new Promise<void>((resolve) => {
    server.listen(env.port, '0.0.0.0', () => {
      logger.info(`SafeCircle backend listening on 0.0.0.0:${env.port}`, { env: env.nodeEnv });
      resolve();
    });
  });

  const [dbConnected] = await Promise.all([
    connectDatabase().catch((err) => {
      logger.error('MongoDB connection failed; continuing with in-memory store', {
        error: err instanceof Error ? err.message : String(err),
      });
      return false;
    }),
    initPubSub().catch((err) => {
      logger.error('Redis connection failed; continuing with in-memory pub/sub', {
        error: err instanceof Error ? err.message : String(err),
      });
      return null;
    }),
  ]);

  if (dbConnected) {
    await initRepository();
  }

  const shutdown = async () => {
    logger.info('Shutting down SafeCircle backend...');
    stopBackgroundWorker();
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  logger.error('Failed to start SafeCircle backend', {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
