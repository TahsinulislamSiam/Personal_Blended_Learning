import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  IconButton,
  Input,
  KindBadge,
  Modal,
  Spinner,
  Textarea,
} from '../components/ui.jsx';
import {
  AlertIcon,
  AwardIcon,
  DownloadIcon,
  EditIcon,
  ExternalIcon,
  LinkIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from '../components/icons.jsx';
import { cx, formatBytes, formatDateShort } from '../lib/format.js';
import { downloadCertificate, openCertificate } from '../lib/files.js';
import { CertificatesEmptyArt } from '../components/illustrations.jsx';

const EMPTY = {
  title: '',
  issuer: '',
  issued_on: '',
  expires_on: '',
  credential_id: '',
  credential_url: '',
  notes: '',
};

/** Badge + colour per certificate state, straight from the API's wording. */
const STATE_TONE = {
  VALID: 'sage',
  EXPIRING: 'amber',
  EXPIRED: 'brick',
  NO_EXPIRY: 'muted',
};

const FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'VALID', label: 'Valid' },
  { value: 'EXPIRING', label: 'Expiring soon' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'NO_EXPIRY', label: 'No expiry' },
];

function kindFromName(name = '', mime = '') {
  if (/pdf/i.test(mime) || /\.pdf$/i.test(name)) return 'PDF';
  if (/^image\//i.test(mime) || /\.(png|jpe?g|webp|gif|svg|bmp|tiff?|avif|heic)$/i.test(name)) return 'IMAGE';
  if (/^video\//i.test(mime)) return 'VIDEO';
  if (/^audio\//i.test(mime)) return 'AUDIO';
  return 'OTHER';
}

export function Certifications() {
  const toast = useToast();
  const fileRef = useRef(null);

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ all: 0, valid: 0, expiring: 0, expired: 0, with_file: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [state, setState] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);

  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.certifications.list({ q: query, state });
      setItems(data.items);
      setStats(data.stats);
    } catch (loadError) {
      toast.error('Could not load your certificates', loadError.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, state]);

  useEffect(() => {
    load();
  }, [load]);

  const needAttention = useMemo(() => stats.expiring + stats.expired, [stats]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFile(null);
    setError('');
    setProgress(0);
    setFormOpen(true);
  }

  function openEdit(cert) {
    setEditing(cert);
    setForm({
      title: cert.title,
      issuer: cert.issuer,
      issued_on: cert.issued_on ? cert.issued_on.slice(0, 10) : '',
      expires_on: cert.expires_on ? cert.expires_on.slice(0, 10) : '',
      credential_id: cert.credential_id ?? '',
      credential_url: cert.credential_url ?? '',
      notes: cert.notes ?? '',
    });
    setFile(null);
    setError('');
    setFormOpen(true);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Name the certificate.');
    if (!form.issuer.trim()) return setError('Who issued it?');
    if (form.issued_on && form.expires_on && form.expires_on < form.issued_on) {
      return setError('The expiry date is before the issue date.');
    }
    if (form.credential_url && !/^https?:\/\//i.test(form.credential_url.trim())) {
      return setError('The credential link must start with http:// or https://');
    }

    setSaving(true);
    try {
      if (editing) {
        await api.certifications.update(editing.id, form);
        toast.success('Certificate updated', form.title.trim());
      } else {
        const data = new FormData();
        Object.entries(form).forEach(([key, value]) => {
          if (value) data.append(key, value);
        });
        if (file) data.append('file', file);
        await api.certifications.create(data, setProgress);
        toast.success('Certificate saved', `${form.title.trim()} is in your certifications.`);
      }
      setFormOpen(false);
      await load();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
      setProgress(0);
    }
  }

  async function onOpen(cert) {
    setBusyId(cert.id);
    try {
      const result = await openCertificate(cert);
      if (result === 'none') toast.warn('No file attached', 'This certificate only has details, no proof file.');
      if (result === 'downloaded') toast.info('Downloaded', 'That file type opens in its own app.');
    } catch (openError) {
      toast.error('Could not open the certificate', openError.message);
    } finally {
      setBusyId(null);
    }
  }

  async function onDownload(cert) {
    setBusyId(cert.id);
    try {
      await downloadCertificate(cert);
    } catch (downloadError) {
      toast.error('Download failed', downloadError.message);
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete() {
    if (!deleting) return;
    setRemoving(true);
    try {
      await api.certifications.remove(deleting.id);
      toast.success('Removed', `${deleting.title} was deleted.`);
      setDeleting(null);
      await load();
    } catch (deleteError) {
      toast.error('Could not delete', deleteError.message);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Certifications</h1>
          <p className="mt-1 text-sm text-muted">
            {stats.all === 0
              ? 'Keep every certificate and its proof in one place.'
              : `${stats.all} ${stats.all === 1 ? 'certificate' : 'certificates'} · ${stats.with_file} with proof attached` +
                (needAttention ? ` · ${needAttention} need attention` : ' · all up to date')}
          </p>
        </div>
        <Button onClick={openCreate}>
          <UploadIcon size={15} /> Submit a certificate
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint">
            <SearchIcon size={15} />
          </span>
          <Input
            className="pl-9"
            placeholder="Search by title, issuer or credential ID…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search certificates"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setState(filter.value)}
              className={cx(
                'inline-flex min-h-8 items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                state === filter.value
                  ? 'border-fern-300 bg-fern-100 text-fern-700'
                  : 'border-line bg-surface text-muted hover:border-fern-300 hover:text-ink',
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center text-fern-500">
          <Spinner size={20} />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            art={query || state !== 'ALL' ? null : <CertificatesEmptyArt />}
            icon={<AwardIcon size={20} />}
            title={query || state !== 'ALL' ? 'Nothing matches that filter' : 'No certificates yet'}
            description={
              query || state !== 'ALL'
                ? 'Try another search, or switch back to All.'
                : 'Add a course certificate, a licence or an award — with the PDF or photo as proof and the dates so you know when it expires.'
            }
            action={
              query || state !== 'ALL' ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setState('ALL');
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button onClick={openCreate}>
                  <UploadIcon size={15} /> Submit your first certificate
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((cert) => (
            <Card key={cert.id} className="animate-fade-up flex min-w-0 flex-col p-4">
              <div className="flex items-start gap-3">
                {cert.file ? (
                  <KindBadge
                    kind={kindFromName(cert.file.original_name, cert.file.mime_type)}
                    extension={cert.file.extension}
                  />
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fern-100 text-fern-600">
                    <AwardIcon size={17} />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink" title={cert.title}>
                    {cert.title}
                  </p>
                  <p className="truncate text-[11px] text-muted">{cert.issuer}</p>
                </div>
                <Chip tone={STATE_TONE[cert.status] ?? 'muted'}>{cert.status_label}</Chip>
              </div>

              <dl className="mt-3 space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-faint">Issued</dt>
                  <dd className="truncate text-ink-soft">{cert.issued_on ? formatDateShort(cert.issued_on) : '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-faint">Expires</dt>
                  <dd className={cx('truncate text-ink-soft', cert.status === 'EXPIRED' && 'text-brick')}>
                    {cert.expires_on ? formatDateShort(cert.expires_on) : 'No expiry'}
                  </dd>
                </div>
                {cert.credential_id ? (
                  <div className="flex justify-between gap-2">
                    <dt className="text-faint">Credential ID</dt>
                    <dd className="truncate font-mono text-ink-soft">{cert.credential_id}</dd>
                  </div>
                ) : null}
              </dl>

              {cert.credential_url ? (
                <a
                  href={cert.credential_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1 inline-flex min-h-8 items-center gap-1 truncate text-[11px] font-semibold text-fern-600 hover:underline"
                >
                  <LinkIcon size={12} /> Verify online
                </a>
              ) : null}

              {cert.notes ? <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{cert.notes}</p> : null}

              <div className="mt-auto flex items-center gap-1.5 border-t border-line-soft pt-3">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onOpen(cert)}
                  loading={busyId === cert.id}
                  disabled={!cert.file}
                  title={cert.file ? 'Open the proof' : 'No proof file attached'}
                >
                  <ExternalIcon size={13} /> Proof
                </Button>
                <IconButton label="Download proof" onClick={() => onDownload(cert)} disabled={!cert.file}>
                  <DownloadIcon size={14} />
                </IconButton>
                <IconButton label="Edit certificate" onClick={() => openEdit(cert)}>
                  <EditIcon size={14} />
                </IconButton>
                <IconButton
                  label="Delete certificate"
                  onClick={() => setDeleting(cert)}
                  className="ml-auto hover:border-brick/40 hover:bg-brick-soft hover:text-brick"
                >
                  <TrashIcon size={14} />
                </IconButton>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Submit / edit */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit certificate' : 'Submit a certificate'}
        description={
          editing ? 'Update the details, or add a new proof file later.' : 'Add the proof file now or keep it for later — the details alone are useful.'
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="certificate-form" loading={saving}>
              {editing ? 'Save changes' : 'Submit certificate'}
            </Button>
          </>
        }
      >
        <form id="certificate-form" className="space-y-3" onSubmit={onSubmit}>
          {!editing ? (
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                const dropped = event.dataTransfer.files?.[0];
                if (dropped) setFile(dropped);
              }}
              className={cx(
                'flex items-center gap-3 rounded-xl border-2 border-dashed px-3 py-3 transition',
                dragging ? 'border-fern-400 bg-fern-100' : 'border-line bg-paper',
              )}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fern-100 text-fern-600">
                <UploadIcon size={16} />
              </span>
              <div className="min-w-0 flex-1">
                {file ? (
                  <>
                    <p className="truncate text-xs font-semibold text-ink">{file.name}</p>
                    <p className="text-[11px] text-muted">{formatBytes(file.size)}</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-ink">Proof file (optional)</p>
                    <p className="text-[11px] text-muted">Any file — PDF, photo, scan or link export.</p>
                  </>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <Button variant="secondary" size="sm" onClick={(event) => { event.preventDefault(); fileRef.current?.click(); }}>
                {file ? 'Change' : 'Browse'}
              </Button>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Certificate name">
              <Input
                placeholder="Google Data Analytics Certificate"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                autoFocus
              />
            </Field>
            <Field label="Issued by">
              <Input
                placeholder="Coursera · Google"
                value={form.issuer}
                onChange={(event) => setForm((current) => ({ ...current, issuer: event.target.value }))}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Issue date" hint="Optional">
              <Input
                type="date"
                value={form.issued_on}
                onChange={(event) => setForm((current) => ({ ...current, issued_on: event.target.value }))}
              />
            </Field>
            <Field label="Expiry date" hint="Leave empty if it never expires">
              <Input
                type="date"
                value={form.expires_on}
                onChange={(event) => setForm((current) => ({ ...current, expires_on: event.target.value }))}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Credential ID" hint="Optional">
              <Input
                placeholder="GDA-8841-XK"
                value={form.credential_id}
                onChange={(event) => setForm((current) => ({ ...current, credential_id: event.target.value }))}
              />
            </Field>
            <Field label="Verification link" hint="Optional — https://…">
              <Input
                placeholder="https://coursera.org/verify/…"
                value={form.credential_url}
                onChange={(event) => setForm((current) => ({ ...current, credential_url: event.target.value }))}
              />
            </Field>
          </div>

          <Field label="Notes (optional)">
            <Textarea
              rows={2}
              placeholder="Grade, modules covered, renewal instructions…"
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
            />
          </Field>

          {saving && progress > 0 ? (
            <div>
              <div className="h-1.5 overflow-hidden rounded-full bg-paper-deep">
                <div className="h-full rounded-full bg-fern-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-muted">Uploading… {progress}%</p>
            </div>
          ) : null}

          {error ? (
            <p className="rounded-xl border border-brick/25 bg-brick-soft px-3 py-2 text-xs font-medium text-brick">{error}</p>
          ) : null}
        </form>
      </Modal>

      {/* Delete */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this certificate?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={onDelete} loading={removing}>
              <TrashIcon size={14} /> Delete
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brick-soft text-brick">
            <AlertIcon size={16} />
          </span>
          <p className="text-sm leading-relaxed text-ink-soft">
            <strong className="font-semibold text-ink">{deleting?.title}</strong>
            {deleting?.file ? ' and its proof file' : ''} will be removed. This cannot be undone.
          </p>
        </div>
      </Modal>
    </div>
  );
}
