import { Request, Response, NextFunction } from 'express';
import { getRedisClient } from '../config/redis';
import { RequestLog } from '../models/RequestLog';

// rate limit config
const USER_LIMIT = parseInt(process.env.USER_RATE_LIMIT || '5');
const USER_WINDOW = parseInt(process.env.USER_RATE_WINDOW || '60');
const IP_LIMIT = parseInt(process.env.IP_RATE_LIMIT || '20');
const IP_WINDOW = parseInt(process.env.IP_RATE_WINDOW || '60');

// get client ip from request
const getClientIp = (req: Request): string => {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
        return typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : forwarded[0];
    }
    return req.ip || 'unknown';
};

// check rate limit
const checkLimit = async (key: string, limit: number, window: number) => {
    const redis = getRedisClient();

    if (!redis) {
        console.log('warning: redis not connected, allowing request');
        return { allowed: true, current: 0, remaining: limit };
    }

    try {
        const count = await redis.get(key);
        const currentCount = count ? parseInt(count) : 0;

        if (currentCount >= limit) {
            const ttl = await redis.ttl(key);
            return { allowed: false, current: currentCount, remaining: 0, resetIn: ttl };
        }

        const newCount = await redis.incr(key);
        if (newCount === 1) {
            await redis.expire(key, window);
        }

        return { allowed: true, current: newCount, remaining: limit - newCount };
    } catch (error) {
        console.log('error checking rate limit:', error);
        return { allowed: true, current: 0, remaining: limit };
    }
};

// save request log to db
const saveLog = async (userId: string, ip: string, endpoint: string, method: string, status: number, blocked: boolean, reason?: string) => {
    try {
        await RequestLog.create({
            userId,
            ipAddress: ip,
            endpoint,
            method,
            statusCode: status,
            blocked,
            blockReason: reason,
        });
    } catch (error) {
        console.log('failed to save log:', error);
    }
};

// main rate limiter middleware
export const rateLimiter = async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.headers['userid'] as string;
    const ip = getClientIp(req);

    console.log(`\nchecking rate limit for user: ${userId}, ip: ${ip}`);

    // check if userId exists
    if (!userId) {
        console.log('no userId provided');
        await saveLog('unknown', ip, req.path, req.method, 400, true, 'missing userId');
        return res.status(400).json({
            error: 'userId header is required',
        });
    }

    // check user limit
    const userKey = `ratelimit:user:${userId}`;
    const userCheck = await checkLimit(userKey, USER_LIMIT, USER_WINDOW);

    console.log(`user limit: ${userCheck.current}/${USER_LIMIT}`);

    if (!userCheck.allowed) {
        console.log('user rate limit exceeded!');
        await saveLog(userId, ip, req.path, req.method, 429, true, 'user limit exceeded');
        return res.status(429).json({
            error: 'Too many requests',
            message: `User limit exceeded. Max ${USER_LIMIT} requests per minute`,
            retryAfter: userCheck.resetIn,
        });
    }

    // check ip limit
    const ipKey = `ratelimit:ip:${ip}`;
    const ipCheck = await checkLimit(ipKey, IP_LIMIT, IP_WINDOW);

    console.log(`ip limit: ${ipCheck.current}/${IP_LIMIT}`);

    if (!ipCheck.allowed) {
        console.log('ip rate limit exceeded!');
        await saveLog(userId, ip, req.path, req.method, 429, true, 'ip limit exceeded');
        return res.status(429).json({
            error: 'Too many requests',
            message: `IP limit exceeded. Max ${IP_LIMIT} requests per minute`,
            retryAfter: ipCheck.resetIn,
        });
    }

    console.log('request allowed');
    await saveLog(userId, ip, req.path, req.method, 200, false);

    // add headers
    res.setHeader('X-RateLimit-User-Remaining', userCheck.remaining.toString());
    res.setHeader('X-RateLimit-IP-Remaining', ipCheck.remaining.toString());

    next();
};
