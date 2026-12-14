import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Button, Field, Input } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { isGmail } from '../lib/format.js';
import { LockIcon, MailIcon, UserIcon } from '../components/icons.jsx';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setServerError('');
  };

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Tell us what to call you.';
    if (!isGmail(form.email)) next.email = 'Use a valid Gmail address, for example yourname@gmail.com.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (form.password !== form.confirm) next.confirm = 'The two passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const data = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      navigate('/verify', {
        replace: true,
        state: {
          email: data.email,
          delivery: data.delivery,
          devCode: data.dev_code,
          mailError: data.mail_error ?? '',
          justRegistered: true,
        },
      });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="card animate-fade-up p-6 sm:p-7">
        <h2 className="text-xl font-bold tracking-tight text-ink">Create your account</h2>
        <p className="mt-1 text-xs text-muted">
          One Gmail address, one password, and the code we email you to prove the address is yours.
        </p>

        <form className="mt-5 space-y-3.5" onSubmit={onSubmit} noValidate>
          <Field label="Your name" error={errors.name}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint">
                <UserIcon size={16} />
              </span>
              <Input
                className="pl-9"
                placeholder="Ayesha Rahman"
                autoComplete="name"
                value={form.name}
                onChange={set('name')}
              />
            </div>
          </Field>

          <Field label="Gmail address" error={errors.email} hint="The verification code is sent here.">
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
                onChange={set('email')}
              />
            </div>
          </Field>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Password" error={errors.password}>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint">
                  <LockIcon size={16} />
                </span>
                <Input
                  className="pl-9"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={set('password')}
                />
              </div>
            </Field>
            <Field label="Repeat password" error={errors.confirm}>
              <Input
                type="password"
                autoComplete="new-password"
                placeholder="Same again"
                value={form.confirm}
                onChange={set('confirm')}
              />
            </Field>
          </div>

          {serverError ? (
            <p className="rounded-xl border border-brick/25 bg-brick-soft px-3 py-2 text-xs font-medium text-brick">
              {serverError}
            </p>
          ) : null}

          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {busy ? 'Creating your account…' : 'Create account and send my code'}
          </Button>
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-faint">
          The code goes to your Gmail inbox — check spam if it does not arrive within a minute.
        </p>
      </div>
    </AuthLayout>
  );
}
