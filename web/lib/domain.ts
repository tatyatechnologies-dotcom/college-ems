/* Domain rules: attendance status, payroll maths, leave. Every function is pure: it takes the state and the
   college clock (Ctx) and returns a value. Mutations live in lib/actions.ts. */
import type { Ctx, Employee, AttRec, State, Request, LeaveType, Tone } from './types';
import { toMin, parseYmd, pad, monthKey, addDays, ymd } from './format';

export const emp = (S: State, id: string | null | undefined) => S.employees.find(e => e.id === id);
export const shiftOf = (S: State, e: Employee) => S.shifts.find(s => s.id === e.shift) || S.shifts[0];
export const campusOf = (S: State, e: Employee) => S.campuses.find(c => c.id === e.campus) || S.campuses[0];
export const active = (S: State) => S.employees.filter(e => e.status === 'active');
export const depts = (S: State) => [...new Set(S.employees.map(e => e.dept))].sort();
export const isHoliday = (S: State, ds: string) => S.holidays.find(h => h.on && h.date === ds);
export const rec = (S: State, ds: string, id: string): AttRec | undefined => (S.att[ds] || {})[id];

export const CATS: [string, string][] = [['all', 'All'], ['Teaching', 'Teaching'], ['Non-teaching', 'Non-teaching'], ['Support', 'Support']];
export const byCat = (list: Employee[], c?: string) => (c && c !== 'all' ? list.filter(e => e.cat === c) : list);
export const SRC_LABEL: Record<string, string> = { face: 'Face', card: 'RFID card', mobile: 'Mobile app', manual: 'Manual' };
export const CODE_TONE: Record<string, Tone> = { P: 'g', HD: 'o', A: 'r', L: 'p', WO: 'n', H: 't', NI: 'n', MP: 'o', '–': 'n' };

/* ---------- attendance ---------- */
export function worked(c: Ctx, r: AttRec | undefined, ds: string) {
  if (!r || !r.in) return 0;
  const a = toMin(r.in); let b: number;
  if (r.out) { b = toMin(r.out); if (b < a) b += 1440; }
  else if (ds === c.today) { b = r.prevNight ? a : Math.max(a, c.now); }
  else return 0;
  return Math.max(0, b - a - (r.brk || 0));
}

export interface DayStatus { code: string; label: string; tone: Tone; live?: boolean }
/* One code per person per day. P present, HD half day, A absent, L leave, WO week off, H holiday, NI not in yet, MP missing punch. */
export function dayStatus(c: Ctx, e: Employee, ds: string): DayStatus {
  const { S } = c; const r = rec(S, ds, e.id); const d = parseYmd(ds);
  if (r && r.leave) return { code: 'L', label: r.leave, tone: 'p' };
  if (r && r.in) {
    if (!r.out) return ds === c.today ? { code: 'P', label: r.onBreak ? 'On break' : 'Working', tone: r.onBreak ? 'o' : 'g', live: true } : { code: 'MP', label: 'Missing punch', tone: 'o' };
    if (e.salaryType === 'hourly') return { code: 'P', label: 'Present', tone: 'g' };
    const w = worked(c, r, ds) / 60;
    if (w >= S.rules.fullHours) return { code: 'P', label: 'Present', tone: 'g' };
    if (w >= S.rules.halfHours) return { code: 'HD', label: 'Half day', tone: 'o' };
    return { code: 'A', label: 'Short hours', tone: 'r' };
  }
  if (isHoliday(S, ds)) return { code: 'H', label: 'Holiday', tone: 't' };
  if (e.weekOff.includes(d.getDay())) return { code: 'WO', label: 'Week off', tone: 'n' };
  if (e.salaryType === 'hourly') return { code: '–', label: 'No lecture', tone: 'n' };
  if (ds === c.today) return { code: 'NI', label: 'Not in yet', tone: 'n' };
  if (ds > c.today) return { code: '', label: '', tone: 'n' };
  return { code: 'A', label: 'Absent', tone: 'r' };
}
export function isLate(S: State, e: Employee, r: AttRec | undefined) { const sh = shiftOf(S, e); return !!(r && r.in && sh.start && toMin(r.in) > toMin(sh.start) + S.rules.grace); }

export function todayStats(c: Ctx) {
  const list = active(c.S); const day = c.S.att[c.today] || {};
  let inNow = 0, brk = 0, leave = 0, notIn = 0, left = 0, late = 0;
  list.forEach(e => { const r = day[e.id], st = dayStatus(c, e, c.today); if (st.code === 'L') leave++; else if (r && r.in) { if (r.out) left++; else if (r.onBreak) brk++; else inNow++; if (isLate(c.S, e, r)) late++; } else if (st.code === 'NI') notIn++; });
  return { total: list.length, inNow, brk, leave, notIn, left, late, pendingBio: list.filter(e => !e.face && !e.card).length, checkedIn: inNow + brk + left };
}

/* Last working days with attendance %, oldest first (for the trend chart). */
export function weekTrend(c: Ctx) {
  const days: string[] = [];
  for (let d = addDays(parseYmd(c.today), -1); days.length < 7; d = addDays(d, -1)) { const ds = ymd(d); if (!c.S.att[ds]) break; if (d.getDay() === 0 || isHoliday(c.S, ds)) continue; days.unshift(ds); }
  return days.map(ds => { const due = active(c.S).filter(e => e.salaryType !== 'hourly' && !e.weekOff.includes(parseYmd(ds).getDay())); const p = due.filter(e => ['P', 'HD', 'MP'].includes(dayStatus(c, e, ds).code)).length; return { ds, pct: due.length ? Math.round((p / due.length) * 100) : 0 }; });
}

/* ---------- payroll ---------- */
export function monthDays(c: Ctx, k: string) { const [y, m] = k.split('-').map(Number); const n = new Date(y, m, 0).getDate(); const out: string[] = []; for (let d = 1; d <= n; d++) { const ds = `${k}-${pad(d)}`; if (ds <= c.today) out.push(ds); } return { all: n, days: out }; }
export function payMonths(c: Ctx) { const T = parseYmd(c.today); return [0, 1, 2].map(i => monthKey(new Date(T.getFullYear(), T.getMonth() - i, 1))).filter(k => Object.keys(c.S.att).some(d => d.startsWith(k))); }

export interface PayRow {
  e: Employee; c: { P: number; HD: number; A: number; L: number; LWP: number; WO: number; H: number; late: number; mins: number; ot: number };
  days: number; all: number; hours?: number; paidDays: number; unpaid?: number; perDay: number;
  basic: number; hra: number; da: number; special: number; earned: number; ot: number;
  pf: number; esi: number; pt: number; tds: number; penalty: number; grossEarn: number; loan: number; deduct: number; net: number;
}
export function payrollRow(cx: Ctx, e: Employee, k: string): PayRow {
  const { S } = cx; const { all, days } = monthDays(cx, k);
  const c = { P: 0, HD: 0, A: 0, L: 0, LWP: 0, WO: 0, H: 0, late: 0, mins: 0, ot: 0 };
  const sh = shiftOf(S, e);
  days.forEach(ds => {
    const r = rec(S, ds, e.id), st = dayStatus(cx, e, ds);
    if (st.code === 'L') { const lt = S.leaveTypes.find(t => t.id === st.label); if (lt && !lt.paid) c.LWP++; else c.L++; }
    else if (st.code === 'P' || st.code === 'MP') c.P++; else if (st.code === 'HD') c.HD++; else if (st.code === 'WO') c.WO++; else if (st.code === 'H') c.H++; else if (st.code === 'A' || st.code === 'NI') c.A++;
    if (r && r.in) { const w = worked(cx, r, ds); c.mins += w; if (isLate(S, e, r)) c.late++; if (sh.start && r.out) { let len = toMin(sh.end) - toMin(sh.start); if (len < 0) len += 1440; const extra = w + (r.brk || 0) - len; if (extra > 30) c.ot += extra; } }
  });
  const r = { e, c, days: days.length, all } as PayRow;
  if (e.salaryType === 'hourly') {
    r.hours = Math.round(c.mins / 6) / 10; r.paidDays = c.P; r.perDay = 0; r.basic = 0; r.hra = 0; r.da = 0; r.special = 0;
    r.earned = Math.round(r.hours * e.salary); r.ot = 0; r.pf = 0; r.esi = 0; r.pt = 0; r.penalty = 0;
    r.tds = S.statutory.tds ? Math.round(r.earned * 0.1) : 0;
  } else {
    r.paidDays = c.P + c.HD * 0.5 + c.L + c.WO + c.H; r.unpaid = c.A + c.LWP + c.HD * 0.5;
    r.perDay = e.salary / all; const f = r.paidDays / all;
    r.basic = Math.round(e.salary * 0.5 * f); r.hra = Math.round(e.salary * 0.2 * f); r.da = Math.round(e.salary * 0.12 * f); r.special = Math.round(e.salary * f) - r.basic - r.hra - r.da;
    r.earned = r.basic + r.hra + r.da + r.special;
    r.ot = S.rules.otForSupport && e.cat === 'Support' ? Math.round((c.ot / 60) * (e.salary / all / 8)) : 0;
    r.pf = S.statutory.pf && e.pf ? Math.round(Math.min(r.basic, 15000) * 0.12) : 0;
    r.esi = S.statutory.esi && e.esi ? Math.ceil((r.earned + r.ot) * 0.0075) : 0;
    r.pt = S.statutory.pt && r.earned > 10000 ? 200 : 0;
    const annual = e.salary * 12 - 75000; let tax = 0;
    ([[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]] as [number, number][]).reduce((lo, [hi, rate]) => { if (annual > lo) tax += (Math.min(annual, hi) - lo) * rate; return hi; }, 0);
    r.tds = S.statutory.tds && annual > 1200000 ? Math.round((tax * 1.04) / 12 * f) : 0;
    r.penalty = Math.max(0, c.late - S.rules.lateAllowed) * S.rules.latePenalty;
  }
  r.grossEarn = r.earned + r.ot;
  const loans = S.loans.filter(l => l.emp === e.id && l.amount - l.paid > 0);
  r.loan = loans.reduce((a, l) => a + Math.min(l.emi, l.amount - l.paid), 0);
  r.deduct = r.pf + r.esi + r.pt + r.tds + r.penalty + r.loan;
  r.net = Math.max(0, r.grossEarn - r.deduct);
  return r;
}
export const runFor = (S: State, k: string) => S.runs.find(r => r.month === k);

/* ---------- leave ---------- */
export function leaveUsed(c: Ctx, e: Employee, typeId: string) { const yr = c.today.slice(0, 4); let n = 0; for (const ds in c.S.att) { if (ds.startsWith(yr) && (c.S.att[ds][e.id] || {}).leave === typeId) n++; } return n; }
export const eligible = (e: Employee, lt: LeaveType) => /All/.test(lt.who) || lt.who.includes(e.cat);
export const reqDays = (r: { from: string; to: string }) => Math.round((parseYmd(r.to).getTime() - parseYmd(r.from).getTime()) / 864e5) + 1;
export const pending = (S: State) => S.requests.filter(r => r.status === 'pending');
export const leaveName = (S: State, id: string) => S.leaveTypes.find(t => t.id === id)?.name || id;
export type { Request };
