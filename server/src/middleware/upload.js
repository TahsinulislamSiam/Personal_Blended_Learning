import crypto from 'node:crypto';
import multer from 'multer';
import { config } from '../config.js';
import { extensionOf, kindOf, mimeTypeFor } from '../lib/fileKinds.js';

/**
 * Uploads land on local disk under a random name; the original name, size and
 * type are kept in the database.
 *
 * Any file is accepted — there is no extension whitelist. The kind tables only
 * decide how a file is labelled and whether the browser can preview it.
 */

export { KIND_BY_EXTENSION, kindOf, extensionOf, mimeTypeFor } from '../lib/fileKinds.js';

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, config.uploadDir);
  },
  filename(req, file, cb) {
    const ext = extensionOf(file.originalname).replace(/[^a-z0-9]{1,8}/g, '');
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, ext ? `${unique}.${ext}` : unique);
  },
});

/** Browsers sometimes hand multer a latin1-mangled UTF-8 name. */
export function cleanOriginalName(name) {
  const raw = String(name ?? 'file');
  const decoded = Buffer.from(raw, 'latin1').toString('utf8');
  return (decoded.includes('\uFFFD') ? raw : decoded).slice(0, 180);
}

function fileFilter(req, file, cb) {
  const name = cleanOriginalName(file.originalname);
  if (!name.trim()) {
    const error = new Error('That file has no name.');
    error.status = 400;
    error.code = 'BAD_FILE_NAME';
    return cb(error);
  }
  return cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.maxUploadBytes, files: 1 },
});
