#!/usr/bin/env node
/* Rollcall server: SQLite storage, logins with roles, live multi-user sync, and an attendance API
   for face / RFID terminals (JSON push API and the ZKTeco/eSSL "ADMS" push protocol).
   No dependencies beyond Node 22+.  Start with:  node --no-warnings server.js                       */
process.env.TZ = process.env.TZ || 'Asia/Kolkata';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const PORT = +process.env.PORT || 8080;
const DB_PATH = process.env.ROLLCALL_DB || path.join(ROOT, 'data', 'rollcall.db');
const EXAMPLE = process.env.ROLLCALL_EXAMPLE !== '0';
const SESSION_DAYS = 14;

/* ---------- shared domain code (seed data + date helpers) from the front end ---------- */
const lib = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'src/data.js'), 'utf8') + '\n;this.seedState=seedState;this.ymd=ymd;this.toMin=toMin;this.fromMin=fromMin;this.pad=pad;this.addDays=addDays;this.setNow=m=>{NOW_MIN=m};', Object.assign(lib, { Date, Math, String, Object, Array, JSON }));
const { ymd, toMin, fromMin, addDays } = lib;
const today = () => ymd(new Date());
const hhmm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/* ---------- database ---------- */
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, emp TEXT, salt TEXT NOT NULL, hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS device_keys (device_id TEXT PRIMARY KEY, key_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS punches (id INTEGER PRIMARY KEY, emp TEXT, at TEXT NOT NULL, src TEXT, device TEXT, raw TEXT, result TEXT, created INTEGER NOT NULL);`);
const q = sql => db.prepare(sql);
const putKv = q('INSERT INTO kv (key, json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json');

/* In memory the state is one object; on disk every top-level key is a row and attendance is one row per day. */
let S = {}, version = 0;
function loadState() {
  const rows = q('SELECT key, json FROM kv').all();
  if (!rows.length) return false;
  S = { att: {} };
  for (const r of rows) {
    if (r.key === '_version') version = +JSON.parse(r.json);
    else if (r.key.startsWith('att:')) S.att[r.key.slice(4)] = JSON.parse(r.json);
    else S[r.key] = JSON.parse(r.json);
  }
  return true;
}
const dirty = new Set();
function touch(...keys) { keys.forEach(k => dirty.add(k)); }
function persist() {
  version++; dirty.add('_version');
  db.exec('BEGIN');
  try {
    for (const k of dirty) {
      if (k === '_version') putKv.run(k, JSON.stringify(version));
      else if (k.startsWith('att:')) putKv.run(k, JSON.stringify(S.att[k.slice(4)] || {}));
      else putKv.run(k, JSON.stringify(S[k]));
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  dirty.clear();
}
function seed() {
  const n = new Date(); lib.setNow(n.getHours() * 60 + n.getMinutes());
  S = lib.seedState();
  if (!EXAMPLE) Object.assign(S, { employees: [], att: {}, requests: [], loans: [], runs: [], announcements: [], devices: [], log: [] });
  S.log.unshift({ t: Date.now(), who: 'System', what: 'Rollcall server set up' });
  Object.keys(S).forEach(k => k === 'att' ? Object.keys(S.att).forEach(d => touch('att:' + d)) : touch(k));
  persist();
}
if (!loadState()) seed();

/* ---------- passwords, users, sessions ---------- */
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
function checkPw(user, pw) { const h = Buffer.from(hashPw(pw, user.salt), 'hex'); return crypto.timingSafeEqual(h, Buffer.from(user.hash, 'hex')); }
function createUser({ email, name, role, emp = null, password }) {
  const salt = crypto.randomBytes(16).toString('hex');
  return q('INSERT INTO users (email, name, role, emp, salt, hash, created) VALUES (?, ?, ?, ?, ?, ?, ?)').run(email.toLowerCase().trim(), name, role, emp, salt, hashPw(password, salt), Date.now()).lastInsertRowid;
}
if (!q('SELECT COUNT(*) n FROM users').get().n) {
  const email = process.env.ROLLCALL_ADMIN_EMAIL || 'admin@rollcall.local';
  const pw = process.env.ROLLCALL_ADMIN_PASSWORD || crypto.randomBytes(6).toString('base64url');
  createUser({ email, name: 'Administrator', role: 'principal', password: pw });
  const lines = [`  ${email}  /  ${pw}   (Principal, full access)`];
  if (EXAMPLE) {
    const find = n => (S.employees.find(e => e.name === n) || {}).id || null;
    [['hr@rollcall.local', 'Priya Kamble', 'hr'], ['accounts@rollcall.local', 'Ganesh Thorat', 'accounts'], ['hod@rollcall.local', 'Dr. Rajan Kulkarni', 'hod'], ['staff@rollcall.local', 'Sneha Patil', 'staff']]
      .forEach(([em, nm, role]) => { createUser({ email: em, name: nm, role, emp: find(nm), password: pw }); lines.push(`  ${em}  /  ${pw}   (${role})`); });
  }
  console.log('\nFirst start: sign in with\n' + lines.join('\n') + '\nChange these passwords under Roles & Access → Users.\n');
}
const userBy = id => q('SELECT * FROM users WHERE id = ?').get(id);
const pubUser = u => u && ({ id: u.id, email: u.email, name: u.name, role: u.role, emp: u.emp, active: !!u.active });
function sessionUser(req) {
  const m = /(?:^|;\s*)rc_session=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m) return null;
  const s = q('SELECT * FROM sessions WHERE token = ?').get(m[1]);
  if (!s || s.expires < Date.now()) return null;
  const u = userBy(s.user_id);
  return u && u.active ? u : null;
}
const role = u => (S.roles || []).find(r => r.id === u.role) || { p: {} };
const can = (u, mod, letters) => { const p = role(u).p[mod] || ''; return [...letters].some(l => p.includes(l)); };
const isStaff = u => u.role === 'staff';

/* ---------- what each person may read ---------- */
function stateFor(u) {
  if (!isStaff(u)) return S;
  const me = u.emp;
  const att = {}; for (const d in S.att) if (S.att[d][me]) att[d] = { [me]: S.att[d][me] };
  return { ...S, employees: S.employees.filter(e => e.id === me), att, requests: S.requests.filter(r => r.emp === me), loans: S.loans.filter(l => l.emp === me),
    runs: S.runs.map(r => ({ ...r, slips: r.slips && r.slips[me] ? { [me]: r.slips[me] } : {} })), announcements: S.announcements.filter(a => a.status === 'Published'), log: [], roles: S.roles.filter(r => r.id === 'staff') };
}

/* ---------- applying changes sent by the app ---------- */
const COLL = { employees: 'id', requests: 'id', loans: 'id', announcements: 'id', shifts: 'id', roles: 'id', devices: 'id', campuses: 'id', holidays: 'date', leaveTypes: 'id', runs: 'month' };
const WRITE = {
  employees: u => can(u, 'Employees', 'ce') || can(u, 'ID cards & devices', 'ce') || can(u, 'Attendance', 'e') || can(u, 'Shifts & roster', 'e'),
  loans: u => can(u, 'Loans & advances', 'ce') || can(u, 'Payroll', 'e') || can(u, 'Approvals', 'a'),
  announcements: u => can(u, 'Announcements', 'ce'), shifts: u => can(u, 'Shifts & roster', 'ce'), roles: u => can(u, 'Settings', 'e'),
  devices: u => can(u, 'ID cards & devices', 'ce'), campuses: u => can(u, 'Settings', 'e'), holidays: u => can(u, 'Leave & holidays', 'ce'),
  leaveTypes: u => can(u, 'Leave & holidays', 'ce'), runs: u => can(u, 'Payroll', 'ce'),
  college: u => can(u, 'Settings', 'e'), rules: u => can(u, 'Settings', 'e'), payslip: u => can(u, 'Settings', 'e'), modules: u => can(u, 'Settings', 'e'), statutory: u => can(u, 'Payroll', 'e'),
};
class Denied extends Error {}
function applyPatch(u, p) {
  const changed = [];
  for (const [key, value] of Object.entries(p.set || {})) {
    if (!WRITE[key] || COLL[key]) continue;
    if (!WRITE[key](u)) throw new Denied(`Your role cannot change ${key}`);
    S[key] = value; touch(key); changed.push(key);
  }
  for (const [key, { up = [], rm = [] }] of Object.entries(p.coll || {})) {
    const idk = COLL[key]; if (!idk) continue;
    const arr = S[key] || (S[key] = []);
    if (key === 'requests') {
      for (const item of up) {
        const cur = arr.find(x => x.id === item.id);
        if (!cur) { if (isStaff(u) && (item.emp !== u.emp || item.status !== 'pending')) throw new Denied('You can only raise your own requests'); arr.unshift(item); }
        else { if (!can(u, 'Approvals', 'a')) throw new Denied('Your role cannot approve requests'); Object.assign(cur, item, { decidedBy: u.name }); }
      }
      if (rm.length && !can(u, 'Approvals', 'a')) throw new Denied('Your role cannot remove requests');
    } else {
      if (!WRITE[key](u)) throw new Denied(`Your role cannot change ${key}`);
      for (const item of up) {
        const i = arr.findIndex(x => x[idk] === item[idk]);
        if (key === 'employees' && i < 0 && S.employees.some(e => e.code === item.code)) { const code = Math.max(S.nextCode, ...S.employees.map(e => e.code + 1)); item.code = code; item.id = 'e' + code; }
        if (i < 0) arr.push(item); else arr[i] = item;
      }
    }
    if (rm.length) S[key] = S[key].filter(x => !rm.includes(x[idk]));
    if (key === 'employees') { S.nextCode = Math.max(S.nextCode, ...S.employees.map(e => e.code + 1)); touch('nextCode'); }
    touch(key); changed.push(key);
  }
  for (const [day, empId, rec] of p.att || []) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) continue;
    const own = empId === u.emp;
    const ok = can(u, 'Attendance', 'e') || can(u, 'Approvals', 'a') || (own && (S.employees.find(e => e.id === empId) || {}).perms?.mobile && day === today());
    if (!ok) throw new Denied('Your role cannot change attendance');
    const d = (S.att[day] = S.att[day] || {});
    if (rec) d[empId] = rec; else delete d[empId];
    touch('att:' + day); changed.push('att');
  }
  if (Array.isArray(p.log) && p.log.length) {
    S.log = [...p.log.slice(0, 20).map(l => ({ t: Date.now(), who: u.name, what: String(l.what || '').slice(0, 300) })), ...S.log].slice(0, 2000);
    touch('log');
  }
  if (dirty.size) persist();
  return changed;
}

/* ---------- punches from terminals and the staff app ---------- */
function rebuild(rec) {
  const p = rec.p;
  rec.in = p[0]; rec.out = p.length > 1 && p.length % 2 === 0 ? p[p.length - 1] : '';
  let brk = 0; for (let i = 1; i + 1 < p.length; i += 2) brk += Math.max(0, toMin(p[i + 1]) - toMin(p[i]));
  rec.brk = brk; rec.onBreak = false; return rec;
}
function punch(emp, at, src, deviceName) {
  let day = ymd(at), t = hhmm(at);
  const shift = (S.shifts || []).find(s => s.id === emp.shift) || {};
  const prev = ymd(addDays(at, -1));
  const night = shift.start && toMin(shift.end) < toMin(shift.start);
  if (night && at.getHours() < 12 && S.att[prev] && S.att[prev][emp.id] && S.att[prev][emp.id].in) day = prev; // night shift ends next morning
  const d = (S.att[day] = S.att[day] || {});
  let rec = d[emp.id];
  if (!rec || rec.leave || !rec.in) rec = d[emp.id] = { p: [], src };
  if (!rec.p) rec.p = [rec.in, rec.out].filter(Boolean);
  const m = toMin(t) + (day !== ymd(at) ? 1440 : 0), mins = rec.p.map(x => { let v = toMin(x); if (day !== ymd(at) && v < toMin(rec.p[0])) v += 1440; return v; });
  if (mins.some(v => Math.abs(v - m) < 2)) return { action: 'duplicate', day, time: t };
  rec.p.push(t); rec.p.sort((a, b) => { const fa = toMin(a) < toMin(rec.p[0]) && night ? 1440 : 0, fb = toMin(b) < toMin(rec.p[0]) && night ? 1440 : 0; return toMin(a) + fa - toMin(b) - fb; });
  rebuild(rec); rec.src = rec.src || src;
  touch('att:' + day);
  if (deviceName) { const dv = S.devices.find(x => x.name === deviceName); if (dv) { dv.online = true; dv.sync = 0; dv.lastSeen = Date.now(); touch('devices'); } }
  return { action: rec.p.length % 2 ? 'in' : 'out', day, time: t };
}
function recordPunch(emp, at, src, device, raw) {
  const r = emp ? punch(emp, at, src, device) : { action: 'unknown' };
  q('INSERT INTO punches (emp, at, src, device, raw, result, created) VALUES (?, ?, ?, ?, ?, ?, ?)').run(emp ? emp.id : null, at.toISOString(), src, device || null, raw || null, r.action, Date.now());
  return r;
}
const findEmp = ({ card, code, employee }) => S.employees.find(e => e.status === 'active' && ((card && e.card && e.card.replace(/[^0-9A-F]/gi, '').toUpperCase() === String(card).replace(/[^0-9A-F]/gi, '').toUpperCase()) || (code != null && String(e.code) === String(code).trim()) || (employee && e.id === employee)));
const distanceM = (a, b, c, d) => { const R = 6371e3, r = x => (x * Math.PI) / 180; const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

/* Close punches nobody closed: at shift end for staff with auto punch-out, once the day is over. */
function autoPunchOut() {
  if (!S.rules || !S.rules.autoPunchOut) return;
  const t = today(); let n = 0;
  for (const day of Object.keys(S.att)) {
    if (day >= t) continue;
    for (const [id, rec] of Object.entries(S.att[day])) {
      const e = S.employees.find(x => x.id === id), sh = e && S.shifts.find(s => s.id === e.shift);
      if (!e || !rec.in || rec.out || !e.perms?.autoOut || !sh || !sh.end || toMin(sh.end) < toMin(sh.start)) continue;
      if (toMin(sh.end) <= toMin(rec.in)) continue;
      if (!rec.p) rec.p = [rec.in];
      if (rec.p.length % 2) { rec.p.push(sh.end); rebuild(rec); rec.auto = true; touch('att:' + day); n++; }
    }
  }
  if (n) { S.log.unshift({ t: Date.now(), who: 'System', what: `Auto punch-out closed ${n} open record${n > 1 ? 's' : ''} at shift end` }); touch('log'); persist(); }
}
setInterval(() => {
  autoPunchOut();
  let changed = false;
  for (const dv of S.devices || []) { if (dv.lastSeen) { const mins = Math.round((Date.now() - dv.lastSeen) / 6e4); const online = mins < 15; if (dv.online !== online || dv.sync !== mins) { dv.online = online; dv.sync = mins; changed = true; } } }
  if (changed) { touch('devices'); persist(); }
  q('DELETE FROM sessions WHERE expires < ?').run(Date.now());
}, 60e3).unref();
autoPunchOut();

/* ---------- HTTP ---------- */
const send = (res, code, body, headers = {}) => {
  const isStr = typeof body === 'string';
  res.writeHead(code, { 'Content-Type': isStr ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(isStr ? body : JSON.stringify(body));
};
const readBody = (req, limit = 8e6) => new Promise((ok, bad) => { let n = 0; const parts = []; req.on('data', c => { n += c.length; if (n > limit) { bad(new Error('too large')); req.destroy(); } else parts.push(c); }); req.on('end', () => ok(Buffer.concat(parts).toString('utf8'))); req.on('error', bad); });
const json = async req => { const t = await readBody(req); try { return t ? JSON.parse(t) : {}; } catch { throw new Error('Body is not valid JSON'); } };
const attempts = new Map();
function rateLimited(ip) { const now = Date.now(), a = (attempts.get(ip) || []).filter(t => now - t < 15 * 60e3); attempts.set(ip, a); return a.length >= 10; }
const devKey = id => (q('SELECT key_hash FROM device_keys WHERE device_id = ?').get(id) || {}).key_hash;
function deviceFromKey(key) { if (!key) return null; const h = crypto.createHash('sha256').update(key).digest('hex'); const row = q('SELECT device_id FROM device_keys WHERE key_hash = ?').get(h); return row && S.devices.find(d => d.id === row.device_id); }
const parseAt = v => { if (!v) return new Date(); const d = new Date(String(v).replace(' ', 'T')); return isNaN(d) ? null : d; };

/* ---------- Lookups (public APIs) and AI drafting ---------- */
// Bank branch from IFSC: Razorpay IFSC (github.com/razorpay/ifsc, listed in public-apis). PIN codes: India Post data via api.postalpincode.in.
const IFSC_API = (process.env.IFSC_API || 'https://ifsc.razorpay.com').replace(/\/$/, '');
const PIN_API = (process.env.PIN_API || 'https://api.postalpincode.in').replace(/\/$/, '');
// Any OpenAI-compatible endpoint, e.g. OmniRoute (github.com/diegosouzapw/OmniRoute) at http://localhost:20128/v1.
const AI = { base: (process.env.AI_BASE_URL || '').replace(/\/$/, ''), key: process.env.AI_API_KEY || '', model: process.env.AI_MODEL || '' };
const AI_ON = !!(AI.base && AI.model);
const lookups = new Map();
async function cachedFetch(key, url, shape) {
  const hit = lookups.get(key); if (hit && Date.now() - hit.t < 7 * 864e5) return hit.v;
  const r = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { Accept: 'application/json' } });
  if (r.status === 404) { const v = null; lookups.set(key, { t: Date.now(), v }); return v; }
  if (!r.ok) throw new Error('upstream ' + r.status);
  const v = shape(await r.json()); if (lookups.size > 5000) lookups.clear(); lookups.set(key, { t: Date.now(), v }); return v;
}
const offline = res => send(res, 502, { error: 'The lookup service could not be reached. Fill the details in by hand.' });
const aiHits = new Map();
function aiLimited(id) { const now = Date.now(), a = (aiHits.get(id) || []).filter(t => now - t < 10 * 60e3); aiHits.set(id, a); if (a.length >= 20) return true; a.push(now); return false; }
const AI_KINDS = {
  notice: 'You write short staff announcements for an Indian college. Plain, warm, professional English. Return JSON {"title": string, "body": string}. Title under 70 characters, body under 120 words. No markdown, no emoji, no placeholders in square brackets.',
  letter: 'You write formal HR letters for an Indian college. Return JSON {"body": string}: only the letter body paragraphs (no address block, date, salutation or signature), under 220 words, plain text, no markdown, no placeholders in square brackets.',
};

const routes = {
  'GET /api/me': (req, res, u) => send(res, 200, { server: 'rollcall', user: pubUser(u), version, now: Date.now(), tz: process.env.TZ, ai: AI_ON }),
  'GET /api/lookup/ifsc': async (req, res, u, url) => {
    const code = String(url.searchParams.get('code') || '').toUpperCase().trim();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) return send(res, 400, { error: 'An IFSC is 11 characters, like SBIN0000300.' });
    try {
      const v = await cachedFetch('ifsc:' + code, `${IFSC_API}/${code}`, j => ({ ifsc: code, bank: String(j.BANK || ''), branch: String(j.BRANCH || ''), address: String(j.ADDRESS || ''), city: String(j.CITY || j.DISTRICT || ''), state: String(j.STATE || '') }));
      return v ? send(res, 200, v) : send(res, 404, { error: `No bank branch has the IFSC ${code}.` });
    } catch (e) { return offline(res); }
  },
  'GET /api/lookup/pin': async (req, res, u, url) => {
    const pin = String(url.searchParams.get('pin') || '').trim();
    if (!/^[1-9][0-9]{5}$/.test(pin)) return send(res, 400, { error: 'A PIN code is 6 digits.' });
    try {
      const v = await cachedFetch('pin:' + pin, `${PIN_API}/pincode/${pin}`, j => {
        const po = (Array.isArray(j) && j[0] && j[0].Status === 'Success' && j[0].PostOffice) || [];
        return po.length ? { pin, district: String(po[0].District || ''), state: String(po[0].State || ''), offices: po.slice(0, 30).map(o => String(o.Name || '')) } : null;
      });
      return v ? send(res, 200, v) : send(res, 404, { error: `No post office has the PIN code ${pin}.` });
    } catch (e) { return offline(res); }
  },
  'POST /api/ai': async (req, res, u) => {
    if (!AI_ON) return send(res, 404, { error: 'AI drafting is not set up on this server.' });
    const { kind, prompt = '' } = await json(req);
    if (!AI_KINDS[kind]) return send(res, 400, { error: 'Unknown draft type.' });
    if (!(kind === 'notice' ? can(u, 'Announcements', 'ce') : can(u, 'Employees', 'ce'))) return send(res, 403, { error: 'Your role cannot write these.' });
    const ask = String(prompt).trim().slice(0, 2000); if (ask.length < 4) return send(res, 400, { error: 'Say what the draft should be about.' });
    if (aiLimited(u.id)) return send(res, 429, { error: 'That is a lot of drafts. Try again in a few minutes.' });
    try {
      const r = await fetch(`${AI.base}/chat/completions`, { method: 'POST', signal: AbortSignal.timeout(60000), headers: { 'Content-Type': 'application/json', ...(AI.key ? { Authorization: `Bearer ${AI.key}` } : {}) },
        body: JSON.stringify({ model: AI.model, max_tokens: 900, temperature: 0.5, messages: [{ role: 'system', content: AI_KINDS[kind] + ` The college is ${S.college.name}.` }, { role: 'user', content: ask }] }) });
      if (!r.ok) { console.warn('AI gateway', r.status, (await r.text()).slice(0, 300)); return send(res, 502, { error: 'The AI service did not answer. Try again, or write it yourself.' }); }
      const text = String((await r.json()).choices?.[0]?.message?.content || '');
      let out; try { out = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { out = kind === 'notice' ? { title: '', body: text } : { body: text }; }
      return send(res, 200, { title: String(out.title || '').slice(0, 200), body: String(out.body || '').slice(0, 5000) });
    } catch (e) { return send(res, 502, { error: 'The AI service did not answer. Try again, or write it yourself.' }); }
  },
  'POST /api/login': async (req, res) => {
    const ip = req.socket.remoteAddress;
    if (rateLimited(ip)) return send(res, 429, { error: 'Too many attempts. Wait 15 minutes and try again.' });
    const { email = '', password = '' } = await json(req);
    const u = q('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase().trim());
    if (!u || !u.active || !checkPw(u, String(password))) { attempts.get(ip).push(Date.now()); return send(res, 401, { error: 'That email and password do not match.' }); }
    const token = crypto.randomBytes(32).toString('base64url');
    q('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').run(token, u.id, Date.now() + SESSION_DAYS * 864e5);
    const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    send(res, 200, { user: pubUser(u) }, { 'Set-Cookie': `rc_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}${secure}` });
  },
  'POST /api/logout': (req, res) => { const m = /rc_session=([A-Za-z0-9_-]+)/.exec(req.headers.cookie || ''); if (m) q('DELETE FROM sessions WHERE token = ?').run(m[1]); send(res, 200, { ok: true }, { 'Set-Cookie': 'rc_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }); },
  'GET /api/state': (req, res, u, url) => { if (+url.searchParams.get('v') === version) return send(res, 200, { version, same: true }); send(res, 200, { version, state: stateFor(u) }); },
  'POST /api/patch': async (req, res, u) => {
    const p = await json(req);
    try { applyPatch(u, p); } catch (e) { if (e instanceof Denied) return send(res, 403, { error: e.message }); throw e; }
    send(res, 200, { version });
  },
  'POST /api/punch': async (req, res, u) => {
    const e = S.employees.find(x => x.id === u.emp);
    if (!e) return send(res, 400, { error: 'Your login is not linked to an employee record.' });
    if (!e.perms?.mobile) return send(res, 403, { error: 'Mobile punching is switched off for you. Use a campus terminal.' });
    const { lat, lng } = await json(req);
    const c = S.campuses.find(x => x.id === e.campus);
    if (e.perms.geo && c && c.geo && c.lat != null) {
      if (lat == null) return send(res, 400, { error: 'Allow location access to punch from your phone.' });
      const dist = distanceM(+lat, +lng, +c.lat, +c.lng);
      if (dist > c.radius) return send(res, 403, { error: `You are ${Math.round(dist)} m from ${c.name}. Punch within ${c.radius} m.` });
    }
    const r = recordPunch(e, new Date(), 'mobile', null, JSON.stringify({ lat, lng }));
    persist(); send(res, 200, { ...r, version });
  },
  'GET /api/users': (req, res, u) => { if (!can(u, 'Settings', 'e')) return send(res, 403, { error: 'Only administrators can manage users.' }); send(res, 200, { users: q('SELECT * FROM users ORDER BY name').all().map(pubUser) }); },
  'POST /api/users': async (req, res, u) => {
    if (!can(u, 'Settings', 'e')) return send(res, 403, { error: 'Only administrators can manage users.' });
    const b = await json(req);
    if (!b.email || !b.name || !b.role || !b.password || String(b.password).length < 8) return send(res, 400, { error: 'Fill in name, email and role, and a password of at least 8 characters.' });
    if (q('SELECT id FROM users WHERE email = ?').get(String(b.email).toLowerCase().trim())) return send(res, 409, { error: 'A user with that email already exists.' });
    createUser(b); S.log.unshift({ t: Date.now(), who: u.name, what: `Created login for ${b.name} (${b.role})` }); touch('log'); persist();
    send(res, 200, { ok: true });
  },
  'PATCH /api/users': async (req, res, u, url) => {
    if (!can(u, 'Settings', 'e')) return send(res, 403, { error: 'Only administrators can manage users.' });
    const id = +url.searchParams.get('id'), t = userBy(id), b = await json(req);
    if (!t) return send(res, 404, { error: 'No such user.' });
    if (id === u.id && (b.active === false || (b.role && b.role !== u.role))) return send(res, 400, { error: 'You cannot disable or demote your own login.' });
    if (b.password != null) { if (String(b.password).length < 8) return send(res, 400, { error: 'Use at least 8 characters.' }); const salt = crypto.randomBytes(16).toString('hex'); q('UPDATE users SET salt = ?, hash = ? WHERE id = ?').run(salt, hashPw(String(b.password), salt), id); q('DELETE FROM sessions WHERE user_id = ? AND user_id != ?').run(id, u.id); }
    if (b.role) q('UPDATE users SET role = ? WHERE id = ?').run(b.role, id);
    if (b.name) q('UPDATE users SET name = ? WHERE id = ?').run(b.name, id);
    if ('emp' in b) q('UPDATE users SET emp = ? WHERE id = ?').run(b.emp || null, id);
    if (b.active != null) { q('UPDATE users SET active = ? WHERE id = ?').run(b.active ? 1 : 0, id); if (!b.active) q('DELETE FROM sessions WHERE user_id = ?').run(id); }
    S.log.unshift({ t: Date.now(), who: u.name, what: `Updated login of ${t.name}` }); touch('log'); persist();
    send(res, 200, { ok: true });
  },
  'POST /api/device-key': async (req, res, u, url) => {
    if (!can(u, 'ID cards & devices', 'ce')) return send(res, 403, { error: 'Your role cannot manage devices.' });
    const id = url.searchParams.get('id'); if (!S.devices.find(d => d.id === id)) return send(res, 404, { error: 'Save the device first.' });
    const key = 'rcd_' + crypto.randomBytes(24).toString('base64url');
    q('INSERT INTO device_keys (device_id, key_hash) VALUES (?, ?) ON CONFLICT(device_id) DO UPDATE SET key_hash = excluded.key_hash').run(id, crypto.createHash('sha256').update(key).digest('hex'));
    send(res, 200, { key });
  },
  'GET /api/device-status': (req, res, u) => send(res, 200, { keys: Object.fromEntries((S.devices || []).map(d => [d.id, !!devKey(d.id)])), recent: q('SELECT * FROM punches ORDER BY id DESC LIMIT 30').all() }),
  /* Terminal push API. Header X-Device-Key. Body {card|code, time?, method?} or {punches:[...]} for offline batches. */
  'POST /api/device/punch': async (req, res) => {
    const dv = deviceFromKey(req.headers['x-device-key']);
    if (!dv) return send(res, 401, { error: 'Unknown or missing device key.' });
    const b = await json(req), list = Array.isArray(b.punches) ? b.punches : [b];
    const out = list.slice(0, 5000).map(p => { const at = parseAt(p.time); if (!at) return { error: 'bad time' }; const e = findEmp(p); const r = recordPunch(e, at, p.method === 'face' ? 'face' : p.method === 'mobile' ? 'mobile' : p.card ? 'card' : 'face', dv.name, JSON.stringify(p)); return e ? { ...r, name: e.name, code: e.code } : { error: 'No active employee with that card or code' }; });
    dv.pending = 0; dv.online = true; dv.lastSeen = Date.now(); dv.sync = 0; touch('devices'); persist();
    send(res, 200, Array.isArray(b.punches) ? { results: out } : out[0]);
  },
};

/* ZKTeco / eSSL / Realtime terminals in "ADMS" (push) mode post attendance logs here. Set the device's
   server address to this host and its serial number (SN) on the device record. */
async function adms(req, res, url) {
  const sn = url.searchParams.get('SN') || '';
  const dv = (S.devices || []).find(d => d.sn && d.sn === sn);
  if (dv) { dv.online = true; dv.lastSeen = Date.now(); dv.sync = 0; touch('devices'); }
  if (url.pathname === '/iclock/cdata' && req.method === 'GET')
    return send(res, 200, `GET OPTION FROM: ${sn}\nATTLOGStamp=None\nOPERLOGStamp=9999\nATTPHOTOStamp=None\nErrorDelay=30\nDelay=10\nTransTimes=00:00;14:05\nTransInterval=1\nTransFlag=TransData AttLog\nTimeZone=5.5\nRealtime=1\nEncrypt=None\n`);
  if (url.pathname === '/iclock/cdata' && req.method === 'POST') {
    const body = await readBody(req, 2e7);
    if (!dv) { console.warn(`ADMS: ignored data from unregistered device SN ${sn}`); return send(res, 200, 'OK'); }
    let n = 0;
    if ((url.searchParams.get('table') || '').toUpperCase() === 'ATTLOG') {
      for (const line of body.split(/\r?\n/)) {
        const [pin, when, , verify] = line.split('\t'); if (!pin || !when) continue;
        const at = parseAt(when); if (!at) continue;
        recordPunch(findEmp({ code: pin }), at, verify === '15' ? 'face' : verify === '4' ? 'card' : 'face', dv.name, line); n++;
      }
    }
    persist(); return send(res, 200, `OK: ${n}`);
  }
  if (dv) persist();
  return send(res, 200, 'OK');
}

const INDEX = path.join(ROOT, 'dist', 'index.html');
/* The Next.js app (web/, built with `npm run build:web`) is a static export in web/out. Without it the server falls back
   to the single-file app in dist/. The single-file app stays reachable at /classic. */
const WEB = path.join(ROOT, 'web', 'out');
const HAS_WEB = fs.existsSync(path.join(WEB, 'index.html'));
const HTML_HEADERS = { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'X-Content-Type-Options': 'nosniff' };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
function webFile(pathname) {
  let p; try { p = decodeURIComponent(pathname); } catch (e) { return null; }
  if (p.includes('\0')) return null;
  // Next's static export writes /app as app.html beside an app/ folder, so /app/ must fall back to app.html.
  const tries = p.endsWith('/') ? [p + 'index.html', p.slice(0, -1) + '.html'] : [p, p + '.html', p + '/index.html'];
  for (const t of tries) {
    const f = path.resolve(WEB, '.' + t);
    if (f !== WEB && !f.startsWith(WEB + path.sep)) return null;
    try { if (fs.statSync(f).isFile()) return f; } catch (e) {}
  }
  return null;
}
function sendFile(res, f) {
  const ext = path.extname(f), html = ext === '.html';
  const headers = html ? { ...HTML_HEADERS, 'Cache-Control': 'no-cache' } : { 'Content-Type': MIME[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': f.includes(`${path.sep}_next${path.sep}static${path.sep}`) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' };
  res.writeHead(200, headers); fs.createReadStream(f).pipe(res);
}
if (AI_ON) console.log(`AI drafting on: ${AI.model} via ${AI.base}`);
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  try {
    if (url.pathname.startsWith('/iclock/')) return await adms(req, res, url);
    if (url.pathname.startsWith('/api/')) {
      const fn = routes[`${req.method} ${url.pathname}`];
      if (!fn) return send(res, 404, { error: 'Not found' });
      const open = ['/api/me', '/api/login', '/api/logout', '/api/device/punch'].includes(url.pathname);
      const u = sessionUser(req);
      if (!open && !u) return send(res, 401, { error: 'Sign in first.' });
      if (req.method !== 'GET' && !url.pathname.startsWith('/api/device/') && req.headers['x-rollcall'] !== '1') return send(res, 400, { error: 'Missing X-Rollcall header.' });
      return await fn(req, res, u, url);
    }
    if (req.method === 'GET' && url.pathname === '/gradient.js')
      return send(res, 200, fs.readFileSync(path.join(ROOT, 'dist', 'gradient.js'), 'utf8'), { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=86400' });
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (url.pathname === '/classic' || (!HAS_WEB && (url.pathname === '/' || url.pathname === '/index.html')))
        return send(res, 200, fs.readFileSync(INDEX, 'utf8'), HTML_HEADERS);
      if (HAS_WEB) { const f = webFile(url.pathname); if (f) return sendFile(res, f); }
    }
    send(res, 404, 'Not found');
  } catch (e) { console.error(e); if (!res.headersSent) send(res, 500, { error: 'Something went wrong on the server. Try again.' }); }
}).listen(PORT, () => console.log(`Rollcall running on http://localhost:${PORT}  (database: ${DB_PATH}, time zone: ${process.env.TZ})`));
