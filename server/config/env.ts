import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral fallbacks keep local development runnable without hardcoded secrets,
// while production deployments should supply persistent JWT_SECRET and QR_HMAC_SECRET env vars.
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralQrSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 3000),
  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',
  JWT_SECRET: process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET
    : ephemeralJwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  QR_HMAC_SECRET: process.env.QR_HMAC_SECRET && process.env.QR_HMAC_SECRET.trim().length >= 16
    ? process.env.QR_HMAC_SECRET
    : ephemeralQrSecret,
  APP_URL: process.env.APP_URL || 'http://localhost:3000',
};
