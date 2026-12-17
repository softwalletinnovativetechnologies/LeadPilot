const IORedis = require('ioredis');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Create a robust Redis client instance configured for BullMQ
const redisConnection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

redisConnection.on('error', (err) => {
  console.warn('Redis connection warning (background queues will fallback or wait):', err.message);
});

redisConnection.on('connect', () => {
  console.log('Connected to Redis successfully for BullMQ background processing');
});

module.exports = { redisConnection, REDIS_URL };
