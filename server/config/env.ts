import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

// Ephemeral fallbacks keep local development and tests runnable without hardcoded secrets.
// Production deployments must supply persistent JWT_SECRET and QR_HMAC_SECRET env vars.
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralQrSecret = crypto.randomBytes(32).toString('hex');

const rawJwtSecret = process.env.JWT_SECRET?.trim() || '';
const rawQrSecret = process.env.QR_HMAC_SECRET?.trim() || '';

function parseCsvOrigins(value?: string): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 3000),
  DATABASE_URL: process.env.DATABASE_URL?.trim() || 'file:./dev.db',
  ALLOW_SQLITE_IN_PRODUCTION: process.env.ALLOW_SQLITE_IN_PRODUCTION === 'true',
  JWT_SECRET: rawJwtSecret.length >= 16 ? rawJwtSecret : ephemeralJwtSecret,
  HAS_PERSISTENT_JWT_SECRET: rawJwtSecret.length >= 16,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  QR_HMAC_SECRET: rawQrSecret.length >= 16 ? rawQrSecret : ephemeralQrSecret,
  HAS_PERSISTENT_QR_SECRET: rawQrSecret.length >= 16,
  APP_URL: process.env.APP_URL?.trim() || 'http://localhost:3000',
  FRONTEND_URL: process.env.FRONTEND_URL?.trim() || '',
  CORS_ORIGINS: [
    ...parseCsvOrigins(process.env.CORS_ORIGINS),
    ...parseCsvOrigins(process.env.FRONTEND_URL),
  ],
  UPLOAD_DIR: process.env.UPLOAD_DIR?.trim()
    ? path.resolve(process.env.UPLOAD_DIR.trim())
    : path.resolve(process.cwd(), 'uploads'),
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY?.trim() || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET?.trim() || '',
};

export function validateProductionEnv(): void {
  if (env.NODE_ENV !== 'production') return;

  const missing: string[] = [];
  if (!env.HAS_PERSISTENT_JWT_SECRET) {
    missing.push('JWT_SECRET (minimum 16 characters)');
  }
  if (!env.HAS_PERSISTENT_QR_SECRET) {
    missing.push('QR_HMAC_SECRET (minimum 16 characters)');
  }
  if (!process.env.DATABASE_URL?.trim()) {
    missing.push('DATABASE_URL');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required production environment variable(s): ${missing.join(', ')}. Refusing to start with insecure defaults.`
    );
  }

  if (env.DATABASE_URL.startsWith('file:') && !env.ALLOW_SQLITE_IN_PRODUCTION) {
    throw new Error(
      'SQLite DATABASE_URL ("file:...") is disabled in production by default because local disks on PaaS hosts are ephemeral. Configure PostgreSQL DATABASE_URL (with prisma/schema.postgresql.prisma) or set ALLOW_SQLITE_IN_PRODUCTION=true if using a persistent volume.'
    );
  }
}

