import 'dotenv/config';
import { createApp } from './app.js';
import { config } from './config/env.js';

function main() {
  const app = createApp();
  const server = app.listen(config.PORT, () => {
    console.log(`WhatsApp bot server running on port ${config.PORT} [${config.NODE_ENV}]`);
  });

  function shutdown(signal: string) {
    console.log(`${signal} received, shutting down...`);
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main();
