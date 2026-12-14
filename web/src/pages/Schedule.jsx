import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Card, Chip, EmptyState, Field, IconButton, Input, Modal, Select, Spinner, Textarea } from '../components/ui.jsx';
import { ScheduleEmptyArt } from '../components/illustrations.jsx';
import {
  AlertIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
} from '../components/icons.jsx';
import { REMINDER_OPTIONS } from '../lib/constants.js';
import { cx, dayHeading, dayKey, formatRange, formatTime, fromLocalInput, toLocalInput } from '../lib/format.js';

const SCOPES = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'Everything' },
];

const blankForm = () => {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    title: '',
    location: '',
    notes: '',
    starts_at: toLocalInput(start),
    ends_at: toLocalInput(end),
    all_day: false,
    reminder_minutes: '',
  };
};

function reminderLabel(minutes) {
  if (minutes == null) return null;
  if (minutes === 0) return 'At the start';
  if (minutes < 60) return `${minutes} min before`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} hour${minutes >= 120 ? 's' : ''} before`;
  return `${Math.round(minutes / 1440)} day${minutes >= 2880 ? 's' : ''} before`;
}

export function Schedule() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const scope = SCOPES.some((entry) => entry.value === params.get('scope')) ? params.get('scope') : 'upcoming';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.schedule.list({ scope });
      setItems(data.items);
    } catch (loadError) {
      toast.error('Could not load your schedule', loadError.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  useEffect(() => {
    load();
  }, [load]);

  /** Group by calendar day so the list reads like an agenda. */
  const groups = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = dayKey(item.starts_at);
      if (!map.has(key)) map.set(key, { key, date: item.starts_at, items: [] });
      map.get(key).items.push(item);
    }
    return [...map.values()];
  }, [items]);

  function openCreate() {
    setEditing(null);
    setForm(blankForm());
    setError('');
    setFormOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      title: item.title,
      location: item.location ?? '',
      notes: item.notes ?? '',
      starts_at: toLocalInput(item.starts_at),
      ends_at: item.ends_at ? toLocalInput(item.ends_at) : '',
      all_day: item.all_day,
      reminder_minutes: item.reminder_minutes ?? '',
    });
    setError('');
    setFormOpen(true);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Give it a title.');
    if (!form.starts_at) return setError('Pick a date and time.');

    const payload = {
      title: form.title.trim(),
      location: form.location.trim() || undefined,
      notes: form.notes.trim() || undefined,
      starts_at: fromLocalInput(form.starts_at),
      ends_at: form.ends_at ? fromLocalInput(form.ends_at) : null,
      all_day: Boolean(form.all_day),
      reminder_minutes: form.reminder_minutes === '' ? null : Number(form.reminder_minutes),
    };

    setSaving(true);
    try {
      if (editing) {
        await api.schedule.update(editing.id, payload);
        toast.success('Plan updated', payload.title);
      } else {
        await api.schedule.create(payload);
        toast.success('Added to your schedule', payload.title);
      }
      setFormOpen(false);
      await load();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleDone(item) {
    setTogglingId(item.id);
    try {
      const nextStatus = item.status === 'DONE' ? 'PLANNED' : 'DONE';
      await api.schedule.update(item.id, { status: nextStatus });
      await load();
    } catch (toggleError) {
      toast.error('Could not update that plan', toggleError.message);
    } finally {
      setTogglingId(null);
    }
  }

  async function onDelete() {
    if (!deleting) return;
    setRemoving(true);
    try {
      await api.schedule.remove(deleting.id);
      toast.success('Removed', `${deleting.title} is off your schedule.`);
      setDeleting(null);
      await load();
    } catch (deleteError) {
      toast.error('Could not delete', deleteError.message);
    } finally {
      setRemoving(false);
    }
  }

  const plannedCount = items.filter((item) => item.status === 'PLANNED').length;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Schedule</h1>
          <p className="mt-1 text-sm text-muted">
            {scope === 'upcoming'
              ? `${plannedCount} ${plannedCount === 1 ? 'plan' : 'plans'} ahead — classes, deadlines and study blocks.`
              : scope === 'past'
                ? `${items.length} earlier ${items.length === 1 ? 'entry' : 'entries'}.`
                : `${items.length} ${items.length === 1 ? 'entry' : 'entries'} in total.`}
          </p>
        </div>
        <Button onClick={openCreate}>
          <PlusIcon size={15} /> New plan
        </Button>
      </header>

      <div className="flex gap-1.5">
        {SCOPES.map((entry) => (
          <button
            key={entry.value}
            type="button"
            onClick={() => setParams(entry.value === 'upcoming' ? {} : { scope: entry.value })}
            className={cx(
              'inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
              scope === entry.value
                ? 'border-fern-300 bg-fern-100 text-fern-700'
                : 'border-line bg-surface text-muted hover:border-fern-300 hover:text-ink',
            )}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center text-fern-500">
          <Spinner size={20} />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            art={scope === 'past' ? null : <ScheduleEmptyArt />}
            icon={<CalendarIcon size={20} />}
            title={scope === 'past' ? 'Nothing in the past' : 'Nothing planned yet'}
            description={
              scope === 'past'
                ? 'Finished plans will collect here.'
                : 'Add a lecture, a submission deadline or a study block — with a reminder so it does not slip.'
            }
            action={<Button onClick={openCreate}>Plan something</Button>}
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.key}>
              <div className="mb-2 flex items-center gap-2 px-1">
                <h2 className="text-xs font-bold tracking-[0.14em] text-fern-600 uppercase">{dayHeading(group.date)}</h2>
                <span className="text-[11px] text-faint">
                  {new Date(group.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                </span>
                <span className="h-px flex-1 bg-line" />
              </div>

              <Card className="divide-y divide-line-soft">
                {group.items.map((item) => {
                  const isPast = new Date(item.starts_at).getTime() < Date.now();
                  const done = item.status === 'DONE';
                  return (
                    <article key={item.id} className="flex items-start gap-3 px-4 py-3.5">
                      <div className="w-20 shrink-0 pt-0.5">
                        <p className={cx('text-xs font-bold tabular-nums', done ? 'text-faint' : 'text-fern-600')}>
                          {item.all_day ? 'All day' : formatTime(item.starts_at)}
                        </p>
                        {!item.all_day && item.ends_at ? (
                          <p className="text-[11px] text-faint tabular-nums">{formatTime(item.ends_at)}</p>
                        ) : null}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3
                            className={cx(
                              'text-sm font-semibold',
                              done ? 'text-faint line-through' : 'text-ink',
                            )}
                          >
                            {item.title}
                          </h3>
                          {done ? <Chip tone="sage">Done</Chip> : null}
                          {!done && isPast ? <Chip tone="amber">Overdue</Chip> : null}
                          {item.reminder_minutes != null ? (
                            <Chip tone="fern">
                              <ClockIcon size={11} /> {reminderLabel(item.reminder_minutes)}
                            </Chip>
                          ) : null}
                        </div>
                        {item.location ? <p className="mt-0.5 text-[11px] text-muted">📍 {item.location}</p> : null}
                        {item.notes ? (
                          <p className="mt-1 text-xs leading-relaxed whitespace-pre-wrap text-muted">{item.notes}</p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-faint">
                          {item.all_day ? 'All day' : formatRange(item.starts_at, item.ends_at)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <IconButton
                          label={done ? 'Mark as not done' : 'Mark as done'}
                          onClick={() => toggleDone(item)}
                          className={done ? 'border-sage/40 bg-sage-soft text-sage' : ''}
                        >
                          {togglingId === item.id ? <Spinner size={13} /> : <CheckIcon size={14} />}
                        </IconButton>
                        <IconButton label="Edit" onClick={() => openEdit(item)}>
                          <EditIcon size={14} />
                        </IconButton>
                        <IconButton
                          label="Delete"
                          onClick={() => setDeleting(item)}
                          className="hover:border-brick/40 hover:bg-brick-soft hover:text-brick"
                        >
                          <TrashIcon size={14} />
                        </IconButton>
                      </div>
                    </article>
                  );
                })}
              </Card>
            </section>
          ))}
        </div>
      )}

      {/* Create / edit */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit plan' : 'New plan'}
        description={editing ? 'Change anything and save.' : 'A class, a deadline, a study block — whatever you must not forget.'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="schedule-form" loading={saving}>
              {editing ? 'Save changes' : 'Add to schedule'}
            </Button>
          </>
        }
      >
        <form id="schedule-form" className="space-y-3" onSubmit={onSubmit}>
          <Field label="What is it?">
            <Input
              placeholder="Statistics lecture — hypothesis testing"
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              autoFocus
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Starts">
              <Input
                type="datetime-local"
                value={form.starts_at}
                onChange={(event) => setForm((current) => ({ ...current, starts_at: event.target.value }))}
              />
            </Field>
            <Field label="Ends (optional)">
              <Input
                type="datetime-local"
                value={form.ends_at}
                onChange={(event) => setForm((current) => ({ ...current, ends_at: event.target.value }))}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Where (optional)">
              <Input
                placeholder="Room 204 / online"
                value={form.location}
                onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))}
              />
            </Field>
            <Field label="Reminder">
              <Select
                value={form.reminder_minutes === '' ? '' : String(form.reminder_minutes)}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    reminder_minutes: event.target.value === '' ? '' : Number(event.target.value),
                  }))
                }
              >
                {REMINDER_OPTIONS.map((option) => (
                  <option key={String(option.value)} value={option.value === null ? '' : option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-ink-soft">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line accent-fern-500"
              checked={form.all_day}
              onChange={(event) => setForm((current) => ({ ...current, all_day: event.target.checked }))}
            />
            This takes the whole day
          </label>

          <Field label="Notes (optional)">
            <Textarea
              rows={3}
              placeholder="Chapters 6–7, bring the formula sheet…"
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
            />
          </Field>

          {error ? (
            <p className="rounded-xl border border-brick/25 bg-brick-soft px-3 py-2 text-xs font-medium text-brick">{error}</p>
          ) : null}
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Remove this plan?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={onDelete} loading={removing}>
              <TrashIcon size={14} /> Remove
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brick-soft text-brick">
            <AlertIcon size={16} />
          </span>
          <p className="text-sm leading-relaxed text-ink-soft">
            <strong className="font-semibold text-ink">{deleting?.title}</strong> will be deleted from your schedule.
          </p>
        </div>
      </Modal>
    </div>
  );
}
