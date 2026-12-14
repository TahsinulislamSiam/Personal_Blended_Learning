import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Card, CardHeader, EmptyState, KindBadge, Spinner, StatCard, Button, Chip } from '../components/ui.jsx';
import {
  AlertIcon,
  AwardIcon,
  BookIcon,
  CalendarIcon,
  ClockIcon,
  DownloadIcon,
  ExternalIcon,
  FolderIcon,
  PlusIcon,
  SparkIcon,
  UploadIcon,
} from '../components/icons.jsx';
import { formatBytes, formatDateLong, formatRange, formatTime, dayHeading, dayKey, greeting, relativeTime } from '../lib/format.js';
import { canPreview, downloadDocument } from '../lib/files.js';
import { DocumentPreview } from '../components/preview/DocumentPreview.jsx';
import { LibraryEmptyArt, ScheduleEmptyArt } from '../components/illustrations.jsx';
import { kindMeta } from '../lib/constants.js';

export function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewing, setPreviewing] = useState(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const payload = await api.dashboard();
      setData(payload);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function onOpen(doc) {
    if (canPreview(doc)) {
      setPreviewing(doc);
      return;
    }
    toast.info('Downloading', 'This file type opens in its own app.');
    onDownload(doc);
  }

  async function onDownload(doc) {
    try {
      await downloadDocument(doc);
    } catch (downloadError) {
      toast.error('Download failed', downloadError.message);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-fern-500">
        <Spinner size={22} />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <EmptyState
          icon={<AlertIcon size={20} />}
          title="Could not load your overview"
          description={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      </Card>
    );
  }

  const { documents, schedule } = data;
  const certifications = data.certifications ?? { total: 0, expiring: 0, expired: 0, next: [] };
  const todayCount = schedule.today.length;

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.16em] text-fern-600 uppercase">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {greeting()}, {user?.name?.split(' ')[0] ?? 'there'}.
          </h1>
          <p className="mt-1 text-sm text-muted">
            {todayCount > 0
              ? `${todayCount} ${todayCount === 1 ? 'plan' : 'plans'} on today's list${schedule.next_seven_days ? `, ${schedule.next_seven_days} more this week` : ''}.`
              : schedule.next_seven_days > 0
                ? `Nothing today — your next ${schedule.next_seven_days} plans are spread over the week.`
                : 'Nothing scheduled yet. Add a class, a deadline or a study block.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/schedule">
            <Button variant="secondary" size="md">
              <PlusIcon size={15} /> Add to schedule
            </Button>
          </Link>
          <Link to="/library">
            <Button size="md">
              <UploadIcon size={15} /> Upload a file
            </Button>
          </Link>
        </div>
      </header>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Documents"
          value={documents.total}
          hint={`${documents.by_kind.length} kinds in your library`}
          icon={<BookIcon size={16} />}
          tone="fern"
        />
        <StatCard
          label="Storage used"
          value={formatBytes(documents.storage_bytes)}
          hint="Kept on your own disk"
          icon={<FolderIcon size={16} />}
          tone="sky"
        />
        <StatCard
          label="Added this week"
          value={documents.added_this_week}
          hint="Last seven days"
          icon={<UploadIcon size={16} />}
          tone="sage"
        />
        <StatCard
          label="Next 7 days"
          value={schedule.next_seven_days}
          hint={`${schedule.upcoming.length} upcoming plans`}
          icon={<CalendarIcon size={16} />}
          tone="amber"
        />
        <StatCard
          label="Certificates"
          value={certifications.total}
          hint={
            certifications.expiring + certifications.expired > 0
              ? `${certifications.expiring + certifications.expired} need attention`
              : 'All valid'
          }
          icon={<AwardIcon size={16} />}
          tone="fern"
        />
      </div>

      {schedule.overdue.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber/25 bg-amber-soft px-3.5 py-2.5 text-xs text-amber">
          <AlertIcon size={15} />
          <strong className="font-bold">{schedule.overdue.length} overdue</strong>
          <span className="text-amber/90">
            — {schedule.overdue.slice(0, 2).map((item) => item.title).join(', ')}
            {schedule.overdue.length > 2 ? ` and ${schedule.overdue.length - 2} more` : ''}
          </span>
          <Link to="/schedule?scope=past" className="ml-auto inline-flex min-h-8 items-center font-semibold underline underline-offset-2">
            Review
          </Link>
        </div>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-5">
        {/* Today */}
        <Card className="lg:col-span-3">
          <CardHeader
            title="Today"
            subtitle="Everything you planned for this day"
            icon={<ClockIcon size={16} />}
            action={
              <Link to="/schedule" className="inline-flex min-h-8 items-center text-xs font-semibold text-fern-600 hover:underline">
                Open schedule →
              </Link>
            }
          />
          {schedule.today.length === 0 ? (
            <EmptyState
              icon={<CalendarIcon size={20} />}
              title="Your day is clear"
              description="Add a class, a deadline or a study block so future-you remembers."
              action={
                <Link to="/schedule">
                  <Button variant="secondary" size="sm">
                    <PlusIcon size={14} /> Plan something
                  </Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line-soft">
              {schedule.today.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-3">
                  <span className="w-16 shrink-0 text-xs font-semibold text-fern-600 tabular-nums">
                    {item.all_day ? 'All day' : formatTime(item.starts_at)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                    {item.location ? <p className="truncate text-[11px] text-muted">{item.location}</p> : null}
                  </div>
                  {item.status === 'DONE' ? <Chip tone="sage">Done</Chip> : null}
                  {item.reminder_minutes != null ? <Chip tone="fern">Reminder</Chip> : null}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Up next */}
        <Card className="lg:col-span-2">
          <CardHeader title="Up next" subtitle="The next few plans" icon={<SparkIcon size={16} />} />
          {schedule.upcoming.length === 0 ? (
            <EmptyState
            art={<ScheduleEmptyArt />}
            title="Nothing coming up"
            description="Your calendar is empty after today. Add a class or a deadline."
          />
          ) : (
            <ul className="divide-y divide-line-soft">
              {schedule.upcoming.map((item) => (
                <li key={item.id} className="px-5 py-3">
                  <p className="text-[11px] font-bold tracking-[0.1em] text-faint uppercase">
                    {dayHeading(item.starts_at)} · {item.all_day ? 'All day' : formatRange(item.starts_at, item.ends_at)}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-ink">{item.title}</p>
                  {item.location ? <p className="truncate text-[11px] text-muted">{item.location}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Certificates */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Certifications"
            subtitle="What you have earned, and what needs renewing"
            icon={<AwardIcon size={16} />}
            action={
              <Link to="/certifications" className="inline-flex min-h-8 items-center text-xs font-semibold text-fern-600 hover:underline">
                Open certifications →
              </Link>
            }
          />
          {certifications.total === 0 ? (
            <EmptyState
              icon={<AwardIcon size={20} />}
              title="No certificates yet"
              description="Add a course certificate, licence or award with its proof file and dates."
              action={
                <Link to="/certifications">
                  <Button variant="secondary" size="sm">
                    <AwardIcon size={14} /> Submit a certificate
                  </Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line-soft">
              {certifications.next.length === 0 ? (
                <li className="px-5 py-3 text-xs text-muted">
                  {certifications.total} certificates on file, none with a future expiry date to track.
                </li>
              ) : null}
              {certifications.next.map((cert) => (
                <li key={cert.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-fern-100 text-fern-600">
                    <AwardIcon size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{cert.title}</p>
                    <p className="truncate text-[11px] text-muted">
                      {cert.issuer} · expires {formatDateLong(cert.expires_on)}
                    </p>
                  </div>
                  <Chip tone={cert.status.state === 'EXPIRING' ? 'amber' : 'sage'}>{cert.status.label}</Chip>
                </li>
              ))}
              {certifications.expired > 0 ? (
                <li className="px-5 py-2.5 text-[11px] text-brick">
                  {certifications.expired} expired {certifications.expired === 1 ? 'certificate needs' : 'certificates need'} replacing.
                </li>
              ) : null}
            </ul>
          )}
        </Card>
      </div>

      {/* Recent files */}
      <Card>
        <CardHeader
          title="Recently added files"
          subtitle="Jump back into what you were studying"
          icon={<BookIcon size={16} />}
          action={
            <Link to="/library" className="inline-flex min-h-8 items-center text-xs font-semibold text-fern-600 hover:underline">
              Open library →
            </Link>
          }
        />
        {documents.recent.length === 0 ? (
          <EmptyState
            art={<LibraryEmptyArt />}
            title="No documents yet"
            description="Upload anything — a PDF, a deck, a notebook or a .pbix report, up to 30 MB each."
            action={
              <Link to="/library">
                <Button size="sm">
                  <UploadIcon size={14} /> Upload your first file
                </Button>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line-soft">
            {documents.recent.map((doc) => (
              <li key={doc.id} className="flex items-center gap-3 px-5 py-3">
                <KindBadge kind={doc.kind} extension={doc.extension} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{doc.title}</p>
                  <p className="truncate text-[11px] text-muted">
                    {[doc.subject, doc.extension?.toUpperCase(), formatBytes(doc.size_bytes), relativeTime(doc.created_at)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button variant="ghost" size="sm" onClick={() => onOpen(doc)}>
                    <ExternalIcon size={13} /> Open
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onDownload(doc)} aria-label={`Download ${doc.title}`}>
                    <DownloadIcon size={13} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Kind breakdown */}
      {documents.by_kind.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-ink">What is in your library</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {documents.by_kind
              .slice()
              .sort((a, b) => b.count - a.count)
              .map((entry) => (
                <li key={entry.kind} className="flex items-center gap-2 rounded-xl border border-line-soft bg-paper px-2.5 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-fern-400" aria-hidden="true" />
                  <span className="text-xs font-semibold text-ink-soft">{kindMeta(entry.kind).label}</span>
                  <span className="text-[11px] text-faint">
                    {entry.count} · {formatBytes(entry.bytes)}
                  </span>
                </li>
              ))}
          </ul>
        </Card>
      ) : null}

      <DocumentPreview doc={previewing} onClose={() => setPreviewing(null)} onDownload={onDownload} />
    </div>
  );
}

/** Kept for callers that want the raw day key of an item. */
export const itemDayKey = (item) => dayKey(item.starts_at);
