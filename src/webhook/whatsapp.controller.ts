import { Request, Response } from 'express';
import { whatsAppService } from './whatsapp.service';
import { WhatsAppMessage } from '../types';
import logger from '../utils/logger';

export class WhatsAppController {
  async handleIncomingMessage(req: Request, res: Response): Promise<void> {
    try {
      // Verify Twilio signature
      const signature = req.headers['x-twilio-signature'] as string;
      const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
      
      // In production, uncomment this to verify webhooks
      // const isValid = whatsAppService.verifyWebhookSignature(signature, url, req.body);
      // if (!isValid) {
      //   logger.warn('Invalid webhook signature');
      //   res.status(403).send('Invalid signature');
      //   return;
      // }

      // Parse WhatsApp message
      const message: WhatsAppMessage = {
        from: req.body.From,
        to: req.body.To,
        body: req.body.Body || '',
        mediaUrl: req.body.MediaUrl0,
        location:
          req.body.Latitude && req.body.Longitude
            ? {
                latitude: parseFloat(req.body.Latitude),
                longitude: parseFloat(req.body.Longitude),
              }
            : undefined,
        timestamp: new Date(),
      };

      // Process message and get response
      const response = await whatsAppService.processMessage(message);

      // Send response
      await whatsAppService.sendMessage(response);

      // Respond to Twilio
      res.status(200).send('Message processed');
    } catch (error) {
      logger.error('Error handling WhatsApp webhook', { error });
      res.status(500).send('Internal error');
    }
  }

  async handleStatus(req: Request, res: Response): Promise<void> {
    // Handle message status updates from Twilio
    logger.info('WhatsApp message status update', {
      messageSid: req.body.MessageSid,
      status: req.body.MessageStatus,
    });

    res.status(200).send('OK');
  }
}

export const whatsAppController = new WhatsAppController();
export default whatsAppController;

