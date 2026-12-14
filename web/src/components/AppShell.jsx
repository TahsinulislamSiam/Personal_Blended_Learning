import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { cx, initials } from '../lib/format.js';
import { AwardIcon, BookIcon, CalendarIcon, GridIcon, LogoutIcon, ShieldIcon } from './icons.jsx';

const NAV = [
  { to: '/', label: 'Overview', icon: <GridIcon size={17} />, end: true },
  { to: '/library', label: 'Library', icon: <BookIcon size={17} /> },
  { to: '/certifications', label: 'Certificates', icon: <AwardIcon size={17} /> },
  { to: '/schedule', label: 'Schedule', icon: <CalendarIcon size={17} /> },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="relative z-10 min-h-screen lg:flex">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-surface/80 px-4 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-1.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-fern-500 text-lg font-black text-white">P</span>
          <div>
            <p className="text-sm leading-tight font-bold tracking-tight text-ink">Learning Center</p>
            <p className="text-[11px] tracking-[0.16em] text-faint uppercase">Personal library</p>
          </div>
        </div>

        <nav className="mt-7 flex flex-col gap-1" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition',
                  isActive
                    ? 'bg-fern-100 text-fern-700 shadow-[inset_2px_0_0_var(--color-fern-500)]'
                    : 'text-ink-soft hover:bg-fern-100/70 hover:text-ink',
                )
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-6 rounded-xl border border-line-soft bg-paper px-3 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-fern-600 uppercase">
            <ShieldIcon size={13} /> Private by default
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
            Only you can open these files. Everything lives on your own machine.
          </p>
        </div>

        <div className="mt-auto flex items-center gap-2.5 rounded-xl border border-line-soft px-2.5 py-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fern-500 text-[11px] font-bold text-white">
            {initials(user?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">{user?.name}</p>
            <p className="truncate text-[11px] text-faint">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-brick-soft hover:text-brick"
          >
            <LogoutIcon size={16} />
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-20 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fern-500 text-sm font-black text-white">P</span>
              <p className="text-sm font-bold tracking-tight">Learning Center</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fern-500 text-[10px] font-bold text-white">
                {initials(user?.name)}
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:text-brick"
              >
                <LogoutIcon size={16} />
              </button>
            </div>
          </div>
          <nav className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4" aria-label="Main">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'flex min-w-0 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold transition',
                    isActive
                      ? 'border-fern-200 bg-fern-100 text-fern-700'
                      : 'border-line bg-surface text-ink-soft',
                  )
                }
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </header>

        <main key={location.pathname} className="animate-fade-in px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>

        <footer className="px-4 pb-6 text-center text-[11px] text-faint sm:px-6">
          Personal Learning Center · your files, your notes, your schedule
        </footer>
      </div>
    </div>
  );
}
