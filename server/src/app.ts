import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { apiRouter, healthRouter } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * Express app assembly. Route groups for each domain (auth, products,
 * orders, ...) are added in routes/index.ts as they're built, one per
 * phase — see CLAUDE.md §9 API Strategy and DOCS/API_DOCUMENTATION.md.
 */
export function createApp(): Express {
  const app = express();

  // --- Security & parsing middleware ---
  app.use(helmet());
  app.use(
    cors({
      origin: [env.CLIENT_URL, env.ADMIN_URL],
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser(env.COOKIE_SECRET));
  // Strips any request key starting with '$' or containing '.' from
  // body/params/query — prevents MongoDB operator injection via user
  // input (CLAUDE.md §53 "Mongo query safety").
  app.use(mongoSanitize());
  app.use(pinoHttp({ logger }));

  // Global rate limit. Auth-specific stricter limits are added alongside
  // the auth routes in Phase 3.
  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  // --- Routes ---
  app.use(healthRouter);
  app.use('/api', apiRouter);

  // --- Error handling (must be last) ---
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
