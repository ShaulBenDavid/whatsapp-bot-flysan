import type { Request, Response } from 'express';
import { config } from '../../config/env.js';
import { HttpStatusCode } from '../../utils/httpStatusCodes.js';
import { processWebhook } from './webhook.service.js';

export const verifyWebhook = (req: Request, res: Response): void => {
  // Express 5 uses simple query parser — hub.mode=x stays as flat key 'hub.mode'
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === config.WEBHOOK_VERIFY_TOKEN) {
    res.status(HttpStatusCode.OK).send(challenge);
    return;
  }

  res.status(HttpStatusCode.FORBIDDEN).json({ status: 'error', message: 'Forbidden' });
};

export const receiveWebhook = (req: Request, res: Response): void => {
  // ACK immediately — Meta requires a fast 200 response
  res.status(HttpStatusCode.OK).json({ status: 'ok' });

  processWebhook(req.body as Parameters<typeof processWebhook>[0]).catch((err: unknown) => {
    console.error('Webhook processing error:', err);
  });
};
