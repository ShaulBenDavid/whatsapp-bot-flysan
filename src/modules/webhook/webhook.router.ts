import { Router } from 'express';
import { verifyWebhook, receiveWebhook } from './webhook.controller.js';

export const webhookRouter = Router();

webhookRouter.get('/webhook', verifyWebhook);
webhookRouter.post('/webhook', receiveWebhook);
