import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api.js';
import { formatBytes } from '../../lib/format.js';
import { Button, Modal, Spinner } from '../ui.jsx';
import { DownloadIcon } from '../icons.jsx';
import { NotebookViewer } from './NotebookViewer.jsx';

/**
 * In-app viewer for anything stored in the library.
 *
 * PDFs, images, audio and video stream straight from the API; text, code,
 * notebooks and CSV are decoded and rendered; every other format (Power BI
 * .pbix, Office decks, archives, CAD, models …) gets a details panel with a
 * download button, because no browser can draw them.
 */

const MAX_TEXT_BYTES = 2 * 1024 * 1024;
const MAX_TABLE_ROWS = 500;
const MAX_TABLE_COLS = 40;

/** Minimal RFC-4180 CSV/TSV parser — quoted fields, escaped quotes, CRLF. */
export function parseDelimited(text, delimiter = ',') {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((entry) => entry.some((cell) => String(cell).trim() !== ''));
}

function TablePreview({ text, extension }) {
  const rows = useMemo(() => {
    const delimiter = extension === 'csv' ? ',' : '\t';
    const parsed = parseDelimited(text, delimiter);
    const header = parsed[0] ?? [];
    return {
      header: header.slice(0, MAX_TABLE_COLS),
      body: parsed.slice(1, MAX_TABLE_ROWS + 1).map((row) => row.slice(0, MAX_TABLE_COLS)),
      totalRows: Math.max(0, parsed.length - 1),
      columns: header.length,
    };
  }, [text, extension]);

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold text-muted">
        {rows.totalRows} rows · {rows.columns} columns
        {rows.totalRows > MAX_TABLE_ROWS ? ` · showing the first ${MAX_TABLE_ROWS}` : ''}
      </p>
      <div className="max-h-[62vh] overflow-auto rounded-xl border border-line">
        <table className="min-w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 bg-paper-deep">
            <tr>
              {rows.header.map((cell, index) => (
                <th key={index} className="border-b border-line px-2.5 py-1.5 font-bold whitespace-nowrap text-ink">
                  {cell || `#${index + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.body.map((row, rowIndex) => (
              <tr key={rowIndex} className="even:bg-paper/60">
                {rows.header.map((_, cellIndex) => (
                  <td key={cellIndex} className="border-b border-line-soft px-2.5 py-1 text-ink-soft">
                    {row[cellIndex] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DocumentPreview({ doc, onClose, onDownload }) {
  const [state, setState] = useState({ status: 'idle' });

  useEffect(() => {
    if (!doc) return undefined;

    let cancelled = false;
    let objectUrl = '';
    const mode = doc.preview ?? 'none';
    const path = doc.view_url ?? `/api/documents/${doc.id}/view`;

    setState({ status: 'loading', mode });

    if (mode === 'none') {
      setState({ status: 'ready', mode });
      return undefined;
    }

    (async () => {
      try {
        const blob = await api.documents.blob(path);
        if (cancelled) return;

        if (mode === 'text' || mode === 'notebook' || mode === 'table') {
          const text = await blob.slice(0, MAX_TEXT_BYTES).text();
          if (cancelled) return;
          setState({
            status: 'ready',
            mode,
            text,
            truncated: blob.size > MAX_TEXT_BYTES,
          });
          return;
        }

        const typed = blob.type && blob.type !== 'application/octet-stream' ? blob : new Blob([blob], { type: doc.mime_type ?? '' });
        objectUrl = URL.createObjectURL(typed);
        setState({ status: 'ready', mode, url: objectUrl });
      } catch (error) {
        if (!cancelled) setState({ status: 'error', mode, message: error.message });
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc?.id, doc?.preview]);

  if (!doc) return null;

  return (
    <Modal
      open={Boolean(doc)}
      onClose={onClose}
      size="xl"
      title={doc.title}
      description={[doc.original_name, doc.extension?.toUpperCase(), formatBytes(doc.size_bytes)].filter(Boolean).join(' · ')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="secondary" onClick={() => onDownload?.(doc)}>
            <DownloadIcon size={14} /> Download
          </Button>
        </>
      }
    >
      {state.status === 'loading' ? (
        <div className="flex h-40 items-center justify-center gap-2 text-sm text-muted">
          <Spinner size={16} /> Opening {doc.extension?.toUpperCase() || 'file'}…
        </div>
      ) : state.status === 'error' ? (
        <p className="rounded-xl border border-brick/30 bg-brick-soft p-4 text-sm text-brick">{state.message}</p>
      ) : state.mode === 'pdf' ? (
        <iframe title={doc.title} src={state.url} className="h-[68vh] w-full rounded-xl border border-line bg-paper" />
      ) : state.mode === 'image' ? (
        <div className="flex max-h-[68vh] items-center justify-center overflow-auto rounded-xl border border-line bg-paper p-3">
          <img src={state.url} alt={doc.title} className="max-h-[64vh] max-w-full object-contain" />
        </div>
      ) : state.mode === 'video' ? (
        <video src={state.url} controls className="max-h-[68vh] w-full rounded-xl border border-line bg-black" />
      ) : state.mode === 'audio' ? (
        <div className="rounded-xl border border-line bg-paper p-5">
          <audio src={state.url} controls className="w-full" />
        </div>
      ) : state.mode === 'notebook' ? (
        <div className="max-h-[68vh] overflow-y-auto scroll-slim pr-1">
          <NotebookViewer source={state.text ?? ''} />
        </div>
      ) : state.mode === 'table' ? (
        <TablePreview text={state.text ?? ''} extension={doc.extension} />
      ) : state.mode === 'text' ? (
        <div className="space-y-2">
          {state.truncated ? (
            <p className="text-[11px] font-semibold text-amber">
              Showing the first 2 MB — download the file to read all of it.
            </p>
          ) : null}
          <pre className="max-h-[64vh] overflow-auto scroll-slim rounded-xl border border-line bg-paper p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink-soft">
            {state.text}
          </pre>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-line bg-paper p-5">
          <p className="text-sm font-semibold text-ink">
            No browser can draw a {doc.extension?.toUpperCase() || 'file of this type'} file.
          </p>
          <p className="text-xs leading-relaxed text-muted">
            It is stored safely and can be downloaded any time — open it in its own app (Power BI Desktop for .pbix,
            Excel for .xlsx, PowerPoint for .pptx) or keep it as a backup copy.
          </p>
          <Button variant="secondary" onClick={() => onDownload?.(doc)}>
            <DownloadIcon size={14} /> Download {doc.original_name ?? 'file'}
          </Button>
        </div>
      )}
    </Modal>
  );
}
