import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as listenerService from '../services/listenerService.js';

export const getMyApplicationController = asyncHandler(async (req: Request, res: Response) => {
  const app = await listenerService.getMyApplication(req.auth!.pseudonym);
  res.status(200).json({ success: true, data: app });
});

export const submitApplicationController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listenerService.submitApplicationAndQuiz({
    userId: req.auth!.sub,
    ...req.body,
  });
  res.status(200).json({ success: true, data: result });
});

export const getAvailabilityController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listenerService.getAvailability(req.auth!.sub);
  res.status(200).json({ success: true, data: result });
});

export const setAvailabilityController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listenerService.setAvailability(req.auth!.sub, req.body.online);
  res.status(200).json({ success: true, data: result });
});

export const getPointsController = asyncHandler(async (req: Request, res: Response) => {
  const result = await listenerService.getPointsSummary(req.auth!.pseudonym);
  res.status(200).json({ success: true, data: result });
});
