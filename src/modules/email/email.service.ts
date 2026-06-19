import nodemailer from 'nodemailer';
import { config } from '../../config/env.js';
import type { AiResponse, ConversationMessage } from '../ai/ai.service.js';

const transporter = nodemailer.createTransport({
  host: config.SMTP_HOST,
  port: config.SMTP_PORT,
  secure: false,
  auth: {
    user: config.SMTP_USER,
    pass: config.SMTP_PASS,
  },
});

const formatSummary = (history: ConversationMessage[]): string => {
  return history
    .map((m) => {
      const role = m.role === 'user' ? '👤 לקוח' : '🤖 FlySan';
      return `${role}: ${m.content}`;
    })
    .join('\n');
};

export const sendLeadEmail = async (
  phoneNumber: string,
  extractedData: AiResponse['extractedData'],
  history: ConversationMessage[],
): Promise<void> => {
  const summary = formatSummary(history);

  await transporter.sendMail({
    from: `FlySan Bot <${config.SMTP_USER}>`,
    to: config.LEAD_EMAIL,
    subject: `ליד חדש מ-WhatsApp 🛫 — ${extractedData.name ?? phoneNumber}`,
    text: [
      '🛫 ליד חדש מ-WhatsApp',
      '',
      `שם: ${extractedData.name ?? '—'}`,
      `טלפון: ${phoneNumber}`,
      `יעד: ${extractedData.destination ?? '—'}`,
      `תאריך: ${extractedData.travelDate ?? '—'}`,
      `נוסעים: ${extractedData.travelersCount ?? '—'}`,
      '',
      '─────────────────────────',
      'סיכום השיחה:',
      '─────────────────────────',
      summary,
    ].join('\n'),
  });
};
