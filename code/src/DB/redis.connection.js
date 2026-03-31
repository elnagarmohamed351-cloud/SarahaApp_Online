import { createClient } from 'redis'
import { REDIS_URI } from '../../config/config.service.js';

export const redisClient = createClient({
  url: REDIS_URI,
});


redisClient.on("error", (err) => {
  console.error("Redis Error:", err);
});


export const connectRedis = async () => {
    try {
        await redisClient.connect()
        console.log('redis_db connected 🤝🤝');
    } catch (error) {
        console.log(`fail to connection on redis_db ❌❌❌❌ ${error}`);
    }
}