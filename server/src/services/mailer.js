import nodemailer from 'nodemailer';
import { config, mailEnabled } from '../config.js';

/**
 * Verification mail goes out over Gmail SMTP with an App Password.
 *
 * Delivery states, reported back to the caller:
 *   'sent'    — accepted by Gmail, it is on its way
 *   'console' — no Gmail credentials configured, the code was printed in the API log
 *   'failed'  — credentials exist but Gmail refused the message; the code is printed in the
 *               API log so the account can still be completed, and the reason goes back
 *               to the screen
 */

let transporter = null;
let lastCheck = { ok: false, checkedAt: null, error: 'not checked yet' };

export function getMailStatus() {
  return {
    configured: mailEnabled,
    sender: config.mail.user ? config.mail.user.replace(/(.{2}).*(@.*)/, '$1***$2') : null,
    lastCheck,
  };
}

function transport() {
  if (!mailEnabled) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: config.mail.user, pass: config.mail.appPassword },
      connectionTimeout: 12_000,
      greetingTimeout: 12_000,
      socketTimeout: 20_000,
    });
  }
  return transporter;
}

/** Called once at boot so a bad App Password shows up in the log, not later. */
export async function checkMailer() {
  const t = transport();
  if (!t) {
    lastCheck = { ok: false, checkedAt: new Date().toISOString(), error: 'GMAIL_USER / GMAIL_APP_PASSWORD are empty' };
    console.log('[mail] Gmail is not configured — verification codes will be printed here.');
    console.log('[mail] To send real email, set GMAIL_USER and a Gmail App Password in .env, then restart.');
    return false;
  }
  try {
    await t.verify();
    lastCheck = { ok: true, checkedAt: new Date().toISOString(), error: null };
    console.log(`[mail] Gmail SMTP ready as ${config.mail.user}`);
    return true;
  } catch (error) {
    lastCheck = { ok: false, checkedAt: new Date().toISOString(), error: error.message };
    explainMailError(error);
    return false;
  }
}

/** Turn nodemailer's error into something a human can act on. */
function explainMailError(error) {
  const code = error?.code ?? '';
  const message = error?.message ?? String(error);

  console.error(`[mail] sending failed (${code || 'error'}): ${message}`);
  console.error('[mail] Last check result:', lastCheck.error ?? 'unknown');
  console.error('[mail] Gmail needs an App Password, not the account password:');
  console.error('[mail]   1. https://myaccount.google.com/security   → turn on 2-Step Verification');
  console.error('[mail]   2. https://myaccount.google.com/apppasswords → create one for "Mail"');
  console.error('[mail]   3. .env: GMAIL_USER=you@gmail.com  GMAIL_APP_PASSWORD=the16chars');
  console.error('[mail] Check the pair with:  npm run mail:test -- you@gmail.com');
}

function codeEmail({ name, code, minutes }) {
  const safeName = String(name || 'there').replace(/[<>&]/g, '');
  return {
    subject: `Your Personal Learning Center code: ${code}`,
    text: [
      `Hello ${safeName},`,
      '',
      `Your verification code is ${code}.`,
      `It expires in ${minutes} minutes and can be used once.`,
      '',
      'If you did not create this account you can ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family:'Segoe UI',system-ui,sans-serif;background:#f2f7f0;padding:28px">
        <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #d6e4d1;border-radius:18px;padding:28px">
          <p style="margin:0 0 6px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#566b5e">Personal Learning Center</p>
          <h1 style="margin:0 0 12px;font-size:20px;color:#12241a">Hello ${safeName}, here is your code</h1>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#33473c">
            Enter this six-digit code to finish creating your account.
          </p>
          <div style="font-size:32px;font-weight:700;letter-spacing:10px;color:#2e7d4f;background:#e7f3ea;border-radius:14px;padding:16px;text-align:center">
            ${code}
          </div>
          <p style="margin:18px 0 0;font-size:12px;color:#566b5e">
            It expires in ${minutes} minutes and works once. If you did not ask for this, ignore this email.
          </p>
        </div>
      </div>`,
  };
}

function printCode(to, code, minutes, why) {
  console.log(
    [
      '',
      '┌───────────────────────────────────────────────',
      `│  VERIFICATION CODE — ${why}`,
      `│  to      : ${to}`,
      `│  code    : ${code}`,
      `│  expires : ${minutes} minutes`,
      '└───────────────────────────────────────────────',
      '',
    ].join('\n'),
  );
}

/**
 * @returns {Promise<{mode: 'sent'|'console'|'failed', error?: string}>}
 */
export async function sendVerificationCode({ to, name, code }) {
  const minutes = config.codeTtlMinutes;
  const t = transport();

  if (!t) {
    printCode(to, code, minutes, 'Gmail is not configured, see .env');
    return { mode: 'console' };
  }

  const { subject, text, html } = codeEmail({ name, code, minutes });

  try {
    await t.sendMail({
      from: `"${config.mail.fromName}" <${config.mail.user}>`,
      to,
      subject,
      text,
      html,
    });
    lastCheck = { ok: true, checkedAt: new Date().toISOString(), error: null };
    return { mode: 'sent' };
  } catch (error) {
    lastCheck = { ok: false, checkedAt: new Date().toISOString(), error: error.message };
    explainMailError(error);
    printCode(to, code, minutes, 'Gmail refused the message, using the console instead');
    return { mode: 'failed', error: error.message };
  }
}
