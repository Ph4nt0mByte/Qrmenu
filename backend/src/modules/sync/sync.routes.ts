import { NextFunction, Request, Response, Router } from 'express';
import { env } from '../../config/env';
import { asyncHandler } from '../../middleware/errorHandler';
import { syncFromDelivery } from './sync.controller';

function requireInternalKey(req: Request, res: Response, next: NextFunction): void {
  const key = req.header('X-Internal-Key');
  if (!key || key !== env.internalApiKey) {
    res.status(403).json({ error: 'Invalid internal API key' });
    return;
  }
  next();
}

export const syncRouter = Router();

syncRouter.post('/sync-from-delivery', requireInternalKey, asyncHandler(syncFromDelivery));
