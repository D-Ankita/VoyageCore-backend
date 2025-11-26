import { Router } from 'express';
import { tripController } from '../controllers';
import { authenticate, validateRequest, aiLimiter } from '../middleware';
import { tripCreationSchema, tripUpdateSchema, noteCreationSchema } from '../utils/validators';
import Joi from 'joi';

const router = Router();

// All trip routes require authentication
router.use(authenticate);

// POST /api/v1/trip
router.post(
  '/',
  aiLimiter,
  validateRequest({ body: tripCreationSchema }),
  (req, res) => tripController.createTrip(req, res)
);

// GET /api/v1/trip (list all user trips)
router.get('/', (req, res) => tripController.getUserTrips(req, res));

// GET /api/v1/trip/:tripId
router.get(
  '/:tripId',
  validateRequest({
    params: Joi.object({
      tripId: Joi.string().required(),
    }),
  }),
  (req, res) => tripController.getTrip(req, res)
);

// PUT /api/v1/trip/:tripId
router.put(
  '/:tripId',
  validateRequest({
    params: Joi.object({
      tripId: Joi.string().required(),
    }),
    body: tripUpdateSchema,
  }),
  (req, res) => tripController.updateTrip(req, res)
);

// PUT /api/v1/trip/:tripId/optimize
router.put(
  '/:tripId/optimize',
  aiLimiter,
  validateRequest({
    params: Joi.object({
      tripId: Joi.string().required(),
    }),
  }),
  (req, res) => tripController.optimizeTrip(req, res)
);

// POST /api/v1/trip/:tripId/notes
router.post(
  '/:tripId/notes',
  validateRequest({
    params: Joi.object({
      tripId: Joi.string().required(),
    }),
    body: noteCreationSchema,
  }),
  (req, res) => tripController.addNote(req, res)
);

// GET /api/v1/trip/:tripId/weather/live
router.get(
  '/:tripId/weather/live',
  validateRequest({
    params: Joi.object({
      tripId: Joi.string().required(),
    }),
  }),
  (req, res) => tripController.getLiveWeather(req, res)
);

// DELETE /api/v1/trip/:tripId
router.delete(
  '/:tripId',
  validateRequest({
    params: Joi.object({
      tripId: Joi.string().required(),
    }),
  }),
  (req, res) => tripController.deleteTrip(req, res)
);

export default router;

