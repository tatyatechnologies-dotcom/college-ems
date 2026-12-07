'use client';
/* Pieces used on several screens: the attendance table, a request row, and the attendance-log sheet. */
import { useState } from 'react';
import type { Employee, Request } from '@/lib/types';
import { useCtx, useMutate } from '@/lib/hooks';
import { dayStatus, isLate, worked, shiftOf, rec as recOf, reqDays, leaveName, SRC_LABEL, emp as empOf } from '@/lib/domain';
import { decide, decideLine } from '@/lib/actions';
import { t12, dur, nice, niceShort, inr } from '@/lib/format';
import { toast } from '@/lib/store';
import { Person, Pill, Avatar, Button, Field, Input, Select, Empty } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';

export function AttTable({ list, ds }: { list: Employee[]; ds: string }) {
  const c = useCtx(); const { open } = useSheet();
  if (!list.length) return <Empty>Nobody matches this filter.</Empty>;
  return (
    <div className="table-wrap"><table className="t">
      <thead><tr><th>Employee</th><th>Department</th><th>First punch</th><th>Last punch</th><th className="r">Working</th><th className="r">Break</th><th>Via</th><th>Status</th></tr></thead>
      <tbody>{list.map(e => {
        const r = recOf(c.S, ds, e.id) || {}, st = dayStatus(c, e, ds), late = isLate(c.S, e, r);
        const openLog = () => open(<AttLog id={e.id} ds={ds} />);
        return (
          <tr key={e.id} className="click" tabIndex={0} onClick={openLog} onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openLog(); } }} aria-label={`${e.name}: ${st.label || 'no record'}. Open attendance log`}>
            <td><Person e={e} /></td><td>{e.dept}</td>
            <td className="num">{t12(r.in)} {late && <Pill tone="o" title="After grace time">Late</Pill>}</td><td className="num">{t12(r.out)}</td>
            <td className="r">{dur(worked(c, r, ds))}</td><td className="r">{r.in && r.brk ? `${r.brk}m` : '–'}</td>
            <td className="muted">{r.in ? SRC_LABEL[r.src || ''] || '–' : '–'}</td><td><Pill tone={st.tone}>{st.label}</Pill></td>
          </tr>
        );
      })}</tbody>
    </table></div>
  );
}

export function ReqRow({ r }: { r: Request }) {
  const c = useCtx(); const mutate = useMutate();
  const e = empOf(c.S, r.emp); if (!e) return null;
  const what = r.kind === 'leave' ? `${leaveName(c.S, r.type)} · ${niceShort(r.from)}${r.to !== r.from ? ' – ' + niceShort(r.to) : ''} (${reqDays(r)}d)`
    : r.kind === 'regularise' ? `Fix attendance · ${niceShort(r.date)} · ${t12(r.in)} – ${t12(r.out)}` : `Salary advance · ${inr(r.amount)}`;
  const tone = r.status === 'approved' ? 'g' : r.status === 'rejected' ? 'r' : 'o';
  const act = (v: 'approved' | 'rejected') => mutate(d => decide(d, r.id, v, c.today), v === 'approved' ? 'Approved' : 'Declined', decideLine(r, e.name, v));
  return (
    <div className="list-row"><Avatar name={e.name} />
      <div className="mid"><b>{e.name}</b><span>{what}</span><span>“{r.reason}”</span></div>
      {r.status === 'pending' ? <div className="acts">
        <Button size="sm" variant="danger" onClick={() => act('rejected')}>Decline</Button>
        <Button size="sm" variant="good" onClick={() => act('approved')}>Approve</Button>
      </div> :<Pill tone={tone}>{r.status[0].toUpperCase() + r.status.slice(1)}</Pill>}
    </div>
  );
}

/* Correct one person's punches for one day, or mark it as leave. */
export function AttLog({ id, ds }: { id: string; ds: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const e = empOf(c.S, id); const r = (e && recOf(c.S, ds, id)) || {};
  const [tin, setIn] = useState(r.in || ''); const [tout, setOut] = useState(r.out || '');
  const [brk, setBrk] = useState(String(r.brk ?? 30)); const [lv, setLv] = useState(r.leave || '');
  if (!e) return <SheetLayout title="Attendance log"><Empty>This person is no longer on the staff list.</Empty></SheetLayout>;
  const st = dayStatus(c, e, ds), sh = shiftOf(c.S, e);
  const save = () => {
    if (!lv && !tin) { toast('Enter a punch-in time or pick a leave type'); return; }
    mutate(d => { const day = (d.att[ds] = d.att[ds] || {}); day[id] = lv ? { leave: lv } : { in: tin, out: tout, brk: Math.max(0, +brk || 0), src: 'manual' }; }, 'Attendance saved', `Corrected attendance of ${e.name} for ${nice(ds)}`);
    close();
  };
  const clear = () => { mutate(d => { if (d.att[ds]) delete d.att[ds][id]; }, 'Record cleared', `Cleared attendance of ${e.name} for ${nice(ds)}`); close(); };
  return (
    <SheetLayout title="Attendance log" foot={<><Button variant="danger" onClick={clear}>Clear record</Button><Button variant="primary" onClick={save}>Save</Button></>}>
      <div className="person"><Avatar name={e.name} size="lg" /><span><b style={{ fontSize: 17 }}>{e.name}</b><small>{e.desig} · {e.dept}</small><small>{nice(ds)} · {sh.name} shift {sh.start ? `${t12(sh.start)} – ${t12(sh.end)}` : '(flexible)'}</small></span></div>
      <div><Pill tone={st.tone}>{st.label || 'No record'}</Pill> {isLate(c.S, e, r) && <Pill tone="o">Late arrival</Pill>} {r.src && <Pill>Via {SRC_LABEL[r.src]}</Pill>}</div>
      <div className="form-grid">
        <Field label="Punch in">{fid => <Input id={fid} type="time" value={tin} onChange={ev => setIn(ev.target.value)} />}</Field>
        <Field label="Punch out">{fid => <Input id={fid} type="time" value={tout} onChange={ev => setOut(ev.target.value)} />}</Field>
        <Field label="Break (minutes)">{fid => <Input id={fid} type="number" min={0} max={240} value={brk} onChange={ev => setBrk(ev.target.value)} />}</Field>
        <Field label="Or mark as leave">{fid => <Select id={fid} value={lv} onChange={ev => setLv(ev.target.value)} options={[['', 'Not on leave'], ...c.S.leaveTypes.map(t => [t.id, t.name] as [string, string])]} />}</Field>
      </div>
      <p className="muted">Changes made here are recorded in the activity log as a manual correction.</p>
    </SheetLayout>
  );
}
