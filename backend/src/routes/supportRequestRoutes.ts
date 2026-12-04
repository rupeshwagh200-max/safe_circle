import { Router } from 'express';
import {
  cancelSupportRequestController,
  createSupportRequestController,
  getActiveSupportRequestController,
} from '../controllers/matchingChatController.js';
import { authenticate, requireRoles } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { createSupportRequestSchema } from '../validators/matchingChatValidators.js';

export const supportRequestRouter = Router();

supportRequestRouter.use(authenticate);
supportRequestRouter.get('/active', getActiveSupportRequestController);
supportRequestRouter.post(
  '/',
  requireRoles('talker', 'listener-applicant', 'approved-listener'),
  validateBody(createSupportRequestSchema),
  createSupportRequestController
);
supportRequestRouter.delete('/:id', cancelSupportRequestController);
