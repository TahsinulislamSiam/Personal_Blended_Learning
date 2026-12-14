/** How each stored file kind is labelled and coloured across the app. */

export const KIND_META = {
  PDF: { label: 'PDF', tone: 'brick', glyph: 'PDF' },
  DOC: { label: 'Document', tone: 'sky', glyph: 'DOC' },
  TEXT: { label: 'Text', tone: 'sky', glyph: 'TXT' },
  CODE: { label: 'Code', tone: 'sky', glyph: '</>' },
  NOTEBOOK: { label: 'Notebook', tone: 'amber', glyph: 'IPY' },
  SLIDES: { label: 'Slides', tone: 'amber', glyph: 'PPT' },
  SHEET: { label: 'Sheet', tone: 'sage', glyph: 'XLS' },
  DATA: { label: 'Data', tone: 'sage', glyph: 'DAT' },
  REPORT: { label: 'Report', tone: 'amber', glyph: 'BI' },
  IMAGE: { label: 'Image', tone: 'fern', glyph: 'IMG' },
  AUDIO: { label: 'Audio', tone: 'fern', glyph: 'WAV' },
  VIDEO: { label: 'Video', tone: 'fern', glyph: 'MP4' },
  ARCHIVE: { label: 'Archive', tone: 'muted', glyph: 'ZIP' },
  BOOK: { label: 'E-book', tone: 'amber', glyph: 'EPUB' },
  MODEL: { label: 'Model', tone: 'muted', glyph: 'ML' },
  DESIGN: { label: 'Design', tone: 'fern', glyph: 'AI' },
  CAD: { label: 'CAD', tone: 'sage', glyph: '3D' },
  FONT: { label: 'Font', tone: 'muted', glyph: 'Aa' },
  EXEC: { label: 'Program', tone: 'muted', glyph: 'EXE' },
  OTHER: { label: 'File', tone: 'muted', glyph: null },
};

/**
 * Badge metadata for a file. Unknown kinds still get a badge, labelled with the
 * file's own extension, so nothing in the library ever looks "unsupported".
 */
export function kindMeta(kind, extension = '') {
  const meta = KIND_META[kind] ?? KIND_META.OTHER;
  const fromExt = String(extension ?? '')
    .replace(/[^a-z0-9+]/gi, '')
    .toUpperCase()
    .slice(0, 4);
  return { ...meta, glyph: meta.glyph ?? (fromExt || 'FILE') };
}

/** Chip classes per tone (kept explicit so Tailwind can see the classes). */
export const TONE_CHIP = {
  brick: 'border-brick/25 bg-brick-soft text-brick',
  amber: 'border-amber/25 bg-amber-soft text-amber',
  sage: 'border-sage/25 bg-sage-soft text-sage',
  sky: 'border-sky/25 bg-sky-soft text-sky',
  fern: 'border-fern-300/60 bg-fern-100 text-fern-600',
  muted: 'border-line bg-paper-deep text-muted',
};

export const TONE_BLOCK = {
  brick: 'bg-brick-soft text-brick',
  amber: 'bg-amber-soft text-amber',
  sage: 'bg-sage-soft text-sage',
  sky: 'bg-sky-soft text-sky',
  fern: 'bg-fern-100 text-fern-600',
  muted: 'bg-paper-deep text-muted',
};

export const KIND_FILTERS = [
  { value: 'ALL', label: 'Everything' },
  { value: 'PDF', label: 'PDFs' },
  { value: 'DOC', label: 'Documents' },
  { value: 'SLIDES', label: 'Slides' },
  { value: 'SHEET', label: 'Sheets' },
  { value: 'TEXT', label: 'Text' },
  { value: 'CODE', label: 'Code' },
  { value: 'NOTEBOOK', label: 'Notebooks' },
  { value: 'DATA', label: 'Data' },
  { value: 'REPORT', label: 'BI reports' },
  { value: 'IMAGE', label: 'Images' },
  { value: 'AUDIO', label: 'Audio' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'BOOK', label: 'E-books' },
  { value: 'MODEL', label: 'Models' },
  { value: 'CAD', label: 'CAD / 3D' },
  { value: 'DESIGN', label: 'Design' },
  { value: 'ARCHIVE', label: 'Archives' },
  { value: 'EXEC', label: 'Programs' },
  { value: 'OTHER', label: 'Other' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Title A–Z' },
  { value: 'largest', label: 'Largest first' },
];

export const REMINDER_OPTIONS = [
  { value: null, label: 'No reminder' },
  { value: 0, label: 'At the start' },
  { value: 10, label: '10 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
];
