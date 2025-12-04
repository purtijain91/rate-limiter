import { Router, Request, Response } from 'express';

const router = Router();

// GET /data endpoint
router.get('/data', (req: Request, res: Response) => {
    const userId = req.headers['userid'];

    console.log(`sending data to user: ${userId}`);

    res.json({
        success: true,
        message: 'Data retrieved successfully',
        data: {
            userId: userId,
            timestamp: new Date().toISOString(),
            content: 'This is your requested data',
        },
    });
});

export default router;
