import { api } from './api.js';

/** File kinds a browser can render in a tab. Everything else downloads. */
const INLINE = new Set(['PDF', 'IMAGE', 'TEXT']);

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename || 'document';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Open a document. PDFs, images and text open in a new tab; slides, sheets and
 * archives are downloaded, because no browser can display them.
 */
export async function openDocument(doc) {
  const blob = await api.documents.blob(doc.view_url ?? `/api/documents/${doc.id}/view`);
  if (INLINE.has(doc.kind)) {
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, '_blank', 'noopener');
    if (!opened) saveBlob(blob, doc.original_name ?? doc.title);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return INLINE.has(doc.kind) ? 'opened' : 'downloaded';
  }
  saveBlob(blob, doc.original_name ?? doc.title);
  return 'downloaded';
}

export async function downloadDocument(doc) {
  const blob = await api.documents.blob(doc.download_url ?? `/api/documents/${doc.id}/download`);
  saveBlob(blob, doc.original_name ?? doc.title);
}
