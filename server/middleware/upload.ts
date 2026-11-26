import multer from 'multer';
import { POSTERS_DIR, UPLOADS_ROOT } from '../services/storageService.ts';
import { AppError } from '../utils/errors.ts';

export { POSTERS_DIR, UPLOADS_ROOT };

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadPoster = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP poster images are allowed')
      );
    }
    cb(null, true);
  },
});

