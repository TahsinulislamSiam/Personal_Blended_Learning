import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { config } from '../config.js';

/**
 * Uploads land on local disk under a random name; the original name, size and
 * type are kept in the database. Only document-ish files are accepted.
 */

export const ALLOWED_EXTENSIONS = [
  // documents
  'pdf', 'doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'tex',
  // slides & sheets
  'ppt', 'pptx', 'odp', 'key', 'xls', 'xlsx', 'ods', 'csv',
  // images & archives
  'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'zip',
  // e-books
  'epub', 'mobi',
];

/** How the client should label and preview a file. */
export const KIND_BY_EXTENSION = {
  pdf: 'PDF',
  doc: 'DOC', docx: 'DOC', odt: 'DOC', rtf: 'DOC', txt: 'TEXT', md: 'TEXT', tex: 'TEXT',
  ppt: 'SLIDES', pptx: 'SLIDES', odp: 'SLIDES', key: 'SLIDES',
  xls: 'SHEET', xlsx: 'SHEET', ods: 'SHEET', csv: 'SHEET',
  png: 'IMAGE', jpg: 'IMAGE', jpeg: 'IMAGE', webp: 'IMAGE', gif: 'IMAGE', svg: 'IMAGE',
  zip: 'ARCHIVE',
  epub: 'BOOK', mobi: 'BOOK',
};

export function extensionOf(filename) {
  return path.extname(filename ?? '').replace('.', '').toLowerCase();
}

export function kindOf(filename) {
  return KIND_BY_EXTENSION[extensionOf(filename)] ?? 'OTHER';
}

/** Browsers sometimes hand multer a latin1-mangled UTF-8 name. */
export function cleanOriginalName(name) {
  const raw = String(name ?? 'file');
  const decoded = Buffer.from(raw, 'latin1').toString('utf8');
  return (decoded.includes('\uFFFD') ? raw : decoded).slice(0, 180);
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, config.uploadDir);
  },
  filename(req, file, cb) {
    const ext = extensionOf(file.originalname);
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, ext ? `${unique}.${ext}` : unique);
  },
});

function fileFilter(req, file, cb) {
  const ext = extensionOf(file.originalname);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    const error = new Error(`.${ext || '???'} files are not supported.`);
    error.status = 415;
    error.code = 'UNSUPPORTED_TYPE';
    return cb(error);
  }
  return cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.maxUploadBytes, files: 1 },
});
