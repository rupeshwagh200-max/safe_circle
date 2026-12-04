import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { initRepository } from '../repositories/index.js';
import {
  AuditEventModel,
  ChatSessionModel,
  HelplineModel,
  ListenerApplicationModel,
  PlatformConfigModel,
  PointsLedgerModel,
  SafetyCaseModel,
  SupportRequestModel,
  UserModel,
} from '../models/mongooseSchemas.js';

async function runSeed() {
  if (!env.mongodbUri) {
    logger.info(
      'MONGODB_URI is not configured in backend/.env. The server uses MemoryStore which auto-seeds on startup. Set MONGODB_URI in backend/.env to seed MongoDB.'
    );
    return;
  }

  await connectDatabase();
  await initRepository();

  const counts = {
    users: await UserModel.countDocuments(),
    helplines: await HelplineModel.countDocuments(),
    configs: await PlatformConfigModel.countDocuments(),
    supportRequests: await SupportRequestModel.countDocuments(),
    chatSessions: await ChatSessionModel.countDocuments(),
    listenerApplications: await ListenerApplicationModel.countDocuments(),
    safetyCases: await SafetyCaseModel.countDocuments(),
    pointsLedger: await PointsLedgerModel.countDocuments(),
    auditEvents: await AuditEventModel.countDocuments(),
  };

  logger.info('MongoDB seed check complete (empty collections seeded).', counts);
  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  logger.error('Seed failed', {
    error: err instanceof Error ? err.message : String(err),
  });
  await disconnectDatabase();
  process.exit(1);
});
