import { useMemo } from 'react';
import { renderMarkdown } from '../../lib/markdown.js';

/**
 * Renders a Jupyter notebook (.ipynb) — nbformat 4 and the older nbformat 3 —
 * as markdown and code cells with their saved outputs. Nothing is executed.
 */

function asText(value) {
  if (Array.isArray(value)) return value.join('');
  return typeof value === 'string' ? value : '';
}

/** Strip anything that could run script from a saved HTML output. */
function sanitizeHtml(html) {
  return String(html)
    .replace(/<\s*(script|iframe|object|embed|link|meta|style)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|link|meta)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|src)\s*=\s*(["']?)\s*javascript:[^"'>\s]*\2/gi, ' $1="#"');
}

/** Pull text, images and errors out of one notebook output. */
function normaliseOutput(output = {}) {
  const type = output.output_type ?? output.outputType ?? '';

  if (type === 'stream') {
    return [{ kind: 'stream', name: output.name ?? 'stdout', text: asText(output.text) }];
  }

  if (type === 'error' || type === 'pyerr') {
    const traceback = Array.isArray(output.traceback) ? output.traceback.join('\n') : '';
    const headline = [output.ename, output.evalue].filter(Boolean).join(': ');
    return [{ kind: 'error', text: traceback.replace(/\u001b\[[0-9;]*m/g, '') || headline || 'Error' }];
  }

  // execute_result / display_data / pyout
  const data = output.data ?? {};
  const blocks = [];

  const png = asText(data['image/png']).replace(/\s+/g, '');
  const jpeg = asText(data['image/jpeg']).replace(/\s+/g, '');
  if (png) blocks.push({ kind: 'image', src: `data:image/png;base64,${png}` });
  else if (jpeg) blocks.push({ kind: 'image', src: `data:image/jpeg;base64,${jpeg}` });

  if (typeof data['image/svg+xml'] === 'string' && data['image/svg+xml'].trim()) {
    blocks.push({ kind: 'html', html: data['image/svg+xml'] });
  }

  const html = asText(data['text/html']);
  if (html.trim()) blocks.push({ kind: 'html', html });

  const latex = asText(data['text/latex']);
  if (!html.trim() && latex.trim()) blocks.push({ kind: 'text', text: latex });

  const plain = asText(data['text/plain']);
  if (!png && !jpeg && !html.trim() && plain) blocks.push({ kind: 'text', text: plain });
  else if (plain && !html.trim() && !png && !jpeg) blocks.push({ kind: 'text', text: plain });

  // nbformat 3 keeps plain text at the top level of the output
  const legacyText = typeof output.text === 'string' ? output.text : asText(output.text);
  if (!blocks.length && legacyText) blocks.push({ kind: 'text', text: legacyText });
  if (typeof output.png === 'string' && output.png) {
    blocks.push({ kind: 'image', src: `data:image/png;base64,${output.png.replace(/\s+/g, '')}` });
  }

  return blocks.length ? blocks : [{ kind: 'text', text: '' }];
}

export function parseNotebook(source) {
  let notebook;
  try {
    notebook = JSON.parse(source);
  } catch {
    return { error: 'This notebook file is not valid JSON, so it cannot be shown as cells.' };
  }

  const language =
    notebook?.metadata?.language_info?.name ??
    notebook?.metadata?.kernelspec?.language ??
    notebook?.metadata?.language ??
    'python';

  const rawCells = Array.isArray(notebook?.cells)
    ? notebook.cells
    : Array.isArray(notebook?.worksheets)
      ? notebook.worksheets.flatMap((sheet) => sheet?.cells ?? [])
      : [];

  const cells = rawCells.map((cell) => {
    const rawType = cell?.cell_type ?? cell?.cellType ?? 'code';
    const type = rawType === 'heading' ? 'heading' : rawType === 'markdown' ? 'markdown' : rawType === 'raw' ? 'raw' : 'code';
    const body = type === 'code' ? asText(cell?.source ?? cell?.input) : asText(cell?.source);
    const outputs = type === 'code' && Array.isArray(cell?.outputs) ? cell.outputs.flatMap(normaliseOutput) : [];

    return {
      type,
      level: Number(cell?.level ?? 1),
      executionCount: cell?.execution_count ?? cell?.prompt_number ?? null,
      source: body,
      outputs,
    };
  });

  return {
    language,
    nbformat: notebook?.nbformat ?? null,
    cells,
  };
}

function Output({ block }) {
  if (block.kind === 'image') {
    return <img src={block.src} alt="Notebook output" className="max-w-full rounded-lg" />;
  }
  if (block.kind === 'html') {
    return (
      <div
        className="notebook-html overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(block.html) }}
      />
    );
  }
  if (block.kind === 'error') {
    return (
      <pre className="notebook-out notebook-error-print overflow-x-auto rounded-lg bg-brick-soft p-3 text-xs text-brick">
        {block.text}
      </pre>
    );
  }
  return (
    <pre className="notebook-out overflow-x-auto whitespace-pre-wrap rounded-lg bg-paper-deep p-3 text-xs text-ink-soft">
      {block.text}
    </pre>
  );
}

export function NotebookViewer({ source }) {
  const parsed = useMemo(() => parseNotebook(source), [source]);

  if (parsed.error) {
    return (
      <div className="rounded-xl border border-line bg-paper p-4">
        <p className="text-sm text-brick">{parsed.error}</p>
      </div>
    );
  }

  const codeCells = parsed.cells.filter((cell) => cell.type === 'code').length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
        <span className="rounded-full border border-line bg-paper px-2 py-0.5">
          Jupyter · {parsed.cells.length} cells
        </span>
        <span className="rounded-full border border-line bg-paper px-2 py-0.5">{codeCells} code</span>
        <span className="rounded-full border border-line bg-paper px-2 py-0.5">{parsed.language}</span>
        {parsed.nbformat ? (
          <span className="rounded-full border border-line bg-paper px-2 py-0.5">nbformat {parsed.nbformat}</span>
        ) : null}
      </div>

      {parsed.cells.map((cell, index) => (
        <section
          key={index}
          className={
            cell.type === 'code'
              ? 'overflow-hidden rounded-xl border border-line bg-surface'
              : 'rounded-xl border border-line-soft bg-paper px-4 py-3'
          }
        >
          {cell.type === 'code' ? (
            <>
              <div className="flex items-center justify-between border-b border-line-soft bg-paper-deep/60 px-3 py-1.5">
                <span className="font-mono text-[10px] font-bold tracking-wider text-muted uppercase">
                  In [{cell.executionCount ?? ' '}]
                </span>
                <span className="font-mono text-[10px] text-faint">{parsed.language}</span>
              </div>
              <pre className="overflow-x-auto px-3 py-2.5 font-mono text-xs leading-relaxed text-ink">
                <code>{cell.source || ''}</code>
              </pre>
              {cell.outputs.length ? (
                <div className="space-y-2 border-t border-line-soft bg-surface px-3 py-2.5">
                  {cell.outputs.map((block, blockIndex) =>
                    block.text === '' && block.kind === 'text' ? null : (
                      <Output key={blockIndex} block={block} />
                    ),
                  )}
                </div>
              ) : null}
            </>
          ) : cell.type === 'markdown' || cell.type === 'heading' ? (
            <div
              className="notebook-md text-sm text-ink-soft"
              dangerouslySetInnerHTML={{
                __html: renderMarkdown(
                  cell.type === 'heading' ? `${'#'.repeat(Math.min(6, cell.level || 1))} ${cell.source}` : cell.source,
                ),
              }}
            />
          ) : (
            <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs text-muted">{cell.source}</pre>
          )}
        </section>
      ))}
    </div>
  );
}
