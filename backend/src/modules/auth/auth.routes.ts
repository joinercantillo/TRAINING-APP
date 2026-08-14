import { Router } from 'express';
import { authenticate, requireUser } from '../../middleware/auth';
import { apiLimiter, authLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { asyncHandler, ok } from '../../utils/asyncHandler';
import { loginSchema, refreshSchema, registerSchema } from './auth.schema';
import { authService } from './auth.service';
import { z } from 'zod';

const router = Router();

router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    const result = await authService.register(name, email.toLowerCase(), password);
    ok(res, result, 201);
  }),
);

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const result = await authService.login(email.toLowerCase(), password);
    ok(res, result);
  }),
);

router.post(
  '/refresh',
  apiLimiter,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.refresh(req.body.refreshToken);
    ok(res, result);
  }),
);

router.post(
  '/logout',
  apiLimiter,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    await authService.logout(req.body.refreshToken);
    ok(res, { success: true });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    const result = await authService.getMe(me.id);
    ok(res, result);
  }),
);

router.delete(
  '/me',
  authenticate,
  validate(
    z.object({
      body: z.object({ password: z.string().min(1, 'La contraseña es obligatoria') }),
    }),
  ),
  asyncHandler(async (req, res) => {
    const me = requireUser(req);
    await authService.deleteAccount(me.id, req.body.password);
    ok(res, { success: true });
  }),
);

export default router;
