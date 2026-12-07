/* Smoke test for the classic single-file app (served at /classic): starts Rollcall on a throwaway database and drives it with agent-browser (Apache-2.0, github.com/vercel-labs/agent-browser).
   npm run test:smoke
   Uses agent-browser's own Chrome (run `npx agent-browser install` once), or AGENT_BROWSER_EXECUTABLE_PATH if set. */
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const PORT = process.env.SMOKE_PORT || '8199', BASE = `http://localhost:${PORT}`;
const PASS = 'smoke-test-pass', SESSION = `rollcall-smoke-${process.pid}`;
const dir = mkdtempSync(path.join(tmpdir(), 'rollcall-smoke-'));
const shots = path.join(ROOT, 'test-results'); mkdirSync(shots, { recursive: true });
const AB = path.join(ROOT, 'node_modules', '.bin', 'agent-browser');

const server = spawn(process.execPath, ['--no-warnings', 'server.js'], { cwd: ROOT, env: { ...process.env, PORT, ROLLCALL_DB: path.join(dir, 'smoke.db'), ROLLCALL_ADMIN_PASSWORD: PASS }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, no) => { server.stdout.on('data', d => String(d).includes('running on') && ok()); server.on('exit', c => no(new Error('server exited ' + c))); });

const ab = (...args) => execFileSync(AB, ['--session', SESSION, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 }).trim();
let failed = 0;
const step = (name, fn) => { try { const r = fn(); console.log(`ok   ${name}${r ? ' — ' + r : ''}`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${(e.stderr || e.message || '').toString().trim().split('\n').slice(0, 4).join('\n     ')}`); } };
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

try {
  step('sign-in page loads', () => { ab('open', BASE + '/classic'); ab('wait', '#lg-email'); return ab('get', 'title'); });
  step('wrong password is refused', () => { ab('fill', '#lg-email', 'admin@rollcall.local'); ab('fill', '#lg-pass', 'wrong'); ab('click', '#lg-go'); ab('wait', '#lg-err', '--state', 'visible'); const t = ab('get', 'text', '#lg-err'); expect(/password/i.test(t), t); return t; });
  step('admin signs in', () => { ab('fill', '#lg-pass', PASS); ab('click', '#lg-go'); ab('wait', '#nav a'); return ab('get', 'text', '.hero h1'); });
  step('dashboard shows staff count', () => { const t = ab('get', 'text', '.hero'); expect(/staff/i.test(t), t); ab('screenshot', path.join(shots, 'smoke-dashboard.png')); });
  for (const [v, sel] of [['employees', 'Employees'], ['attendance', 'Attendance'], ['leave', 'Leave'], ['payroll', 'Payroll'], ['reports', 'Reports'], ['setup', 'Settings'], ['roles', 'Roles'], ['idcards', 'ID Cards']])
    step(`${sel} opens`, () => { ab('eval', `location.hash='${v}'`); ab('wait', `#nav a.on[href="#${v}"]`); const t = ab('get', 'text', '#crumb'); expect(t.startsWith(sel), `crumb says "${t}"`); return ab('get', 'text', '.page-head h1'); });
  step('no JavaScript errors', () => { const e = ab('errors'); expect(!e || /no (page )?errors/i.test(e), e); });
  step('sign out returns to sign-in', () => { ab('click', '#logout-btn'); ab('wait', '#lg-email'); });
} finally {
  try { ab('close'); } catch (e) {}
  server.kill(); rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} step(s) failed` : `\nSmoke test passed. Screenshot: test-results/smoke-dashboard.png`);
process.exit(failed ? 1 : 0);
