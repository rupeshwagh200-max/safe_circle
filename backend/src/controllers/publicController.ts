import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRepository } from '../repositories/index.js';
import { isDatabaseConnected } from '../config/database.js';
import { getPubSub } from '../config/redis.js';

export const healthController = asyncHandler(async (_req: Request, res: Response) => {
  const cfg = await getRepository().getConfig();
  res.status(200).json({
    success: true,
    data: {
      status: cfg.incidentSimulationActive ? 'degraded' : 'ok',
      storage: isDatabaseConnected() ? 'mongodb' : 'memory',
      redis: getPubSub().isRedisBacked() ? 'connected' : 'memory-pubsub',
      uptimeSeconds: Math.floor(process.uptime()),
      pilotHours: cfg.pilotHours,
      incidentSimulationActive: cfg.incidentSimulationActive,
    },
  });
});

export const publicHelplinesController = asyncHandler(async (_req: Request, res: Response) => {
  const all = await getRepository().listHelplines();
  res.status(200).json({
    success: true,
    data: all.filter((h) => h.status === 'Active'),
  });
});

export const publicConfigController = asyncHandler(async (_req: Request, res: Response) => {
  const cfg = await getRepository().getConfig();
  res.status(200).json({
    success: true,
    data: {
      supportedLanguages: cfg.supportedLanguages.filter((l) => l.enabled),
      supportedTopics: cfg.supportedTopics.filter((t) => t.enabled),
      maxSessionMinutes: cfg.maxSessionMinutes,
      pilotHours: cfg.pilotHours,
    },
  });
});
