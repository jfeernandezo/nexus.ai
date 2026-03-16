import Redis from 'ioredis'

export function createRedisConnection(): Redis {
  const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
    lazyConnect: false,
  })

  redis.on('error', (err) => {
    console.error('[Redis] Connection error:', err)
  })

  return redis
}
