import { sendMessage } from '../whatsapp.client.js';

export const pingCommand = async (from: string): Promise<void> => {
  await sendMessage(from, 'pong 🏓');
};
