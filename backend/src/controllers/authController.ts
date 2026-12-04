import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/authService.js';
import { recordAudit } from '../services/auditService.js';

export const sendOtpController = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.sendOtp(req.body.identifier);
  res.status(200).json({ success: true, data: result });
});

export const verifyOtpController = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.verifyOtp(req.body);
  res.status(200).json({ success: true, data: result });
});

export const staffMfaController = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.staffMfaSignIn(req.body);
  res.status(200).json({ success: true, data: result });
});

export const recoveryController = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.requestRecovery(req.body.identifier);
  res.status(200).json({ success: true, data: result });
});

export const confirmRecoveryController = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.confirmRecovery(req.body.token);
  res.status(200).json({ success: true, data: result });
});

export const logoutController = asyncHandler(async (req: Request, res: Response) => {
  if (req.auth) {
    await authService.revokeSessionToken(req.auth.jti, req.auth.exp);
    await recordAudit({
      actor: req.auth.pseudonym || req.auth.sub,
      role: req.auth.role,
      action: 'Signed out of session',
      target: `Account ${req.auth.pseudonym || req.auth.sub}`,
    });
  }
  res.status(200).json({ success: true, data: { signedOut: true } });
});
