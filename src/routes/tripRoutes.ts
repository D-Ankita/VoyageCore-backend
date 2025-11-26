import { Router } from 'express';
import { TripController } from '../controllers/TripController';
import { authenticate } from '../middleware/auth';
import { rateLimiters } from '../middleware/rateLimiter';

const router = Router();
const tripController = new TripController();

/**
 * @swagger
 * /trip/create:
 *   post:
 *     summary: Create a new trip
 *     tags: [Trips]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - destination
 *               - startDate
 *               - endDate
 *               - budget
 *             properties:
 *               destination:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *               budget:
 *                 type: number
 *               preferences:
 *                 type: object
 *               passengers:
 *                 type: number
 */
router.post('/create', authenticate, rateLimiters.tripCreation, tripController.createTrip.bind(tripController));

/**
 * @swagger
 * /trip/{id}:
 *   get:
 *     summary: Get trip by ID
 *     tags: [Trips]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 */
router.get('/:id', authenticate, tripController.getTrip.bind(tripController));

/**
 * @swagger
 * /trip:
 *   get:
 *     summary: Get all trips for user
 *     tags: [Trips]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 */
router.get('/', authenticate, tripController.getUserTrips.bind(tripController));

/**
 * @swagger
 * /trip/{id}:
 *   put:
 *     summary: Update trip
 *     tags: [Trips]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', authenticate, tripController.updateTrip.bind(tripController));

/**
 * @swagger
 * /trip/{id}:
 *   delete:
 *     summary: Delete trip
 *     tags: [Trips]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authenticate, tripController.deleteTrip.bind(tripController));

/**
 * @swagger
 * /trip/{id}/optimize:
 *   post:
 *     summary: Re-optimize trip
 *     tags: [Trips]
 *     security:
 *       - bearerAuth: []
 */
router.post('/:id/optimize', authenticate, tripController.optimizeTrip.bind(tripController));

export default router;

