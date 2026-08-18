import { Router } from 'express';

/**
 * Boot/health check route. Used to confirm the server is running and to
 * verify deployment health checks. Not part of the public /api surface.
 */
export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'ok', service: '@dreamora/server', time: new Date().toISOString() },
  });
});
