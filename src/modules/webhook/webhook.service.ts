import { sendCtaMessage } from '../../bot/whatsapp.client.js';
import { pingCommand } from '../../bot/commands/ping.command.js';
import { helloCommand } from '../../bot/commands/hello.command.js';

interface MetaMessage {
  from: string;
  text?: { body: string };
  type: string;
}

interface MetaWebhookBody {
  object: string;
  entry: Array<{
    changes: Array<{
      value: {
        messages?: MetaMessage[];
      };
    }>;
  }>;
}

export const processWebhook = async (body: MetaWebhookBody): Promise<void> => {
  console.log('Webhook received:', JSON.stringify(body, null, 2));

  if (body.object !== 'whatsapp_business_account') {
    console.log('Ignored — object is:', body.object);
    return;
  }

  for (const entry of body.entry) {
    for (const change of entry.changes) {
      const messages = change.value.messages;
      if (!messages?.length) {
        continue;
      }

      for (const message of messages) {
        if (message.type !== 'text' || !message.text) {
          continue;
        }
        await handleTextMessage(message.from, message.text.body);
      }
    }
  }
};

const DEFAULT_REPLY_BODY = 'היי הגעתם לפלי סאן ננסה לחזור אליכם בהקדם';

const handleTextMessage = async (from: string, text: string): Promise<void> => {
  const body = text.trim().toLowerCase();

  if (body === '!ping') {
    return pingCommand(from);
  }
  if (body === '!hello') {
    return helloCommand(from);
  }

  await sendCtaMessage(from, DEFAULT_REPLY_BODY, 'לאתר שלנו 🌐', 'https://www.flysan.co.il/');
};
