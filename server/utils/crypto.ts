import crypto from 'crypto';
import { env } from '../config/env.ts';

export function generateOpaqueTicketCode(): string {
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `CC-${random.slice(0, 4)}-${random.slice(4, 8)}`;
}

export function generateCertificateCode(): string {
  const random = crypto.randomBytes(5).toString('hex').toUpperCase();
  return `CERT-${new Date().getFullYear()}-${random}`;
}

export function createQrPayload(ticketCode: string, eventId: string): string {
  const nonce = crypto.randomBytes(6).toString('hex');
  const data = `${ticketCode}.${eventId}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', env.QR_HMAC_SECRET)
    .update(data)
    .digest('hex')
    .slice(0, 20);
  // Contains zero student PII; verified strictly on backend against DB + HMAC
  return `CC1:${data}.${sig}`;
}

export function verifyQrPayloadFormat(qrToken: string): {
  validFormat: boolean;
  ticketCode?: string;
  eventId?: string;
} {
  if (!qrToken || typeof qrToken !== 'string') {
    return { validFormat: false };
  }
  const trimmed = qrToken.trim();
  if (!trimmed.startsWith('CC1:')) {
    return { validFormat: false };
  }
  const body = trimmed.slice(4);
  const parts = body.split('.');
  if (parts.length !== 4) {
    return { validFormat: false };
  }
  const [ticketCode, eventId, nonce, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', env.QR_HMAC_SECRET)
    .update(`${ticketCode}.${eventId}.${nonce}`)
    .digest('hex')
    .slice(0, 20);

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { validFormat: false };
  }
  return { validFormat: true, ticketCode, eventId };
}

export function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'item'}-${suffix}`;
}
