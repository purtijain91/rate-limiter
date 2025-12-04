import mongoose from 'mongoose';

// connect to mongodb
export const connectDB = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/rate-limiter';

        console.log('connecting to mongodb...');
        await mongoose.connect(mongoUri);

        console.log('mongodb connected successfully!');
    } catch (error) {
        console.log('mongodb connection failed:', error);
        console.log('trying again in 5 seconds...');
        setTimeout(connectDB, 5000);
    }
};

// close connection
export const disconnectDB = async () => {
    try {
        await mongoose.connection.close();
        console.log('mongodb disconnected');
    } catch (error) {
        console.log('error closing mongodb:', error);
    }
};
