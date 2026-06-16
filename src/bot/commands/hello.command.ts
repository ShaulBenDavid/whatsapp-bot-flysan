import { sendMessage } from '../whatsapp.client.js';

export const helloCommand = async (from: string): Promise<void> => {
  await sendMessage(from, 'Hello from flysan bot! ✈️\n\nAvailable commands:\n!ping — pong\n!hello — this message');
};
