/* State changes shared by more than one screen. Each takes a draft (from store.mutate) and edits it in place. */
import type { State, Request } from './types';
import { parseYmd, addDays, ymd, uid } from './format';

export function applyLeave(S: State, req: Extract<Request, { kind: 'leave' }>) {
  const e = S.employees.find(x => x.id === req.emp); if (!e) return;
  for (let d = parseYmd(req.from); d <= parseYmd(req.to); d = addDays(d, 1)) {
    const ds = ymd(d);
    if (e.weekOff.includes(d.getDay()) || S.holidays.some(h => h.on && h.date === ds)) continue;
    (S.att[ds] = S.att[ds] || {})[req.emp] = { leave: req.type };
  }
}

export const decideLine = (r: Request, name: string, v: 'approved' | 'rejected') =>
  `${v === 'approved' ? 'Approved' : 'Declined'} ${r.kind === 'leave' ? 'leave' : r.kind === 'advance' ? 'salary advance' : 'attendance correction'} for ${name}`;
/* Approve or decline a request; approving applies its effect. */
export function decide(S: State, id: string, v: 'approved' | 'rejected', today: string) {
  const r = S.requests.find(x => x.id === id); if (!r) return;
  r.status = v;
  if (v === 'approved') {
    if (r.kind === 'leave') applyLeave(S, r);
    if (r.kind === 'regularise') (S.att[r.date] = S.att[r.date] || {})[r.emp] = { in: r.in, out: r.out, brk: 30, src: 'manual' };
    if (r.kind === 'advance') S.loans.unshift({ id: 'l' + uid(), emp: r.emp, name: 'Salary advance', type: 'Advance', amount: r.amount, emi: r.amount, paid: 0, date: today });
  }
}

export function copyText(text: string, done: () => void, fail: () => void) {
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch { fail(); } ta.remove(); };
  try { navigator.clipboard.writeText(text).then(done, fallback); } catch { fallback(); }
}
