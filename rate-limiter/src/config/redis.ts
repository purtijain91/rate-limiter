import { createClient } from 'redis';

let redisClient: any = null;

// connect to redis
export const connectRedis = async () => {
    try {
        redisClient = createClient({
            socket: {
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT || '6379'),
            },
        });

        redisClient.on('error', (err: any) => {
            console.log('redis error:', err.message);
        });

        await redisClient.connect();
        console.log('redis connected successfully!');
    } catch (error: any) {
        console.log('redis connection failed:', error.message);
    }
};

// get redis client
export const getRedisClient = () => {
    return redisClient;
};

// close redis connection
export const disconnectRedis = async () => {
    if (redisClient) {
        await redisClient.quit();
        console.log('redis disconnected');
    }
};
