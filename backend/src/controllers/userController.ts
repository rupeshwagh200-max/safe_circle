import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as userService from '../services/userService.js';

export const getMeController = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getCurrentUser(req.auth!.sub);
  res.status(200).json({ success: true, data: user });
});

export const updatePreferencesController = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.updatePreferences(
    req.auth!.sub,
    req.body.preferredLanguages,
    req.body.matchAlertsEnabled
  );
  res.status(200).json({ success: true, data: user });
});

export const regeneratePseudonymController = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.regeneratePseudonym(req.auth!.sub);
  res.status(200).json({ success: true, data: user });
});

export const listMyPrivacyRequestsController = asyncHandler(async (req: Request, res: Response) => {
  const items = await userService.listMyPrivacyRequests(req.auth!.pseudonym);
  res.status(200).json({ success: true, data: items });
});

export const createPrivacyRequestController = asyncHandler(async (req: Request, res: Response) => {
  const created = await userService.createPrivacyRequest(req.auth!.sub, req.body.type);
  res.status(201).json({ success: true, data: created });
});

export const exportMyDataController = asyncHandler(async (req: Request, res: Response) => {
  const payload = await userService.exportUserData(req.auth!.sub);
  res.status(200).json({ success: true, data: payload });
});
