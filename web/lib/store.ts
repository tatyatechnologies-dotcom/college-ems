/* The app's data lives in one external store (read with useSyncExternalStore, see lib/hooks.ts).
   Offline it is saved to localStorage; with a server it is diffed and sent as patches, and polled for changes
   made by other people. Components never mutate state directly: they call store.mutate(draft => …). */
import type { State, Ctx, User } from './types';
import { seedState } from './seed';
import { api } from './api';
import { demoNow, collegeNow } from './format';

const STORE_KEY = 'rollcall-v1';
const SYNC_COLL: Record<string, string> = { employees: 'id', requests: 'id', loans: 'id', announcements: 'id', shifts: 'id', roles: 'id', devices: 'id', campuses: 'id', holidays: 'date', leaveTypes: 'id', runs: 'month' };
const SKIP = new Set(['att', 'log', 'touched', 'seedDay', 'v', 'nextCode']);
const clone = <T,>(x: T): T => structuredClone(x);

export type Mode = 'loading' | 'offline' | 'signin' | 'server';
export interface Session { mode: Mode; me: User | null; tz: string | null; ai: boolean; error?: string }

type Patch = { set: Record<string, unknown>; coll: Record<string, { up: unknown[]; rm: unknown[] }>; att: [string, string, unknown][]; log: unknown[] };
export function diffState(a: State, b: State): Patch | null {
  const p: Patch = { set: {}, coll: {}, att: [], log: [] }; let n = 0;
  const A = a as any, B = b as any;
  for (const k of Object.keys(B)) {
    if (SKIP.has(k)) continue;
    const idk = SYNC_COLL[k];
    if (idk) {
      const old = new Map<unknown, string>((A[k] || []).map((x: any) => [x[idk], JSON.stringify(x)]));
      const up = (B[k] || []).filter((x: any) => old.get(x[idk]) !== JSON.stringify(x));
      const keep = new Set((B[k] || []).map((x: any) => x[idk]));
      const rm = [...old.keys()].filter(id => !keep.has(id));
      if (up.length || rm.length) { p.coll[k] = { up, rm }; n++; }
    } else if (JSON.stringify(A[k]) !== JSON.stringify(B[k])) { p.set[k] = B[k]; n++; }
  }
  const days = new Set([...Object.keys(a.att || {}), ...Object.keys(b.att || {})]);
  for (const d of days) {
    const x = (a.att || {})[d] || {}, y = (b.att || {})[d] || {};
    for (const e of new Set([...Object.keys(x), ...Object.keys(y)])) if (JSON.stringify(x[e]) !== JSON.stringify(y[e])) { p.att.push([d, e, y[e] || null]); n++; }
  }
  const first = (a.log || [])[0], cut = first ? (b.log || []).findIndex(l => l.t === first.t && l.what === first.what) : (b.log || []).length;
  p.log = (b.log || []).slice(0, cut < 0 ? 0 : cut); n += p.log.length;
  return n ? p : null;
}

type Listener = () => void;
function emitter() { const ls = new Set<Listener>(); return { sub: (l: Listener) => { ls.add(l); return () => { ls.delete(l); }; }, emit: () => ls.forEach(l => l()) }; }

/* ---------- toasts ---------- */
export interface Toast { id: number; msg: string }
const tEm = emitter(); let toasts: Toast[] = []; let tid = 0;
export const toastStore = { sub: tEm.sub, get: () => toasts };
export function toast(msg: string) { const id = ++tid; toasts = [...toasts, { id, msg }]; tEm.emit(); setTimeout(() => { toasts = toasts.filter(t => t.id !== id); tEm.emit(); }, 2600); }

/* ---------- data ---------- */
const em = emitter();
let ctx: Ctx | null = null;
let session: Session = { mode: 'loading', me: null, tz: null, ai: false };
const sEm = emitter();
const srv = { version: 0, synced: null as State | null, timer: 0 as any, busy: false, sheetOpen: false };

function loadLocal(today: string): State {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) { const p = JSON.parse(raw) as State; if (p && p.v === 1 && p.seedDay === today) return p; if (p && p.v === 1 && p.touched) { p.seedDay = today; if (!p.att[today]) p.att[today] = {}; return p; } }
  } catch {}
  const { now } = demoNow(); const s = seedState(today, now); s.seedDay = today; return s;
}
function saveLocal() { if (!ctx) return; try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...ctx.S, touched: true })); } catch {} }

function setCtx(next: Partial<Ctx>) { ctx = { ...(ctx as Ctx), ...next }; em.emit(); }
function setSession(next: Partial<Session>) { session = { ...session, ...next }; sEm.emit(); }

export const store = {
  sub: em.sub,
  get: () => ctx,
  session: { sub: sEm.sub, get: () => session },

  startOffline() { const { today, now } = demoNow(); ctx = { S: loadLocal(today), today, now }; setSession({ mode: 'offline', me: null }); em.emit(); },
  needSignIn(tz: string | null, ai: boolean, error?: string) { setSession({ mode: 'signin', tz, ai, error }); },
  async startServer(me: User, tz: string | null, ai: boolean) {
    const st = await api<{ state: State; version: number }>('GET', '/api/state');
    const { today, now } = collegeNow(tz);
    srv.version = st.version; srv.synced = clone(st.state);
    ctx = { S: st.state, today, now };
    setSession({ mode: 'server', me, tz, ai, error: undefined }); em.emit();
  },

  /* Change state: fn edits a copy. msg shows a toast; log adds an activity entry. */
  mutate(fn: (draft: State) => void, msg?: string, log?: string) {
    if (!ctx) return;
    const draft = clone(ctx.S); fn(draft);
    if (log) { draft.log.unshift({ t: Date.now(), who: session.me?.name || 'You', what: log }); draft.log = draft.log.slice(0, 200); }
    setCtx({ S: draft });
    if (session.mode === 'server') this.schedule(); else saveLocal();
    if (msg) toast(msg);
  },
  /* Offline only: throw away local changes and start again from the example data. */
  resetOffline() { if (session.mode !== 'offline' || !ctx) return; try { localStorage.removeItem(STORE_KEY); } catch {} const { now } = demoNow(); const s = seedState(ctx.today, now); s.seedDay = ctx.today; setCtx({ S: s }); },
  /* Server only: send pending edits now (e.g. before an API call that depends on them). */
  async flushNow() { clearTimeout(srv.timer); srv.timer = 0; await this.flush(); },
  tick() { if (!ctx) return; const c = session.mode === 'server' ? collegeNow(session.tz) : { ...demoNow() }; if (session.mode === 'server' && c.today !== ctx.today) { location.reload(); return; } if (c.now !== ctx.now) setCtx({ now: c.now }); },
  setSheetOpen(v: boolean) { srv.sheetOpen = v; },

  schedule() { clearTimeout(srv.timer); srv.timer = setTimeout(() => store.flush(), 350); },
  async flush(): Promise<void> {
    if (!ctx || !srv.synced) return;
    if (srv.busy) { this.schedule(); return; }
    const p = diffState(srv.synced, ctx.S); if (!p) return;
    srv.busy = true; const snap = clone(ctx.S);
    try {
      const r = await api<{ version: number }>('POST', '/api/patch', p);
      srv.synced = snap; const expected = srv.version + 1; srv.version = r.version;
      if (r.version !== expected) { srv.busy = false; await this.pull(true); }
    } catch (e: any) { if (e.message !== 'Signed out') { toast(e.message); srv.busy = false; await this.pull(true, true); } }
    srv.busy = false;
  },
  async pull(force = false, revert = false) {
    if (session.mode !== 'server' || !ctx || !srv.synced) return;
    if (!revert && (srv.busy || (srv.timer && diffState(srv.synced, ctx.S)))) return;
    if (!force && srv.sheetOpen) return;
    try {
      const r = await api<{ same?: boolean; state: State; version: number }>('GET', '/api/state?v=' + (revert ? -1 : srv.version));
      if (r.same) return;
      srv.synced = clone(r.state); srv.version = r.version; setCtx({ S: r.state });
    } catch {}
  },
};
