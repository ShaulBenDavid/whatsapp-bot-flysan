import 'dotenv/config';
import { execSync } from 'node:child_process';
import { createApp } from './app.js';
import { config } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { startWorker } from './workers/message.worker.js';
import { cleanStalejobs } from './queues/message.queue.js';

async function main() {
  // Auto-apply migrations on startup (safe to run multiple times)
  console.log('Running migrations...');
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });

  await cleanStalejobs();

  const app = createApp();
  const worker = startWorker();

  const server = app.listen(config.PORT, () => {
    console.log(`WhatsApp bot server running on port ${config.PORT} [${config.NODE_ENV}]`);
    console.log(`BullMQ worker started`);
  });

  async function shutdown(signal: string) {
    console.log(`${signal} received, shutting down...`);
    server.close();
    await worker.close();
    await prisma.$disconnect();
    console.log('Server closed');
    process.exit(0);
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main();
