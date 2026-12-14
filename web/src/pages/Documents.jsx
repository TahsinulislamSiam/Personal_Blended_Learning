import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  Button,
  Card,
  CardHeader,
  Chip,
  EmptyState,
  Field,
  IconButton,
  Input,
  KindBadge,
  Modal,
  Select,
  Spinner,
  Textarea,
} from '../components/ui.jsx';
import {
  AlertIcon,
  BookIcon,
  DownloadIcon,
  EditIcon,
  ExternalIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from '../components/icons.jsx';
import { KIND_FILTERS, SORT_OPTIONS } from '../lib/constants.js';
import { cx, formatBytes, relativeTime } from '../lib/format.js';
import { LibraryEmptyArt } from '../components/illustrations.jsx';
import { canPreview, downloadDocument } from '../lib/files.js';
import { DocumentPreview } from '../components/preview/DocumentPreview.jsx';

const EMPTY_FORM = { title: '', subject: '', tags: '', description: '' };

export function Documents() {
  const toast = useToast();
  const fileRef = useRef(null);

  const [items, setItems] = useState([]);
  const [library, setLibrary] = useState({ documents: 0, storage_bytes: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('ALL');
  const [sort, setSort] = useState('newest');

  const [file, setFile] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [previewing, setPreviewing] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // Debounce typing so every keystroke does not hit the API.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.documents.list({ q: query, kind, sort });
      setItems(data.items);
      setLibrary(data.library);
    } catch (error) {
      toast.error('Could not load your library', error.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, kind, sort]);

  useEffect(() => {
    load();
  }, [load]);

  const totalStorage = useMemo(() => formatBytes(library.storage_bytes ?? 0), [library.storage_bytes]);

  function pickFile(nextFile) {
    if (!nextFile) return;
    setFile(nextFile);
    setForm((current) => ({
      ...current,
      title: current.title || nextFile.name.replace(/\.[^.]+$/, '').replace(/[._-]+/g, ' '),
    }));
  }

  function onDrop(event) {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0]);
  }

  async function onUpload(event) {
    event.preventDefault();
    if (!file) return toast.warn('Choose a file first', 'Drop it in the box or use browse.');

    const data = new FormData();
    data.append('file', file);
    if (form.title.trim()) data.append('title', form.title.trim());
    if (form.subject.trim()) data.append('subject', form.subject.trim());
    if (form.tags.trim()) data.append('tags', form.tags.trim());
    if (form.description.trim()) data.append('description', form.description.trim());

    setUploading(true);
    setProgress(0);
    try {
      const created = await api.documents.upload(data, setProgress);
      toast.success('Added to your library', `${created.title} is ready to open.`);
      setFile(null);
      setForm(EMPTY_FORM);
      if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (error) {
      toast.error('Upload failed', error.message);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  function onOpen(doc) {
    if (canPreview(doc)) {
      setPreviewing(doc);
      return;
    }
    toast.info('Downloading', `A ${doc.extension?.toUpperCase() ?? 'file'} like this opens in its own app.`);
    onDownload(doc);
  }

  async function onDownload(doc) {
    setBusyId(doc.id);
    try {
      await downloadDocument(doc);
    } catch (error) {
      toast.error('Download failed', error.message);
    } finally {
      setBusyId(null);
    }
  }

  function startEditing(doc) {
    setEditing(doc);
    setEditForm({
      title: doc.title,
      subject: doc.subject ?? '',
      tags: (doc.tags ?? []).join(', '),
      description: doc.description ?? '',
    });
  }

  async function onSaveEdit(event) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.documents.update(editing.id, editForm);
      toast.success('Details saved');
      setEditing(null);
      await load();
    } catch (error) {
      toast.error('Could not save', error.message);
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!deleting) return;
    setRemoving(true);
    try {
      await api.documents.remove(deleting.id);
      toast.success('Deleted', `${deleting.title} was removed from your library.`);
      setDeleting(null);
      await load();
    } catch (error) {
      toast.error('Could not delete', error.message);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My library</h1>
          <p className="mt-1 text-sm text-muted">
            {library.documents} {library.documents === 1 ? 'file' : 'files'} · {totalStorage} used · any format —
            documents, notebooks, data, media and archives.
          </p>
        </div>
      </header>

      {/* Upload */}
      <Card>
        <CardHeader
          title="Add a document"
          subtitle="Any file up to 30 MB — PDFs, decks, sheets, notebooks, .pbix, images, audio, video, archives, code"
          icon={<UploadIcon size={16} />}
        />
        <form className="grid gap-4 p-5 lg:grid-cols-5" onSubmit={onUpload}>
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cx(
              'flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition lg:col-span-2',
              dragging ? 'border-fern-400 bg-fern-100' : 'border-line bg-paper hover:border-fern-300',
            )}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-fern-100 text-fern-600">
              <UploadIcon size={18} />
            </span>
            {file ? (
              <>
                <p className="mt-2 truncate text-sm font-semibold text-ink">{file.name}</p>
                <p className="text-[11px] text-muted">{formatBytes(file.size)}</p>
                <button
                  type="button"
                  className="mt-1 text-[11px] font-semibold text-fern-600 hover:underline"
                  onClick={() => {
                    setFile(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                >
                  Choose another
                </button>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm font-semibold text-ink">Drop a file here</p>
                <p className="text-[11px] text-muted">or</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-1.5"
                  onClick={(event) => {
                    event.preventDefault();
                    fileRef.current?.click();
                  }}
                >
                  Browse files
                </Button>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={(event) => pickFile(event.target.files?.[0])}
            />
          </div>

          <div className="grid gap-3 lg:col-span-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title">
                <Input
                  placeholder="Week 4 — Normalisation"
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                />
              </Field>
              <Field label="Subject">
                <Input
                  placeholder="Databases"
                  value={form.subject}
                  onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))}
                />
              </Field>
            </div>
            <Field label="Tags" hint="Comma separated — e.g. exam, week4, revision">
              <Input
                placeholder="exam, week4, revision"
                value={form.tags}
                onChange={(event) => setForm((current) => ({ ...current, tags: event.target.value }))}
              />
            </Field>
            <Field label="Note (optional)">
              <Input
                placeholder="What is inside, or why you saved it"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              />
            </Field>

            {uploading ? (
              <div>
                <div className="h-1.5 overflow-hidden rounded-full bg-paper-deep">
                  <div className="h-full rounded-full bg-fern-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-muted">Uploading… {progress}%</p>
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit" loading={uploading} disabled={!file}>
                <UploadIcon size={15} /> {uploading ? 'Uploading…' : 'Upload document'}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint">
            <SearchIcon size={15} />
          </span>
          <Input
            className="pl-9"
            placeholder="Search titles, subjects, tags…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search documents"
          />
        </div>
        <Select value={sort} onChange={(event) => setSort(event.target.value)} className="w-auto" aria-label="Sort documents">
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {KIND_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setKind(filter.value)}
            className={cx(
              'inline-flex min-h-8 items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition',
              kind === filter.value
                ? 'border-fern-300 bg-fern-100 text-fern-700'
                : 'border-line bg-surface text-muted hover:border-fern-300 hover:text-ink',
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex h-40 items-center justify-center text-fern-500">
          <Spinner size={20} />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            art={query || kind !== 'ALL' ? null : <LibraryEmptyArt />}
            icon={<BookIcon size={20} />}
            title={query || kind !== 'ALL' ? 'Nothing matches those filters' : 'Your library is empty'}
            description={
              query || kind !== 'ALL'
                ? 'Try a different search term, or clear the filters above.'
                : 'Upload anything — a PDF, a deck, a notebook, a .pbix report. It stays on your machine and only you can open it.'
            }
            action={
              query || kind !== 'ALL' ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setKind('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((doc) => (
            <Card key={doc.id} className="animate-fade-up flex flex-col p-4">
              <div className="flex items-start gap-3">
                <KindBadge kind={doc.kind} extension={doc.extension} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink" title={doc.title}>
                    {doc.title}
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    {[doc.extension?.toUpperCase(), formatBytes(doc.size_bytes), relativeTime(doc.created_at)].join(' · ')}
                  </p>
                </div>
              </div>

              {doc.description ? <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{doc.description}</p> : null}

              <div className="mt-2 flex flex-wrap gap-1.5">
                {doc.subject ? <Chip tone="fern">{doc.subject}</Chip> : null}
                {(doc.tags ?? []).slice(0, 3).map((tag) => (
                  <Chip key={tag} tone="muted">
                    #{tag}
                  </Chip>
                ))}
              </div>

              <div className="mt-3 flex items-center gap-1.5 border-t border-line-soft pt-3">
                <Button size="sm" variant="secondary" onClick={() => onOpen(doc)} loading={busyId === doc.id}>
                  <ExternalIcon size={13} /> Open
                </Button>
                <IconButton label="Download" onClick={() => onDownload(doc)}>
                  <DownloadIcon size={14} />
                </IconButton>
                <IconButton label="Edit details" onClick={() => startEditing(doc)}>
                  <EditIcon size={14} />
                </IconButton>
                <IconButton
                  label="Delete"
                  onClick={() => setDeleting(doc)}
                  className="ml-auto hover:border-brick/40 hover:bg-brick-soft hover:text-brick"
                >
                  <TrashIcon size={14} />
                </IconButton>
              </div>
            </Card>
          ))}
        </div>
      )}

      <DocumentPreview doc={previewing} onClose={() => setPreviewing(null)} onDownload={onDownload} />

      {/* Edit modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit document details"
        description={editing?.original_name}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-document" loading={saving}>
              Save changes
            </Button>
          </>
        }
      >
        <form id="edit-document" className="space-y-3" onSubmit={onSaveEdit}>
          <Field label="Title">
            <Input value={editForm.title} onChange={(event) => setEditForm((c) => ({ ...c, title: event.target.value }))} />
          </Field>
          <Field label="Subject">
            <Input value={editForm.subject} onChange={(event) => setEditForm((c) => ({ ...c, subject: event.target.value }))} />
          </Field>
          <Field label="Tags">
            <Input value={editForm.tags} onChange={(event) => setEditForm((c) => ({ ...c, tags: event.target.value }))} />
          </Field>
          <Field label="Note">
            <Textarea
              rows={3}
              value={editForm.description}
              onChange={(event) => setEditForm((c) => ({ ...c, description: event.target.value }))}
            />
          </Field>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this document?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={onDelete} loading={removing}>
              <TrashIcon size={14} /> Delete for good
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brick-soft text-brick">
            <AlertIcon size={16} />
          </span>
          <p className="text-sm leading-relaxed text-ink-soft">
            <strong className="font-semibold text-ink">{deleting?.title}</strong> and the stored file will be removed from
            your disk. This cannot be undone.
          </p>
        </div>
      </Modal>
    </div>
  );
}
