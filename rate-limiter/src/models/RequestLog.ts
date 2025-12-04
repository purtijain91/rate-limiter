import mongoose from 'mongoose';

// schema for logging requests
const requestLogSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
    },
    ipAddress: {
        type: String,
        required: true,
    },
    endpoint: String,
    method: String,
    statusCode: Number,
    blocked: {
        type: Boolean,
        default: false,
    },
    blockReason: String,
    timestamp: {
        type: Date,
        default: Date.now,
    },
});

export const RequestLog = mongoose.model('RequestLog', requestLogSchema);
