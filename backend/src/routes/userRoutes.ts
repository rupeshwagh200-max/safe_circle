import { Router } from 'express';
import {
  createPrivacyRequestController,
  exportMyDataController,
  getMeController,
  listMyPrivacyRequestsController,
  regeneratePseudonymController,
  updatePreferencesController,
} from '../controllers/userController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import {
  createPrivacyRequestSchema,
  updatePreferencesSchema,
} from '../validators/userValidators.js';

export const userRouter = Router();

userRouter.use(authenticate);
userRouter.get('/me', getMeController);
userRouter.patch('/me/preferences', validateBody(updatePreferencesSchema), updatePreferencesController);
userRouter.post('/me/pseudonym/regenerate', regeneratePseudonymController);
userRouter.get('/me/privacy-requests', listMyPrivacyRequestsController);
userRouter.post(
  '/me/privacy-requests',
  validateBody(createPrivacyRequestSchema),
  createPrivacyRequestController
);
userRouter.get('/me/export', exportMyDataController);
