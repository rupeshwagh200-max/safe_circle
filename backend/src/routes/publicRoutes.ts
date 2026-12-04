import { Router } from 'express';
import {
  healthController,
  publicConfigController,
  publicHelplinesController,
} from '../controllers/publicController.js';

export const publicRouter = Router();

publicRouter.get('/health', healthController);
publicRouter.get('/public/helplines', publicHelplinesController);
publicRouter.get('/public/config', publicConfigController);
