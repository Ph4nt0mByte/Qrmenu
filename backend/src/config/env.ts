import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: int(process.env.PORT, 4000),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL ?? 'http://localhost:4000').replace(/\/+$/, ''),
  databaseUrl: process.env.DATABASE_URL ?? '',
  deliveryDatabaseUrl: process.env.DELIVERY_DATABASE_URL ?? '',
  pg: {
    host: process.env.PGHOST ?? 'localhost',
    port: int(process.env.PGPORT, 5432),
    user: process.env.PGUSER ?? 'postgres',
    password: process.env.PGPASSWORD ?? 'postgres',
    database: process.env.PGDATABASE ?? 'qr_menu',
  },
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  admin: {
    name: process.env.ADMIN_NAME ?? 'Super Admin',
    email: process.env.ADMIN_EMAIL ?? 'admin@qrmenu.local',
    password: process.env.ADMIN_PASSWORD ?? 'Admin@12345',
  },
  internalApiKey: process.env.INTERNAL_API_KEY ?? 'change-me-internal-key',
  uploadRoot: path.resolve(process.cwd(), process.env.UPLOAD_ROOT ?? './uploads'),
  maxUploadBytes: int(process.env.MAX_UPLOAD_BYTES, 5 * 1024 * 1024),
  isProduction: (process.env.NODE_ENV ?? 'development') === 'production',
};

export type Env = typeof env;
