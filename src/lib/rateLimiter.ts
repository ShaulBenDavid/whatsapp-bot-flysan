import { RateLimiterRedis } from 'rate-limiter-flexible';
import { Redis } from 'ioredis';
import { config } from '../config/env.js';
import { ms } from '../utils/ms.js';

const redis = new Redis(config.REDIS_URL);

// 30 messages per minute per phone number
// If exceeded → blocked for 1 hour (via blockDuration)
const limiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: 'rate:whatsapp',
  points: 30,
  duration: ms('1m') / 1000,
  blockDuration: ms('1h') / 1000,
});

export const isRateLimited = async (phoneNumber: string): Promise<boolean> => {
  try {
    await limiter.consume(phoneNumber);
    return false;
  } catch {
    console.log(`[RateLimit] ${phoneNumber} is rate limited`);
    return true;
  }
};
