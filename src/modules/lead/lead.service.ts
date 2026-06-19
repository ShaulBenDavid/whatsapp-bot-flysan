import { prisma } from '../../lib/prisma.js';
import type { Lead } from '@prisma/client';
import type { AiResponse } from '../ai/ai.service.js';

export const createLead = async (
  conversationId: string,
  phoneNumber: string,
  extractedData: AiResponse['extractedData'],
): Promise<Lead> => {
  const travelersCount = extractedData.travelersCount != null
    ? parseInt(String(extractedData.travelersCount), 10)
    : null;

  return prisma.lead.upsert({
    where: { conversationId },
    create: {
      conversationId,
      phoneNumber,
      destination: 'יפן',
      travelDate: extractedData.travelDate,
      travelersCount,
    },
    update: {
      destination: 'יפן',
      travelDate: extractedData.travelDate,
      travelersCount,
    },
  });
};
