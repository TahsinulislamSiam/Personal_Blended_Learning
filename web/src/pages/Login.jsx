import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Button, Field, Input } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { isGmail } from '../lib/format.js';
import { LockIcon, MailIcon } from '../components/icons.jsx';

export function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [needVerify, setNeedVerify] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setNeedVerify('');

    if (!isGmail(form.email)) return setError('Enter the Gmail address you registered with.');
    if (!form.password) return setError('Enter your password.');

    setBusy(true);
    try {
      await login({ email: form.email.trim().toLowerCase(), password: form.password });
      navigate('/', { replace: true });
    } catch (loginError) {
      if (loginError.code === 'EMAIL_NOT_VERIFIED') {
        setNeedVerify(loginError.payload?.email ?? form.email.trim().toLowerCase());
      }
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout footer={null}>
      <div className="card animate-fade-up p-6 sm:p-7">
        <h2 className="text-xl font-bold tracking-tight text-ink">Welcome back</h2>
        <p className="mt-1 text-xs text-muted">Sign in to reach your documents and your schedule.</p>

        <form className="mt-5 space-y-3.5" onSubmit={onSubmit} noValidate>
          <Field label="Gmail address">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint">
                <MailIcon size={16} />
              </span>
              <Input
                className="pl-9"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="yourname@gmail.com"
                value={form.email}
                onChange={(event) => {
                  setForm((current) => ({ ...current, email: event.target.value }));
                  setError('');
                }}
              />
            </div>
          </Field>

          <Field label="Password">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint">
                <LockIcon size={16} />
              </span>
              <Input
                className="pl-9"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                value={form.password}
                onChange={(event) => {
                  setForm((current) => ({ ...current, password: event.target.value }));
                  setError('');
                }}
              />
            </div>
          </Field>

          {error ? (
            <div className="rounded-xl border border-brick/25 bg-brick-soft px-3 py-2 text-xs font-medium text-brick">
              {error}
              {needVerify ? (
                <Link
                  to="/verify"
                  state={{ email: needVerify }}
                  className="mt-1 block font-semibold underline decoration-brick/40 underline-offset-2"
                >
                  Verify {needVerify} now →
                </Link>
              ) : null}
            </div>
          ) : null}

          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-faint">
          New here?{' '}
          <Link to="/register" className="font-semibold text-fern-600 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
