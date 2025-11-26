import { Router } from 'express';
import { userController } from '../controllers';
import { authenticate, validateRequest } from '../middleware';
import { userPreferencesSchema } from '../utils/validators';
import Joi from 'joi';

const router = Router();

// All user routes require authentication
router.use(authenticate);

// GET /api/v1/user/profile
router.get('/profile', (req, res) => userController.getProfile(req, res));

// PUT /api/v1/user/profile
router.put(
  '/profile',
  validateRequest({
    body: Joi.object({
      name: Joi.string().min(2).max(100).optional(),
      phoneNumber: Joi.string().optional(),
    }),
  }),
  (req, res) => userController.updateProfile(req, res)
);

// PUT /api/v1/user/preferences
router.put(
  '/preferences',
  validateRequest({ body: userPreferencesSchema }),
  (req, res) => userController.updatePreferences(req, res)
);

// GET /api/v1/user/devices
router.get('/devices', (req, res) => userController.getDeviceHistory(req, res));

// DELETE /api/v1/user/account
router.delete('/account', (req, res) => userController.deleteAccount(req, res));

export default router;

