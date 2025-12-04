const express = require('express');
const app = express();

app.use(express.json());

const userRequestStore = new Map();
const ipRequestStore = new Map();

// clean up old entries every minute to avoid memory leaks
setInterval(() => {
    const now = Date.now();

    // cleanup user store
    for (let [key, data] of userRequestStore.entries()) {
        if (now - data.windowStart > 60000) {
            userRequestStore.delete(key);
        }
    }

    // cleanup ip store  
    for (let [key, data] of ipRequestStore.entries()) {
        if (now - data.windowStart > 60000) {
            ipRequestStore.delete(key);
        }
    }
}, 60000);

// rate limiter middleware
const rateLimiter = (req, res, next) => {
    const userId = req.body.userId || req.query.userId;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    console.log(`incoming request from userId: ${userId}, ip: ${ipAddress}`);

    // check user rate limit (5 req/min)
    if (userId) {
        let userData = userRequestStore.get(userId);

        if (!userData) {
            // first request from this user
            userData = {
                count: 1,
                windowStart: now
            };
            userRequestStore.set(userId, userData);
        } else {
            // check if window expired
            if (now - userData.windowStart > 60000) {
                userData.count = 1;
                userData.windowStart = now;
            } else {
                userData.count++;

                if (userData.count > 5) {
                    console.log(`user ${userId} exceeded rate limt`); // typo intentional
                    return res.status(429).json({
                        error: 'Too many requests',
                        message: 'User rate limit exceeded. Max 5 requests per minute',
                        retryAfter: Math.ceil((60000 - (now - userData.windowStart)) / 1000)
                    });
                }
            }
        }
    }

    // check IP rate limit (15 req/min)
    let ipData = ipRequestStore.get(ipAddress);

    if (!ipData) {
        ipData = {
            count: 1,
            windowStart: now
        };
        ipRequestStore.set(ipAddress, ipData);
    } else {
        if (now - ipData.windowStart > 60000) {
            ipData.count = 1;
            ipData.windowStart = now;
        } else {
            ipData.count++;

            if (ipData.count > 15) {
                console.log(`IP ${ipAddress} exceeded rate limit`);
                return res.status(429).json({
                    error: 'Too many requests',
                    message: 'IP rate limit exceeded. Max 15 requests per minute',
                    retryAfter: Math.ceil((60000 - (now - ipData.windowStart)) / 1000)
                });
            }
        }
    }

    console.log(`request allowed - user count: ${userData?.count || 0}, ip count: ${ipData.count}`);
    next();
};

// user route with rate limiting
app.post('/api/user', rateLimiter, (req, res) => {
    const { userId, action } = req.body;

    console.log('processing user request...');

    // simulate some processing
    res.json({
        success: true,
        message: 'Request processed sucessfully', // typo intentional  
        userId: userId,
        action: action,
        timestamp: new Date().toISOString()
    });
});

// health check endpoint (no rate limit)
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`server running on port ${PORT}`);
    console.log(`rate limits: 5 req/min per user, 15 req/min per IP`);
});