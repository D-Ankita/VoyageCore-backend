import { Router } from 'express';
import { whatsAppController } from './whatsapp.controller';

const router = Router();

// POST /webhooks/whatsapp
router.post('/', (req, res) => whatsAppController.handleIncomingMessage(req, res));

// POST /webhooks/whatsapp/status
router.post('/status', (req, res) => whatsAppController.handleStatus(req, res));

export default router;

