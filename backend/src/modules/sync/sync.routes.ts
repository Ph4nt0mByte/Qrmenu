import { NextFunction, Request, Response, Router } from 'express';
import { env } from '../../config/env';
import { asyncHandler } from '../../middleware/errorHandler';
import { syncFromDelivery } from './sync.controller';
import {
  approveSyncQueueItem,
  listSyncQueue,
  rejectSyncQueueItem,
} from '../admin/admin.controller';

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
syncRouter.get('/sync-queue', requireInternalKey, asyncHandler(listSyncQueue));
syncRouter.post('/sync-queue/:id/approve', requireInternalKey, asyncHandler(approveSyncQueueItem));
syncRouter.post('/sync-queue/:id/reject', requireInternalKey, asyncHandler(rejectSyncQueueItem));
