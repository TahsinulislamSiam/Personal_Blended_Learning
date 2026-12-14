import { api } from './api.js';

/**
 * Opening files.
 *
 * The API tells us what the browser can render (`preview`): pdf, image, audio,
 * video, text, notebook, table — or `none` for formats such as Power BI .pbix,
 * Office decks, archives, CAD drawings and model weights, which download.
 */

export function previewMode(doc) {
  return doc?.preview ?? 'none';
}

export function canPreview(doc) {
  return previewMode(doc) !== 'none';
}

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

/** Last-resort external open: the file in its own browser tab. */
export async function openDocumentInTab(doc) {
  const blob = await api.documents.blob(doc.view_url ?? `/api/documents/${doc.id}/view`);
  const url = URL.createObjectURL(blob);
  const opened = window.open(url, '_blank', 'noopener');
  if (!opened) saveBlob(blob, doc.original_name ?? doc.title);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return opened ? 'opened' : 'downloaded';
}

export async function downloadDocument(doc) {
  const blob = await api.documents.blob(doc.download_url ?? `/api/documents/${doc.id}/download`);
  saveBlob(blob, doc.original_name ?? doc.title);
}

/** Certificates behave the same way: previewable proof files open, others download. */
export async function openCertificate(cert) {
  if (!cert.file) return 'none';
  const blob = await api.certifications.blob(cert.file.view_url);
  if ((cert.file.preview ?? 'none') !== 'none') {
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, '_blank', 'noopener');
    if (!opened) saveBlob(blob, cert.file.original_name ?? cert.title);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return opened ? 'opened' : 'downloaded';
  }
  saveBlob(blob, cert.file.original_name ?? cert.title);
  return 'downloaded';
}

export async function downloadCertificate(cert) {
  if (!cert.file) return;
  const blob = await api.certifications.blob(cert.file.download_url);
  saveBlob(blob, cert.file.original_name ?? cert.title);
}
