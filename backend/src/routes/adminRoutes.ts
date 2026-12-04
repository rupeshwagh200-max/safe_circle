import { Router } from 'express';
import {
  getConfigController,
  getMetricsController,
  listAccountsController,
  listApplicationsController,
  listAuditLogsController,
  listHelplinesController,
  listPrivacyRequestsController,
  processPrivacyRequestController,
  reviewApplicationController,
  updateAccountRoleController,
  updateAccountStatusController,
  updateConfigController,
  upsertHelplineController,
} from '../controllers/adminController.js';
import { authenticate, requireRoles } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import {
  processPrivacyRequestSchema,
  reviewApplicationSchema,
  updateAccountRoleSchema,
  updateAccountStatusSchema,
  updatePlatformConfigSchema,
  upsertHelplineSchema,
} from '../validators/safetyAdminValidators.js';

export const adminRouter = Router();

adminRouter.use(authenticate);

// Aggregate operations metrics (FR-ADM-03: excludes private chat content)
adminRouter.get(
  '/metrics',
  requireRoles(
    'operations-admin',
    'trust-safety-admin',
    'listener-reviewer',
    'platform-super-admin',
    'analyst'
  ),
  getMetricsController
);

// Listener Application Review
adminRouter.get(
  '/listener-applications',
  requireRoles('operations-admin', 'trust-safety-admin', 'listener-reviewer', 'platform-super-admin'),
  listApplicationsController
);
adminRouter.post(
  '/listener-applications/:id/review',
  requireRoles('operations-admin', 'listener-reviewer', 'platform-super-admin'),
  validateBody(reviewApplicationSchema),
  reviewApplicationController
);

// Accounts & Privacy Queue
adminRouter.get(
  '/accounts',
  requireRoles('operations-admin', 'trust-safety-admin', 'support-admin', 'platform-super-admin'),
  listAccountsController
);
adminRouter.patch(
  '/accounts/:id/status',
  requireRoles('operations-admin', 'trust-safety-admin', 'support-admin', 'platform-super-admin'),
  validateBody(updateAccountStatusSchema),
  updateAccountStatusController
);
adminRouter.patch(
  '/accounts/:id/role',
  requireRoles('platform-super-admin'),
  validateBody(updateAccountRoleSchema),
  updateAccountRoleController
);
adminRouter.get(
  '/privacy-requests',
  requireRoles('operations-admin', 'trust-safety-admin', 'support-admin', 'platform-super-admin'),
  listPrivacyRequestsController
);
adminRouter.patch(
  '/privacy-requests/:id',
  requireRoles('operations-admin', 'trust-safety-admin', 'platform-super-admin'),
  validateBody(processPrivacyRequestSchema),
  processPrivacyRequestController
);

// Immutable Audit Trail
adminRouter.get(
  '/audit-logs',
  requireRoles('operations-admin', 'trust-safety-admin', 'listener-reviewer', 'platform-super-admin'),
  listAuditLogsController
);

// Helplines & Platform Config
adminRouter.get(
  '/helplines',
  requireRoles('operations-admin', 'trust-safety-admin', 'platform-super-admin'),
  listHelplinesController
);
adminRouter.post(
  '/helplines',
  requireRoles('operations-admin', 'platform-super-admin'),
  validateBody(upsertHelplineSchema),
  upsertHelplineController
);
adminRouter.get(
  '/config',
  requireRoles('operations-admin', 'trust-safety-admin', 'platform-super-admin', 'analyst'),
  getConfigController
);
adminRouter.patch(
  '/config',
  requireRoles('operations-admin', 'platform-super-admin'),
  validateBody(updatePlatformConfigSchema),
  updateConfigController
);
