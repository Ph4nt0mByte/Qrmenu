import { Router } from 'express';
import { asyncHandler } from '../../middleware/errorHandler';
import { getPublicMenu } from './public.controller';

export const publicRouter = Router();

publicRouter.get('/menu/:slug', asyncHandler(getPublicMenu));
