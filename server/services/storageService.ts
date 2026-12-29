import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env.ts';
import { AppError } from '../utils/errors.ts';

export const UPLOADS_ROOT = env.UPLOAD_DIR;
export const POSTERS_DIR = path.resolve(UPLOADS_ROOT, 'posters');

interface VerifiedImageInfo {
  ext: '.jpg' | '.png' | '.webp';
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
}

export function validateImageMagicBytes(buffer: Buffer): VerifiedImageInfo {
  if (!buffer || buffer.length < 12) {
    throw new AppError(400, 'INVALID_IMAGE_CONTENT', 'Uploaded file is empty or corrupted.');
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }

  throw new AppError(
    400,
    'INVALID_IMAGE_CONTENT',
    'File contents do not match a valid JPEG, PNG, or WebP image.'
  );
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
  );
}

async function uploadToCloudinary(buffer: Buffer, mime: string, ext: string): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'campusconnect/posters';
  const toSign = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
  const signature = crypto.createHash('sha1').update(toSign).digest('hex');

  const form = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mime });
  form.append('file', blob, `poster-${crypto.randomUUID()}${ext}`);
  form.append('api_key', env.CLOUDINARY_API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    env.CLOUDINARY_CLOUD_NAME
  )}/image/upload`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(15000),
  });

  const payload = (await response.json().catch(() => null)) as {
    secure_url?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !payload?.secure_url) {
    throw new AppError(
      502,
      'STORAGE_UPLOAD_FAILED',
      payload?.error?.message || 'Unable to upload poster image to external media storage.'
    );
  }

  return payload.secure_url;
}

export async function savePosterImage(buffer: Buffer): Promise<{
  posterUrl: string;
  storage: 'cloudinary' | 'local';
}> {
  const verified = validateImageMagicBytes(buffer);

  if (isCloudinaryConfigured()) {
    const posterUrl = await uploadToCloudinary(buffer, verified.mime, verified.ext);
    return { posterUrl, storage: 'cloudinary' };
  }

  await fs.mkdir(POSTERS_DIR, { recursive: true });
  const filename = `poster-${crypto.randomUUID()}${verified.ext}`;
  const resolved = path.resolve(POSTERS_DIR, filename);

  if (!resolved.startsWith(POSTERS_DIR + path.sep)) {
    throw new AppError(400, 'INVALID_PATH', 'Invalid upload path.');
  }

  await fs.writeFile(resolved, buffer);
  return { posterUrl: `/uploads/posters/${filename}`, storage: 'local' };
}
