import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { registerSchema, loginSchema, updateProfileSchema } from '@dreamora/shared';
import * as authController from '../controllers/auth.controller.js';

/**
 * Mounted at /api/auth — see routes/index.ts. Guest browsing needs no
 * auth at all (CLAUDE.md §22/§23); these routes only come into play once
 * a customer proceeds to checkout, or for the admin login.
 */
export const authRouter = Router();

authRouter.post('/register', authLimiter, validate({ body: registerSchema }), authController.register);
authRouter.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
authRouter.post('/refresh', authController.refresh);
authRouter.post('/logout', authenticate, authController.logout);
authRouter.get('/me', authenticate, authController.getMe);
authRouter.patch('/me', authenticate, validate({ body: updateProfileSchema }), authController.updateMe);
