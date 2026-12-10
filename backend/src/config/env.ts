import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();
// Los comandos de npm workspaces se ejecutan desde backend/, mientras que
// esta instalación mantiene su .env en la raíz del repositorio.
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const required = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES || '30d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 120),
  uploadsDir: process.env.UPLOADS_DIR || './uploads',
} as const;

export function validateEnv() {
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length && env.nodeEnv === 'production') {
    throw new Error(`Faltan variables de entorno: ${missing.join(', ')}`);
  }
}
