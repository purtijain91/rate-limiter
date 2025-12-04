import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, disconnectDB } from './config/database';
import { connectRedis, disconnectRedis } from './config/redis';
import { rateLimiter } from './middleware/rateLimiter';
import dataRoutes from './routes/data';

// load env variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// middleware
app.use(cors());
app.use(express.json());
app.set('trust proxy', true);

// simple request logger
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
});

// health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
    });
});

// apply rate limiter to data routes
app.use('/data', rateLimiter);
app.use('/', dataRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found',
    });
});

// start server
const startServer = async () => {
    try {
        console.log('starting server...\n');

        // connect to mongodb
        await connectDB();

        // connect to redis
        await connectRedis();

        // start express
        app.listen(PORT, () => {
            console.log(`\nserver running on port ${PORT}`);
            console.log(`health check: http://localhost:${PORT}/health`);
            console.log(`data endpoint: http://localhost:${PORT}/data`);
        });
    } catch (error) {
        console.log('failed to start server:', error);
        process.exit(1);
    }
};

// handle shutdown
process.on('SIGINT', async () => {
    console.log('\nshutting down...');
    await disconnectDB();
    await disconnectRedis();
    process.exit(0);
});

// start
startServer();
