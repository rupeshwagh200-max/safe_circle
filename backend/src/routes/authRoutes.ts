import { Router } from 'express';
import {
  confirmRecoveryController,
  logoutController,
  recoveryController,
  sendOtpController,
  staffMfaController,
  verifyOtpController,
} from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authRateLimiter } from '../middlewares/rateLimitMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import {
  confirmRecoverySchema,
  recoverySchema,
  sendOtpSchema,
  staffMfaSchema,
  verifyOtpSchema,
} from '../validators/authValidators.js';

export const authRouter = Router();

authRouter.post('/otp/send', authRateLimiter, validateBody(sendOtpSchema), sendOtpController);
authRouter.post('/otp/verify', authRateLimiter, validateBody(verifyOtpSchema), verifyOtpController);
authRouter.post('/staff/mfa', authRateLimiter, validateBody(staffMfaSchema), staffMfaController);
authRouter.post('/recovery', authRateLimiter, validateBody(recoverySchema), recoveryController);
authRouter.post(
  '/recovery/confirm',
  authRateLimiter,
  validateBody(confirmRecoverySchema),
  confirmRecoveryController
);
authRouter.post('/logout', authenticate, logoutController);
