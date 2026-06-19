import {
  upsertConversation,
  saveMessage,
  hardResetConversation,
  isExistingLead,
} from '../conversation/conversation.service.js';
import { enqueueMessage } from '../../queues/message.queue.js';
import { Direction } from '../../utils/enums.js';
import { isRateLimited } from '../../lib/rateLimiter.js';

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
        await handleIncomingMessage(message.from, message.text.body);
      }
    }
  }
};

const handleIncomingMessage = async (phoneNumber: string, text: string): Promise<void> => {
  if (text.trim().toLowerCase() === 'reset') {
    await hardResetConversation(phoneNumber);
    console.log(`[Webhook] Hard reset for ${phoneNumber}`);
    return;
  }

  if (await isRateLimited(phoneNumber)) {
    console.log(`[Webhook] Rate limited — ignoring message from ${phoneNumber}`);
    return;
  }

  if (await isExistingLead(phoneNumber)) {
    console.log(`[Webhook] Skipping — ${phoneNumber} is already a lead`);
    return;
  }

  const conversation = await upsertConversation(phoneNumber);
  await saveMessage(conversation.id, text, Direction.IN);
  await enqueueMessage(phoneNumber);
  console.log(`[Webhook] Message saved and job enqueued for ${phoneNumber}`);
};
