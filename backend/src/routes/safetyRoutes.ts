import { Router } from 'express';
import {
  inspectSafetyCaseController,
  listSafetyCasesController,
  submitSafetyReportController,
  updateSafetyCaseController,
} from '../controllers/safetyController.js';
import { authenticate, requireRoles } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import {
  createSafetyCaseSchema,
  updateSafetyCaseSchema,
} from '../validators/safetyAdminValidators.js';

export const safetyRouter = Router();

safetyRouter.use(authenticate);

// Participants can file safety concerns
safetyRouter.post(
  '/',
  requireRoles('talker', 'listener-applicant', 'approved-listener'),
  validateBody(createSafetyCaseSchema),
  submitSafetyReportController
);

// Least-privilege RBAC: only Trust & Safety Admin can inspect or mutate cases
safetyRouter.get('/', requireRoles('trust-safety-admin'), listSafetyCasesController);
safetyRouter.get('/:id', requireRoles('trust-safety-admin'), inspectSafetyCaseController);
safetyRouter.patch(
  '/:id',
  requireRoles('trust-safety-admin'),
  validateBody(updateSafetyCaseSchema),
  updateSafetyCaseController
);
