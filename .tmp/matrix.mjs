#!/usr/bin/env node
/**
 * Responsiveness audit: walks every page at every breakpoint and reports
 * horizontal overflow, cramped tap targets, clipped text and micro type.
 *
 *   node .tmp/matrix.mjs
 */

import { execFileSync } from 'node:child_process';

const AB = 'C:/Users/SIAM/AppData/Local/npm-cache/_npx/4d4106cce4214c52/node_modules/agent-browser/bin/agent-browser.js';
const SESSION = 'resp';
const BASE = 'http://localhost:5180';
const AUDIT = '.tmp/audit.js';

const WIDTHS = [320, 360, 390, 768, 1024, 1440, 1920];
const PAGES = [
  ['/', 'dashboard'],
  ['/library', 'library'],
  ['/certifications', 'certifications'],
  ['/schedule', 'schedule'],
];

const run = (args) => execFileSync('node', [AB, '--session', SESSION, ...args], { encoding: 'utf8' });
const audit = () => {
  const raw = run(['eval', '--stdin', '--', '<', AUDIT]);
  return raw;
};

function evaluate(scriptFile) {
  // agent-browser reads the script from stdin
  const out = execFileSync('node', [AB, '--session', SESSION, 'eval', '--stdin'], {
    encoding: 'utf8',
    input: execFileSync('node', ['-e', `process.stdout.write(require('fs').readFileSync('${scriptFile}','utf8'))`], {
      encoding: 'utf8',
    }),
  });
  const line = out
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('"') || l.startsWith('{'))
    .pop();
  return JSON.parse(line.startsWith('"') ? JSON.parse(line) : line);
}

const rows = [];
for (const width of WIDTHS) {
  execFileSync('node', [AB, '--session', SESSION, 'set', 'viewport', String(width), '900'], { encoding: 'utf8' });
  for (const [path, name] of PAGES) {
    execFileSync('node', [AB, '--session', SESSION, 'open', `${BASE}${path}`], { encoding: 'utf8' });
    await new Promise((r) => setTimeout(r, 900));
    const result = evaluate(AUDIT);
    rows.push({
      device: width,
      page: name,
      overflow: result.overflowPx,
      offenders: result.offenders,
      small: result.smallTargets,
      clipped: result.clipped,
      tiny: result.tinyText,
    });
  }
}

const bad = rows.filter((r) => r.overflow > 0 || r.offenders.length > 0 || r.clipped.length > 0);
for (const r of rows) {
  const flag = r.overflow > 0 || r.offenders.length || r.clipped.length ? 'FAIL' : 'ok  ';
  console.log(
    `${flag} ${String(r.device).padStart(4)}  ${r.page.padEnd(15)} overflow=${String(r.overflow).padStart(3)}px` +
      ` smallTargets=${r.small.length} clipped=${r.clipped.length} tinyText=${r.tiny}`,
  );
  for (const o of r.offenders.slice(0, 3)) console.log(`        ↳ ${o}`);
  for (const c of r.clipped.slice(0, 3)) console.log(`        ✂ ${c}`);
}

console.log(`\n${rows.length - bad.length}/${rows.length} viewport+page combinations clean.`);
process.exit(bad.length ? 1 : 0);
