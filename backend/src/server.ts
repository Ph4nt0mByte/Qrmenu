import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { authRouter } from './modules/auth/auth.routes';
import { adminRouter } from './modules/admin/admin.routes';
import { merchantRouter } from './modules/merchant/merchant.routes';
import { publicRouter } from './modules/public/public.routes';
import { syncRouter } from './modules/sync/sync.routes';
import { errorHandler, notFound } from './middleware/errorHandler';
import { importAllFromDelivery } from './migrations/importFromDelivery';

const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure the upload directory exists before serving it.
fs.mkdirSync(path.join(env.uploadRoot, 'qr-menu'), { recursive: true });
app.use('/uploads', express.static(env.uploadRoot, { maxAge: '7d' }));

app.get('/api/qr/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.use('/api/qr/auth', authRouter);
app.use('/api/qr/admin', adminRouter);
app.use('/api/qr/merchant', merchantRouter);
app.use('/api/qr/public', publicRouter);
app.use('/api/qr/internal', syncRouter);

// In production the built frontend can be served by Express as well.
const frontendDist = path.resolve(process.cwd(), '..', 'frontend', 'dist');
if (env.isProduction && fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/^(?!\/api|\/uploads).*/, (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use('/api', notFound);
app.use(errorHandler);

const server = app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`[qr-menu] API listening on ${env.publicBaseUrl} (port ${env.port})`);

  if (env.deliveryDatabaseUrl) {
    const runSync = () => {
      importAllFromDelivery().catch((err) => {
        // eslint-disable-next-line no-console
        console.warn('[qr-menu] Periodic delivery import failed:', err);
      });
    };
    runSync();
    setInterval(runSync, 5 * 60 * 1000).unref();
  }
});

function shutdown(signal: string): void {
  // eslint-disable-next-line no-console
  console.log(`[qr-menu] received ${signal}, shutting down`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default app;
