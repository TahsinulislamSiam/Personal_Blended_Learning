/** How each stored file kind is labelled and coloured across the app. */

export const KIND_META = {
  PDF: { label: 'PDF', tone: 'brick', glyph: 'PDF' },
  SLIDES: { label: 'Slides', tone: 'amber', glyph: 'PPT' },
  DOC: { label: 'Document', tone: 'sky', glyph: 'DOC' },
  TEXT: { label: 'Text', tone: 'sky', glyph: 'TXT' },
  SHEET: { label: 'Sheet', tone: 'sage', glyph: 'XLS' },
  IMAGE: { label: 'Image', tone: 'fern', glyph: 'IMG' },
  ARCHIVE: { label: 'Archive', tone: 'muted', glyph: 'ZIP' },
  BOOK: { label: 'E-book', tone: 'amber', glyph: 'EPUB' },
  OTHER: { label: 'File', tone: 'muted', glyph: 'FILE' },
};

export function kindMeta(kind) {
  return KIND_META[kind] ?? KIND_META.OTHER;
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
  { value: 'SLIDES', label: 'Slides' },
  { value: 'DOC', label: 'Documents' },
  { value: 'SHEET', label: 'Sheets' },
  { value: 'TEXT', label: 'Text' },
  { value: 'IMAGE', label: 'Images' },
  { value: 'ARCHIVE', label: 'Archives' },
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

export const ACCEPT_ATTRIBUTE =
  '.pdf,.doc,.docx,.odt,.rtf,.txt,.md,.tex,.ppt,.pptx,.odp,.key,.xls,.xlsx,.ods,.csv,.png,.jpg,.jpeg,.webp,.gif,.svg,.zip,.epub,.mobi';
