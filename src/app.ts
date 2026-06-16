import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { webhookRouter } from './modules/webhook/webhook.router.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  app.use(webhookRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
