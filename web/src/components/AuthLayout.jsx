import { Link } from 'react-router-dom';
import { BookIcon, CalendarIcon, ShieldIcon, SparkIcon } from './icons.jsx';
import { HeroArt } from './illustrations.jsx';

const POINTS = [
  { icon: <BookIcon size={16} />, title: 'One shelf for everything', body: 'PDFs, decks, notebooks, .pbix reports, media and archives — all in one place.' },
  { icon: <CalendarIcon size={16} />, title: 'A schedule that remembers', body: 'Classes, deadlines and study blocks, grouped by day with reminders set ahead.' },
  { icon: <ShieldIcon size={16} />, title: 'Yours alone', body: 'A Gmail-verified account, files kept on your own disk, nobody else can open them.' },
];

/**
 * Shared frame for the sign-up, code and sign-in screens.
 *
 * `footer` is the small line under the form card. Pass `footer={null}` on the
 * sign-in screen, where a "sign in instead" link would point at itself.
 */
export function AuthLayout({ children, footer }) {
  return (
    <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
      <section className="relative flex flex-1 flex-col justify-between gap-10 overflow-hidden p-6 sm:p-10 lg:p-14">
        <header className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fern-500 text-xl font-black text-white shadow-[0_14px_30px_-16px_rgba(91,54,27,0.9)]">
            P
          </span>
          <div>
            <p className="text-lg leading-tight font-bold tracking-tight text-ink">Personal Learning Center</p>
            <p className="text-[10px] tracking-[0.2em] text-faint uppercase">Files · notes · schedule</p>
          </div>
        </header>

        <div className="max-w-xl">
          <span className="chip border-fern-200 bg-fern-100 text-fern-600">
            <SparkIcon size={13} /> Your private study library
          </span>
          <h1 className="mt-4 text-3xl leading-[1.1] font-bold tracking-tight text-ink sm:text-4xl lg:text-[2.6rem]">
            Keep every document, and never forget a plan again.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            Upload the PDFs, decks and notes you want to keep. Write down the classes, deadlines and
            reminders. Open it all from one calm page — no spreadsheets, no lost files.
          </p>

          <HeroArt className="mt-6 hidden w-full max-w-sm sm:block lg:max-w-md" />

          <ul className="mt-6 grid gap-3 sm:grid-cols-1">
            {POINTS.map((point) => (
              <li key={point.title} className="card flex items-start gap-3 p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-fern-100 text-fern-600">
                  {point.icon}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{point.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{point.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] text-faint">
          Sign up with a Gmail address — we send a six-digit code to prove it is really yours.
        </p>
      </section>

      <section className="relative flex flex-1 items-center justify-center border-t border-line bg-paper-deep/60 p-6 sm:p-10 lg:border-t-0 lg:border-l">
        <div className="w-full max-w-md">
          {children}
          {footer === null ? null : (
            <p className="mt-3 text-center text-[11px] leading-relaxed text-faint">
              {footer ?? (
                <>
                  Already registered?{' '}
                  <Link to="/login" className="font-semibold text-fern-600 hover:underline">
                    Sign in instead
                  </Link>
                </>
              )}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
