import { config } from '../config/env.js';

// Parse Redis URL into BullMQ-compatible connection options
const url = new URL(config.REDIS_URL);

export const redisConnection = {
  host: url.hostname,
  port: Number(url.port) || 6379,
  ...(url.password ? { password: url.password } : {}),
};
