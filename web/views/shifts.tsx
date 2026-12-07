'use client';
/* Shifts & Roster: working hours, who is on which shift and campus, week offs, and the weekly roster. */
import { useState } from 'react';
import { useCtx, useMutate } from '@/lib/hooks';
import { active, isHoliday, rec, shiftOf } from '@/lib/domain';
import { addDays, DOW, dur, fromMin, nice, parseYmd, t12, toMin, uid, ymd } from '@/lib/format';
import { toast } from '@/lib/store';
import type { Ctx, Shift, Tone } from '@/lib/types';
import { Button, Card, Field, Icon, Input, PageHead, Person, Pill, Seg, Select } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';

type Tab = 'shifts' | 'assign' | 'roster';

function ShiftCards({ c }: { c: Ctx }) {
  const { open } = useSheet();
  return (
    <div className="grid cols-eq">{c.S.shifts.map(s => {
      const n = active(c.S).filter(e => e.shift === s.id).length;
      let len = s.start ? toMin(s.end) - toMin(s.start) : 0; if (len < 0) len += 1440;
      return (
        <Card key={s.id} title={<><span className={`badge pill bg-${s.color}`}><Icon n="clock" /></span><h2>{s.name}</h2></>} right={<Button size="sm" onClick={() => open(<ShiftForm id={s.id} />)}>Edit</Button>}>
          <div className="card-body">
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-.03em' }} className="num">{s.start ? `${t12(s.start)} – ${t12(s.end)}` : 'Flexible hours'}</div>
            <p className="muted" style={{ margin: '4px 0 12px' }}>{s.note}</p>
            <div className="inset">
              <div className="row"><div className="l"><b>Length</b></div><div className="v">{s.start ? dur(len) : 'Varies'}</div></div>
              <div className="row"><div className="l"><b>Assigned staff</b></div><div className="v">{n}</div></div>
              <div className="row"><div className="l"><b>Late after</b></div><div className="v">{s.start ? t12(fromMin(toMin(s.start) + c.S.rules.grace)) : '–'}</div></div>
            </div>
          </div>
        </Card>
      );
    })}</div>
  );
}

function Assignment({ c }: { c: Ctx }) {
  const mutate = useMutate();
  const setField = (id: string, f: 'campus' | 'shift', v: string) => mutate(d => { const e = d.employees.find(x => x.id === id); if (e) e[f] = v; }, 'Saved');
  const toggleOff = (id: string, i: number) => mutate(d => { const e = d.employees.find(x => x.id === id); if (e) e.weekOff = e.weekOff.includes(i) ? e.weekOff.filter(x => x !== i) : [...e.weekOff, i]; });
  return (
    <Card title="Shift and week-off assignment">
      <div className="table-wrap"><table className="t">
        <thead><tr><th>Employee</th><th>Punch-in campus</th><th>Week offs</th><th>Shift</th></tr></thead>
        <tbody>{active(c.S).map(e => (
          <tr key={e.id}>
            <td><Person e={e} sub={e.dept} /></td>
            <td><Select aria-label="Campus" value={e.campus} onChange={ev => setField(e.id, 'campus', ev.target.value)} options={c.S.campuses.map(x => [x.id, x.name] as [string, string])} /></td>
            <td><span className="wk">{DOW.map((n, i) => { const on = e.weekOff.includes(i); return <button type="button" key={n} className={on ? 'on' : ''} title={n} aria-pressed={on} onClick={() => toggleOff(e.id, i)}>{n[0]}</button>; })}</span></td>
            <td><Select aria-label="Shift" value={e.shift} onChange={ev => setField(e.id, 'shift', ev.target.value)} options={c.S.shifts.map(s => [s.id, s.name] as [string, string])} /></td>
          </tr>
        ))}</tbody>
      </table></div>
    </Card>
  );
}

function Roster({ c, off, setOff }: { c: Ctx; off: number; setOff: (f: (o: number) => number) => void }) {
  const T = parseYmd(c.today); const mon = addDays(T, -((T.getDay() + 6) % 7) + off * 7); const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(mon, i));
  return (
    <Card title={`Week of ${nice(ymd(mon))}`} right={<>
      <Button iconOnly size="sm" icon="left" aria-label="Previous week" onClick={() => setOff(o => o - 1)} />
      <Button size="sm" onClick={() => setOff(() => 0)}>This week</Button>
      <Button iconOnly size="sm" icon="right" aria-label="Next week" onClick={() => setOff(o => o + 1)} />
    </>}>
      <div className="table-wrap"><table className="t">
        <thead><tr><th className="stick">Employee</th>{days.map(d => <th key={ymd(d)} className="c">{DOW[d.getDay()]} {d.getDate()}</th>)}</tr></thead>
        <tbody>{active(c.S).map(e => (
          <tr key={e.id}><td className="stick"><Person e={e} sub={e.dept} /></td>{days.map(d => {
            const ds = ymd(d), s = shiftOf(c.S, e), r = rec(c.S, ds, e.id), h = isHoliday(c.S, ds);
            return <td key={ds} className="c">{r && r.leave ? <Pill tone="p">Leave</Pill> : h ? <Pill tone="t">Holiday</Pill> : e.weekOff.includes(d.getDay()) ? <span className="muted">Off</span> : <Pill tone={s.color}>{s.name}</Pill>}</td>;
          })}</tr>
        ))}</tbody>
      </table></div>
    </Card>
  );
}

/* Add or edit a shift. Empty times make it a flexible shift. */
export function ShiftForm({ id }: { id?: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const s = (id && c.S.shifts.find(x => x.id === id)) || { name: '', start: '09:00', end: '17:00', note: '' };
  const [name, setName] = useState(s.name); const [start, setStart] = useState(s.start);
  const [end, setEnd] = useState(s.end); const [note, setNote] = useState(s.note);
  const save = () => {
    const nm = name.trim(); if (!nm) { toast('Give the shift a name'); return; }
    mutate(d => {
      let sh: Shift | undefined = id ? d.shifts.find(x => x.id === id) : undefined;
      if (!sh) { sh = { id: 's' + uid(), color: (['g', 'r', 'b', 'o'] as Tone[])[d.shifts.length % 4], name: '', start: '', end: '', note: '' }; d.shifts.push(sh); }
      Object.assign(sh, { name: nm, start: start.trim(), end: end.trim(), note: note.trim() });
    }, 'Shift saved', `Saved shift ${nm}`);
    close();
  };
  return (
    <SheetLayout title={id ? 'Edit shift' : 'New shift'} foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>Save shift</Button></>}>
      <div className="form-grid">
        <Field label="Shift name" full>{fid => <Input id={fid} value={name} placeholder="e.g. Evening college" onChange={ev => setName(ev.target.value)} />}</Field>
        <Field label="Starts">{fid => <Input id={fid} type="time" value={start} onChange={ev => setStart(ev.target.value)} />}</Field>
        <Field label="Ends">{fid => <Input id={fid} type="time" value={end} onChange={ev => setEnd(ev.target.value)} />}</Field>
        <Field label="Note" full>{fid => <Input id={fid} value={note} onChange={ev => setNote(ev.target.value)} />}</Field>
      </div>
      <p className="muted">Leave both times empty for a flexible shift. Staff on a flexible shift are paid for the hours they punch.</p>
    </SheetLayout>
  );
}

export default function Shifts() {
  const c = useCtx(); const { open } = useSheet();
  const [tab, setTab] = useState<Tab>('shifts'); const [off, setOff] = useState(0); // week offset survives tab switches, as before
  return <>
    <PageHead title="Shifts & Roster" sub="Set working hours, then decide who works when." actions={<>
      <Seg value={tab} options={[['shifts', 'Shifts'], ['assign', 'Assignment'], ['roster', 'Weekly roster']]} onChange={setTab} label="Shifts view" />
      <Button variant="primary" icon="plus" onClick={() => open(<ShiftForm />)}>New shift</Button>
    </>} />
    {tab === 'shifts' ? <ShiftCards c={c} /> : tab === 'assign' ? <Assignment c={c} /> : <Roster c={c} off={off} setOff={setOff} />}
  </>;
}
