import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import sharp from 'sharp';
import { env } from './env';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadBytes },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Only JPEG, PNG and WebP images are allowed'));
      return;
    }
    cb(null, true);
  },
});

function sanitizeSubfolder(subfolder: string): string {
  const safe = subfolder.replace(/[^a-zA-Z0-9_-]/g, '');
  return safe.length > 0 ? safe : 'general';
}

/**
 * Processes an image buffer with sharp (resize + WebP) and writes it to disk
 * under <UPLOAD_ROOT>/qr-menu/<subfolder>/<uuid>.webp.
 * Returns the public URL, e.g. /uploads/qr-menu/items/<uuid>.webp.
 */
export async function processAndSaveImage(
  buffer: Buffer,
  subfolder = 'general',
): Promise<string> {
  const folder = sanitizeSubfolder(subfolder);
  const targetDir = path.join(env.uploadRoot, 'qr-menu', folder);
  await fs.promises.mkdir(targetDir, { recursive: true });

  const filename = `${crypto.randomUUID()}.webp`;
  const targetPath = path.join(targetDir, filename);

  await sharp(buffer)
    .rotate()
    .resize({ width: 800, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(targetPath);

  return `/uploads/qr-menu/${folder}/${filename}`;
}
