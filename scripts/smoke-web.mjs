/* Smoke test for the Next.js app (web/out, served at /app): starts Rollcall on a throwaway database and drives it with agent-browser.
   cd web && npm run build && cd .. && npm run test:smoke:web
   Uses agent-browser's own Chrome (run `npx agent-browser install` once), or AGENT_BROWSER_EXECUTABLE_PATH if set. */
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
if (!existsSync(path.join(ROOT, 'web', 'out', 'app.html'))) { console.error('web/out is missing: run `npm run build` in web/ first.'); process.exit(1); }
const PORT = process.env.SMOKE_PORT || '8198', BASE = `http://localhost:${PORT}`;
const PASS = 'smoke-test-pass', SESSION = `rollcall-web-smoke-${process.pid}`;
const dir = mkdtempSync(path.join(tmpdir(), 'rollcall-web-smoke-'));
const shots = path.join(ROOT, 'test-results'); mkdirSync(shots, { recursive: true });
const AB = path.join(ROOT, 'node_modules', '.bin', 'agent-browser');

const server = spawn(process.execPath, ['--no-warnings', 'server.js'], { cwd: ROOT, env: { ...process.env, PORT, ROLLCALL_DB: path.join(dir, 'smoke.db'), ROLLCALL_ADMIN_PASSWORD: PASS }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, no) => { server.stdout.on('data', d => String(d).includes('running on') && ok()); server.on('exit', c => no(new Error('server exited ' + c))); });

const ab = (...args) => execFileSync(AB, ['--session', SESSION, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 }).trim();
const js = code => ab('eval', code).replace(/^"|"$/g, '');
let failed = 0;
const step = (name, fn) => { try { const r = fn(); console.log(`ok   ${name}${r ? ' — ' + r : ''}`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${(e.stderr || e.message || '').toString().trim().split('\n').slice(0, 4).join('\n     ')}`); } };
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const VIEWS = [['employees', 'Employees'], ['attendance', 'Attendance'], ['shifts', 'Shifts'], ['leave', 'Leave'], ['approvals', 'Approvals'], ['payroll', 'Payroll'], ['loans', 'Loans'],
  ['idcards', 'ID Cards'], ['notices', 'Announcements'], ['letters', 'Letters'], ['reports', 'Reports'], ['staffapp', 'Staff App'], ['roles', 'Roles'], ['activity', 'Activity'], ['setup', 'Settings']];

try {
  step('landing page loads', () => { ab('open', BASE); return ab('get', 'title'); });
  step('sign-in page loads', () => { ab('open', BASE + '/app'); ab('wait', '#lg-email'); });
  step('wrong password is refused', () => { ab('fill', '#lg-email', 'admin@rollcall.local'); ab('fill', '#lg-pass', 'wrong'); ab('click', '#lg-go'); ab('wait', '#lg-err', '--state', 'visible'); const t = ab('get', 'text', '#lg-err'); expect(/password/i.test(t), t); return t; });
  step('admin signs in', () => { ab('fill', '#lg-pass', PASS); ab('click', '#lg-go'); ab('wait', '.hero h1'); return ab('get', 'text', '.hero h1'); });
  step('dashboard shows staff count', () => { const t = ab('get', 'text', '.hero'); expect(/staff/i.test(t), t); ab('screenshot', path.join(shots, 'smoke-web-dashboard.png')); });
  for (const [v, title] of VIEWS)
    step(`${title} opens by direct link`, () => { ab('open', `${BASE}/app/${v}`); ab('wait', 'main h1'); const t = ab('get', 'text', 'main h1'); expect(t.startsWith(title), `heading says "${t}"`); return t; });
  step('trailing-slash link works', () => { ab('open', `${BASE}/app/`); ab('wait', '.hero h1'); });
  step('search opens a profile', () => { ab('fill', '.search input', 'Anita'); ab('press', 'Enter'); ab('wait', '.sheet.on'); ab('press', 'Escape'); ab('wait', '300'); expect(js(`!!document.querySelector('.sheet.on')`) === 'false', 'sheet still open'); });
  step('approving a request is saved', () => {
    ab('open', `${BASE}/app/approvals`); ab('wait', 'main h1');
    const n = () => Number(js(`document.querySelectorAll('main .acts button').length`));
    const before = n(); expect(before > 0, 'no pending requests'); js(`[...document.querySelectorAll('main .acts button')].find(b => /approve/i.test(b.textContent)).click()`); ab('wait', '1200');
    ab('open', `${BASE}/app/approvals`); ab('wait', 'main h1'); ab('wait', '600'); const after = n(); expect(after === before - 2, `${before / 2} → ${after / 2} pending`); return `${before / 2} → ${after / 2} pending`;
  });
  step('no JavaScript errors', () => { const e = ab('errors'); expect(!e || /no (page )?errors/i.test(e), e); });
  step('sign out returns to sign-in', () => { ab('click', '#logout-btn'); ab('wait', '#lg-email'); });
} finally {
  try { ab('close'); } catch (e) {}
  server.kill(); rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} step(s) failed` : `\nWeb smoke test passed. Screenshot: test-results/smoke-web-dashboard.png`);
process.exit(failed ? 1 : 0);
