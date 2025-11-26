import twilio from 'twilio';
import config from '../config';
import logger from '../utils/logger';
import { WhatsAppMessage, WhatsAppIntent, WhatsAppResponse } from '../types';
import { situationAwareAgent } from '../agents';
import { Trip } from '../models';
import { User } from '../models';

const twilioClient = twilio(
  config.whatsapp.twilio.accountSid,
  config.whatsapp.twilio.authToken
);

export class WhatsAppService {
  async parseIntent(message: string): Promise<WhatsAppIntent> {
    const lowerMessage = message.toLowerCase().trim();

    // Simple intent recognition (can be enhanced with NLP)
    if (lowerMessage.includes('weather') || lowerMessage.includes('forecast')) {
      return {
        type: 'weather',
        confidence: 0.9,
        entities: {},
      };
    }

    if (
      lowerMessage.includes('navigate') ||
      lowerMessage.includes('directions') ||
      lowerMessage.includes('how to get')
    ) {
      return {
        type: 'navigation',
        confidence: 0.85,
        entities: {},
      };
    }

    if (
      lowerMessage.includes('plan') ||
      lowerMessage.includes('itinerary') ||
      lowerMessage.includes('today') ||
      lowerMessage.includes('tomorrow')
    ) {
      return {
        type: 'plan',
        confidence: 0.8,
        entities: {},
      };
    }

    if (lowerMessage.includes('help')) {
      return {
        type: 'help',
        confidence: 1.0,
        entities: {},
      };
    }

    // Default to query
    return {
      type: 'query',
      confidence: 0.6,
      entities: {},
    };
  }

  async processMessage(message: WhatsAppMessage): Promise<WhatsAppResponse> {
    try {
      logger.info('Processing WhatsApp message', {
        from: message.from,
        body: message.body,
      });

      // Find user by phone number
      const user = await User.findOne({ phoneNumber: message.from });
      if (!user) {
        return {
          to: message.from,
          body: "Hi! I couldn't find your account. Please make sure you're registered with this phone number.",
        };
      }

      // Get user's active trip
      const activeTrip = await Trip.findOne({
        userId: user._id.toString(),
        status: 'active',
      }).sort({ startDate: -1 });

      // Parse intent
      const intent = await this.parseIntent(message.body);

      // Handle help intent
      if (intent.type === 'help') {
        return {
          to: message.from,
          body: this.getHelpMessage(),
        };
      }

      // Get itinerary context
      let itineraryContext = '';
      if (activeTrip) {
        const today = new Date();
        const currentDay = activeTrip.itinerary.days.find((day) => {
          const dayDate = new Date(day.date);
          return dayDate.toDateString() === today.toDateString();
        });

        if (currentDay) {
          itineraryContext = `Today's plan (Day ${currentDay.day}):\n${currentDay.activities.map((a) => `- ${a.startTime}: ${a.name}`).join('\n')}`;
        }
      }

      // Use AI agent for situation-aware response
      const agentResult = await situationAwareAgent.execute({
        userId: user._id.toString(),
        tripId: activeTrip?._id.toString(),
        currentLocation: message.location
          ? {
              lat: message.location.latitude,
              lng: message.location.longitude,
            }
          : undefined,
        currentTime: new Date(),
        query: message.body,
        itineraryContext,
      });

      if (agentResult.success && agentResult.data) {
        const aiResponse = agentResult.data as {
          response: string;
          suggestions?: string[];
          alerts?: string[];
          urgent?: boolean;
        };

        let responseText = aiResponse.response;

        if (aiResponse.suggestions && aiResponse.suggestions.length > 0) {
          responseText += '\n\n*Suggestions:*\n';
          responseText += aiResponse.suggestions.map((s) => `• ${s}`).join('\n');
        }

        if (aiResponse.alerts && aiResponse.alerts.length > 0) {
          responseText = '⚠️ *ALERT*\n' + responseText;
          if (aiResponse.alerts.length > 0) {
            responseText += '\n\n*Alerts:*\n';
            responseText += aiResponse.alerts.map((a) => `• ${a}`).join('\n');
          }
        }

        return {
          to: message.from,
          body: responseText,
        };
      }

      // Fallback response
      return {
        to: message.from,
        body: "I'm here to help! You can ask me about weather, navigation, your itinerary, or general travel questions.",
      };
    } catch (error) {
      logger.error('Error processing WhatsApp message', { error });
      return {
        to: message.from,
        body: "Sorry, I encountered an error processing your message. Please try again.",
      };
    }
  }

  async sendMessage(response: WhatsAppResponse): Promise<void> {
    try {
      await twilioClient.messages.create({
        from: config.whatsapp.twilio.whatsappNumber,
        to: response.to,
        body: response.body,
        mediaUrl: response.mediaUrl ? [response.mediaUrl] : undefined,
      });

      logger.info('WhatsApp message sent', { to: response.to });
    } catch (error) {
      logger.error('Failed to send WhatsApp message', { error, to: response.to });
      throw error;
    }
  }

  private getHelpMessage(): string {
    return `🌍 *VoyageCore Travel Assistant*

I can help you with:

📍 *Navigation*
"How do I get to [place]?"
"Navigate to my next activity"

🌤️ *Weather*
"What's the weather like?"
"Weather forecast for tomorrow"

📅 *Itinerary*
"What's my plan for today?"
"Show me tomorrow's activities"

❓ *General Questions*
"Find restaurants nearby"
"What time does [place] close?"

Just send me a message and I'll do my best to help!`;
  }

  verifyWebhookSignature(signature: string, url: string, params: Record<string, string>): boolean {
    // Verify Twilio webhook signature
    const webhookSecret = config.whatsapp.webhookSecret;
    return twilio.validateRequest(
      webhookSecret,
      signature,
      url,
      params
    );
  }
}

export const whatsAppService = new WhatsAppService();
export default whatsAppService;

