import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Button, Field, Input } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { MailIcon, RefreshIcon } from '../components/icons.jsx';

const RESEND_COOLDOWN = 60;

export function Verify() {
  const { verify } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email ?? '');
  const [devCode, setDevCode] = useState(location.state?.devCode ?? '');
  const [delivery, setDelivery] = useState(location.state?.delivery ?? null);
  const [mailError, setMailError] = useState(location.state?.mailError ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(location.state?.justRegistered ? RESEND_COOLDOWN : 0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const emailLooksValid = useMemo(() => /.+@(gmail|googlemail)\.com$/i.test(email.trim()), [email]);

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!emailLooksValid) return setError('Enter the Gmail address you registered with.');
    if (!/^\d{6}$/.test(code)) return setError('The code is six digits — check the email again.');

    setBusy(true);
    try {
      await verify({ email: email.trim().toLowerCase(), code });
      navigate('/', { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  async function onResend() {
    setError('');
    setNotice('');
    setResending(true);
    try {
      const data = await api.auth.resend({ email: email.trim().toLowerCase() });
      setDelivery(data.delivery);
      setMailError(data.mail_error ?? '');
      setDevCode(data.dev_code ?? '');
      setCode('');
      setNotice(`A new code is on its way to ${data.email}.`);
      setCooldown(RESEND_COOLDOWN);
    } catch (resendError) {
      if (resendError.code === 'COOLDOWN' && resendError.payload?.retry_after) {
        setCooldown(resendError.payload.retry_after);
      }
      setError(resendError.message);
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout footer={null}>
      <div className="card animate-fade-up p-6 sm:p-7">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fern-100 text-fern-600">
          <MailIcon size={20} />
        </span>
        <h2 className="mt-4 text-xl font-bold tracking-tight text-ink">Check your Gmail</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          We sent a six-digit code to your inbox. It expires in 10 minutes and only works once.
        </p>

        <form className="mt-5 space-y-3.5" onSubmit={onSubmit} noValidate>
          <Field label="Gmail address">
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="yourname@gmail.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
            />
          </Field>

          <Field label="Six-digit code">
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              className="text-center text-2xl font-bold tracking-[0.5em] [text-indent:0.5em]"
              aria-label="Verification code"
            />
          </Field>

          {error ? (
            <p className="rounded-xl border border-brick/25 bg-brick-soft px-3 py-2 text-xs font-medium text-brick">{error}</p>
          ) : null}
          {notice ? (
            <p className="rounded-xl border border-sage/25 bg-sage-soft px-3 py-2 text-xs font-medium text-sage">{notice}</p>
          ) : null}

          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {busy ? 'Checking the code…' : 'Verify and open my library'}
          </Button>
        </form>

        {delivery === 'console' && devCode ? (
          <div className="mt-4 rounded-xl border border-amber/25 bg-amber-soft px-3 py-2.5 text-[11px] leading-relaxed text-amber">
            <strong className="font-bold">No email was sent.</strong> This server has no Gmail credentials yet, so the code
            only exists here: <span className="font-mono text-sm font-bold tracking-widest">{devCode}</span>
            <span className="mt-1 block text-amber/90">
              Add GMAIL_USER and a Gmail App Password to <code className="font-mono">.env</code>, restart the API, and codes
              will arrive in the inbox.
            </span>
          </div>
        ) : null}

        {delivery === 'failed' ? (
          <div className="mt-4 rounded-xl border border-brick/25 bg-brick-soft px-3 py-2.5 text-[11px] leading-relaxed text-brick">
            <strong className="font-bold">Gmail refused to send the message.</strong>
            {mailError ? <span className="mt-1 block font-mono break-words opacity-90">{mailError}</span> : null}
            {devCode ? (
              <span className="mt-1 block">
                Use this code to continue: <span className="font-mono text-sm font-bold tracking-widest">{devCode}</span>
              </span>
            ) : null}
            <span className="mt-1 block opacity-90">
              The usual cause is a normal Google password instead of a 16-character App Password. Run{' '}
              <code className="font-mono">npm run mail:test</code> to see the exact reason.
            </span>
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            onClick={onResend}
            disabled={resending || cooldown > 0 || !emailLooksValid}
            className="inline-flex min-h-8 items-center gap-1.5 font-semibold text-fern-600 transition hover:text-fern-700 disabled:cursor-not-allowed disabled:text-faint"
          >
            <RefreshIcon size={13} />
            {cooldown > 0 ? `Resend in ${cooldown}s` : resending ? 'Sending…' : 'Resend the code'}
          </button>
          <Link to="/login" className="inline-flex min-h-8 items-center font-semibold text-fern-600 hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
