const { redisConnection } = require('../config/redis');

// In-memory fallback store when Redis is unavailable
const memoryStore = new Map();

// Periodic cleanup of expired memory store entries every 2 minutes
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, data] of memoryStore.entries()) {
    if (data.resetTime <= now) {
      memoryStore.delete(key);
    }
  }
}, 120000);

// Prevent Jest open-handle warnings in test environments
if (typeof cleanupInterval.unref === 'function') {
  cleanupInterval.unref();
}

/**
 * Organization and User aware AI Rate Limiting Middleware
 * - Backed by Redis with graceful in-memory fallback
 * - Configurable via environment variables:
 *   AI_RATE_LIMIT_WINDOW_MS (default: 60000 ms / 1 minute)
 *   AI_RATE_LIMIT_MAX (default: 30 requests per window)
 */
const aiRateLimiter = (options = {}) => {
  const windowMs = parseInt(process.env.AI_RATE_LIMIT_WINDOW_MS, 10) || options.windowMs || 60000;
  const maxRequests = parseInt(process.env.AI_RATE_LIMIT_MAX, 10) || options.max || 30;

  return async (req, res, next) => {
    try {
      // Must be authenticated with an organizationId
      if (!req.organizationId) {
        return res.status(401).json({
          success: false,
          code: 'UNAUTHENTICATED_AI_ACCESS',
          message: 'Authentication and organization scope required for AI requests'
        });
      }

      // Construct organization-aware and user-aware identifier to prevent cross-org allowance theft
      const orgId = req.organizationId.toString();
      const userId = req.user && req.user._id ? req.user._id.toString() : 'global';
      const keyPrefix = `leadpilot:ratelimit:ai:${orgId}:${userId}`;
      const windowSeconds = Math.ceil(windowMs / 1000);

      let currentCount = 0;
      let ttlSeconds = windowSeconds;
      let redisHealthy = false;

      // Try Redis if connected/ready
      try {
        if (redisConnection && redisConnection.status === 'ready') {
          redisHealthy = true;
          // Use multi/exec or atomic incr with expire
          const multi = redisConnection.multi();
          multi.incr(keyPrefix);
          multi.ttl(keyPrefix);
          const results = await multi.exec();

          if (results && results[0] && results[0][1] !== null) {
            currentCount = results[0][1];
            const returnedTtl = results[1][1];
            if (returnedTtl === -1) {
              await redisConnection.expire(keyPrefix, windowSeconds);
              ttlSeconds = windowSeconds;
            } else if (returnedTtl > 0) {
              ttlSeconds = returnedTtl;
            }
          }
        }
      } catch (redisError) {
        console.warn('AI RateLimiter Redis warning, falling back to secure in-memory store:', redisError.message);
        redisHealthy = false;
      }

      // Fallback to in-memory store if Redis failed or is not ready
      if (!redisHealthy) {
        const now = Date.now();
        let record = memoryStore.get(keyPrefix);

        if (!record || record.resetTime <= now) {
          record = {
            count: 1,
            resetTime: now + windowMs
          };
          memoryStore.set(keyPrefix, record);
          currentCount = 1;
        } else {
          record.count += 1;
          currentCount = record.count;
        }
        ttlSeconds = Math.ceil((record.resetTime - now) / 1000);
      }

      const remaining = Math.max(0, maxRequests - currentCount);
      const resetTimestamp = Date.now() + (ttlSeconds * 1000);

      // Set standard rate limit headers
      res.setHeader('RateLimit-Limit', maxRequests);
      res.setHeader('RateLimit-Remaining', remaining);
      res.setHeader('RateLimit-Reset', Math.ceil(resetTimestamp / 1000));
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', remaining);
      res.setHeader('X-RateLimit-Reset', Math.ceil(resetTimestamp / 1000));

      if (currentCount > maxRequests) {
        return res.status(429).json({
          success: false,
          code: 'AI_RATE_LIMIT_EXCEEDED',
          message: `AI rate limit of ${maxRequests} requests per ${Math.round(windowMs / 1000)}s exceeded for organization. Please wait before making further AI requests or upgrade your plan.`,
          retryAfterSeconds: ttlSeconds
        });
      }

      next();
    } catch (error) {
      console.error('AI Rate Limiting middleware error:', error);
      // Fail safe: allow request if rate limiter encounters an unexpected internal error
      next();
    }
  };
};

module.exports = { aiRateLimiter, memoryStore };
