# Rate Limiter Service

A simple backend service that limits API requests based on User ID and IP address.

## Features

- User ID rate limiting: 5 requests per minute
- IP address rate limiting: 20 requests per minute
- Uses Redis for tracking requests
- MongoDB for logging requests

## Requirements

- Node.js
- MongoDB
- Redis

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/rate-limiter
REDIS_HOST=localhost
REDIS_PORT=6379
USER_RATE_LIMIT=5
IP_RATE_LIMIT=20
```

3. Start MongoDB and Redis:
```bash
# start mongodb
mongod

# start redis
redis-server
```

4. Run the server:
```bash
npm run dev
```

## API Endpoints

### GET /health
Check if server is running

### GET /data
Get data (requires userId header)

**Headers:**
- `userId`: your user id (required)

**Example:**
```bash
curl -H "userId: user123" http://localhost:3000/data
```

## Rate Limits

- Each user can make 5 requests per minute
- Each IP can make 20 requests per minute

If you exceed the limit, you'll get a 429 error.

## Testing

Test user limit (run 6 times):
```bash
for i in {1..6}; do
  curl -H "userId: test-user" http://localhost:3000/data
  echo ""
done
```

Test IP limit (run 21 times):
```bash
for i in {1..21}; do
  curl -H "userId: user-$i" http://localhost:3000/data
  echo ""
done
```

## Project Structure

```
src/
├── config/
│   ├── database.ts    # mongodb connection
│   └── redis.ts       # redis connection
├── middleware/
│   └── rateLimiter.ts # rate limiting logic
├── models/
│   └── RequestLog.ts  # request log schema
├── routes/
│   └── data.ts        # api routes
└── server.ts          # main file
```

## How it works

1. Request comes to `/data`
2. Check userId header
3. Check user rate limit in Redis
4. Check IP rate limit in Redis
5. If both OK, allow request
6. If limit exceeded, return 429 error
7. Log request to MongoDB
