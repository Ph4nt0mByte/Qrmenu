import { Router } from 'express';
import { authenticateJWT } from '../../middleware/auth';
import { asyncHandler } from '../../middleware/errorHandler';
import { login, me } from './auth.controller';

export const authRouter = Router();

authRouter.post('/login', asyncHandler(login));
authRouter.get('/me', authenticateJWT, asyncHandler(me));
