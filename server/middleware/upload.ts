import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { AppError } from '../utils/errors.ts';

export const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
export const POSTERS_DIR = path.resolve(UPLOADS_ROOT, 'posters');

if (!fs.existsSync(POSTERS_DIR)) {
  fs.mkdirSync(POSTERS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, POSTERS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || '.jpg';
    const filename = `poster-${crypto.randomUUID()}${ext}`;
    const resolved = path.resolve(POSTERS_DIR, filename);
    if (!resolved.startsWith(POSTERS_DIR + path.sep)) {
      return cb(new AppError(400, 'INVALID_PATH', 'Invalid upload path'), '');
    }
    cb(null, filename);
  },
});

export const uploadPoster = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      return cb(
        new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP poster images are allowed')
      );
    }
    cb(null, true);
  },
});
