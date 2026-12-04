import { Router } from 'express';
import {
  getConfigController,
  getMetricsController,
  listAccountsController,
  listApplicationsController,
  listAuditLogsController,
  listHelplinesController,
  listPrivacyRequestsController,
  reviewApplicationController,
  updateAccountStatusController,
  updateConfigController,
  upsertHelplineController,
} from '../controllers/adminController.js';
import { authenticate, requireRoles } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import {
  reviewApplicationSchema,
  updateAccountStatusSchema,
  updatePlatformConfigSchema,
  upsertHelplineSchema,
} from '../validators/safetyAdminValidators.js';

export const adminRouter = Router();

adminRouter.use(authenticate);

// Aggregate operations metrics (FR-ADM-03: excludes private chat content)
adminRouter.get(
  '/metrics',
  requireRoles('operations-admin', 'trust-safety-admin', 'listener-reviewer', 'analyst'),
  getMetricsController
);

// Listener Application Review
adminRouter.get(
  '/listener-applications',
  requireRoles('operations-admin', 'trust-safety-admin', 'listener-reviewer'),
  listApplicationsController
);
adminRouter.post(
  '/listener-applications/:id/review',
  requireRoles('operations-admin', 'listener-reviewer'),
  validateBody(reviewApplicationSchema),
  reviewApplicationController
);

// Accounts & Privacy Queue
adminRouter.get(
  '/accounts',
  requireRoles('operations-admin', 'trust-safety-admin'),
  listAccountsController
);
adminRouter.patch(
  '/accounts/:id/status',
  requireRoles('operations-admin', 'trust-safety-admin'),
  validateBody(updateAccountStatusSchema),
  updateAccountStatusController
);
adminRouter.get(
  '/privacy-requests',
  requireRoles('operations-admin', 'trust-safety-admin'),
  listPrivacyRequestsController
);

// Immutable Audit Trail
adminRouter.get(
  '/audit-logs',
  requireRoles('operations-admin', 'trust-safety-admin', 'listener-reviewer'),
  listAuditLogsController
);

// Helplines & Platform Config
adminRouter.get(
  '/helplines',
  requireRoles('operations-admin', 'trust-safety-admin'),
  listHelplinesController
);
adminRouter.post(
  '/helplines',
  requireRoles('operations-admin', 'trust-safety-admin'),
  validateBody(upsertHelplineSchema),
  upsertHelplineController
);
adminRouter.get(
  '/config',
  requireRoles('operations-admin', 'trust-safety-admin', 'analyst'),
  getConfigController
);
adminRouter.patch(
  '/config',
  requireRoles('operations-admin'),
  validateBody(updatePlatformConfigSchema),
  updateConfigController
);
