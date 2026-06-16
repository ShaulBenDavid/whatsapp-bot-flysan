import axios from 'axios';
import { config } from '../config/env.js';

const metaApi = axios.create({
  baseURL: `https://graph.facebook.com/v19.0/${config.WHATSAPP_PHONE_NUMBER_ID}`,
  headers: {
    Authorization: `Bearer ${config.WHATSAPP_TOKEN}`,
    'Content-Type': 'application/json',
  },
});

export const sendMessage = async (to: string, text: string): Promise<void> => {
  await metaApi.post('/messages', {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body: text },
  });
};

export const sendCtaMessage = async (
  to: string,
  body: string,
  buttonLabel: string,
  url: string,
): Promise<void> => {
  try {
    await metaApi.post('/messages', {
      messaging_product: 'whatsapp',
      to,
      type: 'interactive',
      interactive: {
        type: 'cta_url',
        body: { text: body },
        action: {
          name: 'cta_url',
          parameters: {
            display_text: buttonLabel,
            url,
          },
        },
      },
    });
  } catch (err: unknown) {
    const apiError = (err as { response?: { data: unknown } }).response?.data;
    console.error('cta_url failed, falling back to text:', apiError);
    await sendMessage(to, `${body}\n\n${url}`);
  }
};
