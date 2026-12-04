import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { apiRateLimiter } from './middlewares/rateLimitMiddleware.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/errorMiddleware.js';
import { publicRouter } from './routes/publicRoutes.js';
import { authRouter } from './routes/authRoutes.js';
import { userRouter } from './routes/userRoutes.js';
import { supportRequestRouter } from './routes/supportRequestRoutes.js';
import { matchingRouter } from './routes/matchingRoutes.js';
import { sessionRouter } from './routes/sessionRoutes.js';
import { listenerRouter } from './routes/listenerRoutes.js';
import { safetyRouter } from './routes/safetyRoutes.js';
import { adminRouter } from './routes/adminRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'SafeCircle Backend API',
      health: '/api/v1/health',
    });
  });

  app.use('/api/v1', apiRateLimiter);

  app.use('/api/v1', publicRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/users', userRouter);
  app.use('/api/v1/support-requests', supportRequestRouter);
  app.use('/api/v1/matching', matchingRouter);
  app.use('/api/v1/sessions', sessionRouter);
  app.use('/api/v1/listeners', listenerRouter);
  app.use('/api/v1/safety-cases', safetyRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
