import { Router } from 'express';
import {
  endSessionController,
  getSessionByIdController,
  listSessionsController,
  sendMessageController,
  submitFeedbackController,
} from '../controllers/matchingChatController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import {
  endSessionSchema,
  sendMessageSchema,
  sessionFeedbackSchema,
} from '../validators/matchingChatValidators.js';

export const sessionRouter = Router();

sessionRouter.use(authenticate);
sessionRouter.get('/', listSessionsController);
sessionRouter.get('/:id', getSessionByIdController);
sessionRouter.post('/:id/messages', validateBody(sendMessageSchema), sendMessageController);
sessionRouter.post('/:id/end', validateBody(endSessionSchema), endSessionController);
sessionRouter.post('/:id/feedback', validateBody(sessionFeedbackSchema), submitFeedbackController);
