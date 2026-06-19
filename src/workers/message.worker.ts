import { Worker } from 'bullmq';
import { redisConnection } from '../lib/redis.js';
import { prisma } from '../lib/prisma.js';
import {
  resetIfInactive,
  getUnprocessedMessages,
  getConversationHistory,
  saveMessage,
  markMessagesProcessed,
  updateExtractedData,
} from '../modules/conversation/conversation.service.js';
import { callAi } from '../modules/ai/ai.service.js';
import { createLead } from '../modules/lead/lead.service.js';
import { sendLeadEmail } from '../modules/email/email.service.js';
import { sendMessage, sendCtaMessage } from '../bot/whatsapp.client.js';
import type { ConversationMessage } from '../modules/ai/ai.service.js';
import { Direction } from '../utils/enums.js';

export const startWorker = (): Worker => {
  const worker = new Worker(
    'message-processing',
    async (job) => {
      const { phoneNumber } = job.data as { phoneNumber: string };
      console.log(`[Worker] Processing messages for ${phoneNumber}`);

      const conversation = await prisma.conversation.findUnique({
        where: { phoneNumber },
      });

      console.log(`[Worker] Conversation found:`, conversation?.id ?? 'NOT FOUND');

      if (!conversation) {
        console.warn(`[Worker] No conversation found for ${phoneNumber}`);
        return;
      }

      // Reset if inactive for more than 3 hours
      const activeConversation = await resetIfInactive(conversation);

      // Get unprocessed incoming messages
      const unprocessed = await getUnprocessedMessages(activeConversation.id);
      console.log(`[Worker] Unprocessed messages count:`, unprocessed.length);

      if (!unprocessed.length) {
        console.log(`[Worker] No unprocessed messages for ${phoneNumber}`);
        return;
      }

      // Build full conversation history for AI context
      const history = await getConversationHistory(activeConversation.id);
      console.log(`[Worker] History count:`, history.length);

      const aiHistory: ConversationMessage[] = history.map((m) => ({
        role: m.direction === Direction.IN ? 'user' : 'assistant',
        content: m.content,
      }));

      // Call AI
      const extractedData = activeConversation.extractedData as Record<string, unknown>;
      console.log(`[Worker] Calling AI for ${phoneNumber}...`);

      let aiResponse;
      try {
        aiResponse = await callAi(aiHistory, extractedData);
      } catch (err) {
        console.error(`[Worker] AI call failed, sending fallback message:`, err);
        await markMessagesProcessed(activeConversation.id);
        await sendCtaMessage(
          phoneNumber,
          'היי! 👋 אנחנו FlySan — סוכנות נסיעות המתמחה בטיולים ליפן, תאילנד ושאר יעדי המזרח.\n\nנציג מטעמנו יחזור אליך בהקדם 🙏',
          'לאתר שלנו 🌐',
          'https://www.flysan.co.il/',
        );
        return;
      }

      console.log(`[Worker] AI response for ${phoneNumber}:`, aiResponse);

      // Persist AI reply and mark incoming messages as processed
      await saveMessage(activeConversation.id, aiResponse.reply, Direction.OUT);
      await markMessagesProcessed(activeConversation.id);
      await updateExtractedData(activeConversation.id, aiResponse.extractedData);

      // Handle lead completion
      if (aiResponse.leadReady) {
        await createLead(activeConversation.id, phoneNumber, aiResponse.extractedData);

        try {
          await sendLeadEmail(phoneNumber, aiResponse.extractedData, aiHistory);
          console.log(`[Worker] Lead email sent for ${phoneNumber}`);
        } catch (err) {
          console.error(`[Worker] Failed to send lead email:`, err);
        }
      }

      // Send WhatsApp reply
      await sendMessage(phoneNumber, aiResponse.reply);
    },
    { connection: redisConnection },
  );

  worker.on('completed', (job) => {
    console.log(`[Worker] Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Worker] Job ${job?.id} failed:`, err);
  });

  return worker;
};
