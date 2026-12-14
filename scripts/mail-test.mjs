#!/usr/bin/env node
/**
 * Check the Gmail settings and send one real test message.
 *
 *   npm run mail:test                      → check the SMTP login only
 *   npm run mail:test -- you@gmail.com     → login check + a real email
 *
 * Exits 0 on success, 1 on any failure, and prints what to do about it.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, mailEnabled } from '../server/src/config.js';
import { checkMailer, sendVerificationCode } from '../server/src/services/mailer.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const to = process.argv[2]?.trim();

console.log('Personal Learning Center — Gmail check\n');
console.log(`  .env              ${path.resolve(here, '../.env')}`);
console.log(`  GMAIL_USER        ${config.mail.user || '(empty)'}`);
console.log(`  GMAIL_APP_PASSWORD ${config.mail.appPassword ? `${config.mail.appPassword.length} characters` : '(empty)'}`);
console.log('');

if (!mailEnabled) {
  console.error('✗ Gmail is not configured, so no email is ever sent.');
  console.error('');
  console.error('  1. https://myaccount.google.com/security   → turn on 2-Step Verification');
  console.error('  2. https://myaccount.google.com/apppasswords → create a password for "Mail"');
  console.error('  3. Add both lines to .env:');
  console.error('       GMAIL_USER=you@gmail.com');
  console.error('       GMAIL_APP_PASSWORD=abcdefghijklmnop');
  console.error('  4. Run this again.');
  process.exit(1);
}

if (config.mail.appPassword.length !== 16) {
  console.warn(
    `! The App Password is ${config.mail.appPassword.length} characters; Google App Passwords are 16.\n` +
      '  Copy it again from https://myaccount.google.com/apppasswords (spaces are fine here).\n',
  );
}

const loginOk = await checkMailer();
if (!loginOk) {
  console.error('\n✗ Gmail rejected the login. Nothing will be delivered.');
  console.error('  • Use an App Password, not your normal Google password.');
  console.error('  • App Passwords only exist while 2-Step Verification is on.');
  console.error('  • Make sure GMAIL_USER is the address that created the App Password.');
  process.exit(1);
}

console.log('✓ Gmail login accepted.');

if (!to) {
  console.log('\nAdd an address to send a real test message:  npm run mail:test -- you@gmail.com');
  process.exit(0);
}

console.log(`\nSending a test code to ${to} …`);
const result = await sendVerificationCode({ to, name: 'Test', code: '424242' });

if (result.mode === 'sent') {
  console.log(`✓ Gmail accepted the message for ${to}. Check the inbox (and the spam folder).`);
  process.exit(0);
}

console.error(`✗ Delivery failed: ${result.error ?? 'unknown reason'}`);
process.exit(1);
