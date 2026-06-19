import { prisma } from '../../lib/prisma.js';
import { Prisma } from '@prisma/client';
import type { Conversation, Message } from '@prisma/client';
import { Direction } from '../../utils/enums.js';
import { ms } from '../../utils/ms.js';

const INACTIVITY_THRESHOLD = ms('3h');
const HISTORY_LIMIT = 20;

export const upsertConversation = async (phoneNumber: string): Promise<Conversation> => {
  return prisma.conversation.upsert({
    where: { phoneNumber },
    create: { phoneNumber },
    // Touch lastInteractionAt on every incoming message
    update: { lastInteractionAt: new Date() },
  });
};

export const saveMessage = async (
  conversationId: string,
  content: string,
  direction: Direction,
): Promise<Message> => {
  return prisma.message.create({
    data: { conversationId, content, direction },
  });
};

export const getUnprocessedMessages = async (conversationId: string): Promise<Message[]> => {
  return prisma.message.findMany({
    where: { conversationId, processed: false, direction: Direction.IN },
    orderBy: { createdAt: 'asc' },
  });
};

export const markMessagesProcessed = async (conversationId: string): Promise<void> => {
  await prisma.message.updateMany({
    where: { conversationId, direction: Direction.IN },
    data: { processed: true },
  });
};

export const getConversationHistory = async (conversationId: string): Promise<Message[]> => {
  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' },
    take: HISTORY_LIMIT,
  });
};

export const updateExtractedData = async (
  conversationId: string,
  extractedData: Record<string, unknown>,
): Promise<void> => {
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { extractedData: extractedData as Prisma.InputJsonValue },
  });
};

export const isExistingLead = async (phoneNumber: string): Promise<boolean> => {
  const lead = await prisma.lead.findFirst({ where: { phoneNumber } });
  return lead !== null;
};

export const hardResetConversation = async (phoneNumber: string): Promise<void> => {
  await prisma.lead.deleteMany({ where: { phoneNumber } });

  const conversation = await prisma.conversation.findUnique({ where: { phoneNumber } });
  if (!conversation) {
    return;
  }

  await prisma.message.deleteMany({ where: { conversationId: conversation.id } });

  // Reset data but keep the conversation record to avoid foreign key race conditions
  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { extractedData: {} as Prisma.InputJsonValue, lastInteractionAt: new Date() },
  });
};

export const resetIfInactive = async (conversation: Conversation): Promise<Conversation> => {
  const inactive = Date.now() - conversation.lastInteractionAt.getTime() > INACTIVITY_THRESHOLD;

  if (!inactive) {
    return conversation;
  }

  console.log(`[Conversation] Resetting inactive conversation for ${conversation.id}`);

  await prisma.message.deleteMany({ where: { conversationId: conversation.id } });

  return prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      extractedData: {},
      lastInteractionAt: new Date(),
    },
  });
};
