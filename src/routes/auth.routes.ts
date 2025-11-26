import { Router } from 'express';
import { authController } from '../controllers';
import { validateRequest } from '../middleware';
import { authLimiter } from '../middleware';
import { userRegistrationSchema, userLoginSchema } from '../utils/validators';
import Joi from 'joi';

const router = Router();

// POST /api/v1/auth/register
router.post(
  '/register',
  authLimiter,
  validateRequest({ body: userRegistrationSchema }),
  (req, res) => authController.register(req, res)
);

// POST /api/v1/auth/login
router.post(
  '/login',
  authLimiter,
  validateRequest({ body: userLoginSchema }),
  (req, res) => authController.login(req, res)
);

// POST /api/v1/auth/refresh
router.post(
  '/refresh',
  validateRequest({
    body: Joi.object({
      refreshToken: Joi.string().required(),
    }),
  }),
  (req, res) => authController.refreshToken(req, res)
);

export default router;

