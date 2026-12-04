import { Router } from 'express';
import {
  getAvailabilityController,
  getMyApplicationController,
  getPointsController,
  setAvailabilityController,
  submitApplicationController,
} from '../controllers/listenerController.js';
import { authenticate, requireRoles } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import {
  submitListenerApplicationSchema,
  updateAvailabilitySchema,
} from '../validators/listenerValidators.js';

export const listenerRouter = Router();

listenerRouter.use(authenticate);
listenerRouter.get('/applications/me', getMyApplicationController);
listenerRouter.post(
  '/applications',
  validateBody(submitListenerApplicationSchema),
  submitApplicationController
);

listenerRouter.get('/availability', requireRoles('approved-listener'), getAvailabilityController);
listenerRouter.patch(
  '/availability',
  requireRoles('approved-listener'),
  validateBody(updateAvailabilitySchema),
  setAvailabilityController
);
listenerRouter.get('/points', requireRoles('approved-listener'), getPointsController);
