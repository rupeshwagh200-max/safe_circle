import { Router } from 'express';
import {
  acceptOfferController,
  declineOfferController,
  listOffersController,
} from '../controllers/matchingChatController.js';
import { authenticate, requireRoles } from '../middlewares/authMiddleware.js';

export const matchingRouter = Router();

matchingRouter.use(authenticate, requireRoles('approved-listener'));
matchingRouter.get('/offers', listOffersController);
matchingRouter.post('/offers/:requestId/accept', acceptOfferController);
matchingRouter.post('/offers/:requestId/decline', declineOfferController);
