import { Router } from 'express';
import { authenticateJWT, requireRole } from '../../middleware/auth';
import { asyncHandler } from '../../middleware/errorHandler';
import { upload } from '../../config/upload';
import {
  createCategory,
  createItem,
  deleteCategory,
  deleteItem,
  getRestaurant,
  listCategories,
  listItems,
  reorderCategories,
  reorderItems,
  updateCategory,
  updateItem,
  updateRestaurant,
  uploadImage,
} from './merchant.controller';

export const merchantRouter = Router();

merchantRouter.use(authenticateJWT, requireRole('MERCHANT'));

merchantRouter.get('/restaurant', asyncHandler(getRestaurant));
merchantRouter.patch('/restaurant', asyncHandler(updateRestaurant));
merchantRouter.post('/upload', upload.single('file'), asyncHandler(uploadImage));

// Categories
merchantRouter.get('/categories', asyncHandler(listCategories));
merchantRouter.post('/categories', asyncHandler(createCategory));
merchantRouter.patch('/categories/reorder', asyncHandler(reorderCategories));
merchantRouter.patch('/categories/:categoryId', asyncHandler(updateCategory));
merchantRouter.delete('/categories/:categoryId', asyncHandler(deleteCategory));

// Items
merchantRouter.get('/items', asyncHandler(listItems));
merchantRouter.post('/items', asyncHandler(createItem));
merchantRouter.patch('/items/reorder', asyncHandler(reorderItems));
merchantRouter.patch('/items/:itemId', asyncHandler(updateItem));
merchantRouter.delete('/items/:itemId', asyncHandler(deleteItem));
