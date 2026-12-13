import { Router } from 'express';
import { upload } from '../../config/upload';
import { authenticateJWT, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../middleware/errorHandler';
import {
  approveSyncQueueItem,
  createRestaurant,
  deleteRestaurant,
  listRestaurants,
  listSyncQueue,
  rejectSyncQueueItem,
  updateRestaurant,
  uploadAdminLogo,
} from './admin.controller';

export const adminRouter = Router();

adminRouter.use(authenticateJWT, requireRole('SUPER_ADMIN'));

adminRouter.post('/upload', upload.single('file'), asyncHandler(uploadAdminLogo));
adminRouter.get('/restaurants', asyncHandler(listRestaurants));
adminRouter.post('/restaurants', asyncHandler(createRestaurant));
adminRouter.patch('/restaurants/:id', asyncHandler(updateRestaurant));
adminRouter.delete('/restaurants/:id', asyncHandler(deleteRestaurant));
adminRouter.get('/sync-queue', asyncHandler(listSyncQueue));
adminRouter.post('/sync-queue/:id/approve', asyncHandler(approveSyncQueueItem));
adminRouter.post('/sync-queue/:id/reject', asyncHandler(rejectSyncQueueItem));
