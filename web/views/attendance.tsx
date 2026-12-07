'use client';
/* Attendance: the daily log, the monthly muster roll, and how each person may mark attendance. */
import { useState } from 'react';
import { useCtx, useMutate } from '@/lib/hooks';
import { active, byCat, campusOf, CATS, CODE_TONE, dayStatus, depts, emp as empOf, monthDays, payMonths, rec } from '@/lib/domain';
import { addDays, DOW, monthKey, monthLabel, nice, parseYmd, ymd } from '@/lib/format';
import { toast } from '@/lib/store';
import type { Ctx, Employee } from '@/lib/types';
import { Button, Card, PageHead, Person, Pill, Seg, Select, Switch } from '@/components/ui';
import { useSheet } from '@/components/Sheet';
import { AttLog, AttTable } from './shared';

type Tab = 'daily' | 'muster' | 'perms';
type Perm = keyof Employee['perms'];

function Daily({ c }: { c: Ctx }) {
  const [attDate, setAttDate] = useState(''); const [cat, setCat] = useState('all');
  const ds = attDate && c.S.att[attDate] ? attDate : c.today;
  const list = byCat(active(c.S), cat); const n = list.filter(e => rec(c.S, ds, e.id)?.in).length;
  const step = (by: number) => { const cur = attDate || c.today; const nx = ymd(addDays(parseYmd(cur), by)); if (nx <= c.today && c.S.att[nx]) setAttDate(nx); else toast('No attendance recorded for that day'); };
  return (
    <Card title={nice(ds)} sub={`${n} of ${list.length} punched in`} right={<>
      <Button size="sm" iconOnly icon="left" aria-label="Previous day" onClick={() => step(-1)} />
      <input className="inp" type="date" value={ds} max={c.today} onChange={ev => setAttDate(ev.target.value)} aria-label="Date" />
      <Button size="sm" iconOnly icon="right" aria-label="Next day" disabled={ds >= c.today} onClick={() => step(1)} />
      <Seg value={cat} options={CATS} onChange={setCat} label="Staff category" />
    </>}>
      <AttTable list={list} ds={ds} />
    </Card>
  );
}

function Muster({ c }: { c: Ctx }) {
  const { open } = useSheet();
  const [mk, setMk] = useState(''); const [dep, setDep] = useState('');
  const months = payMonths(c), k = months.includes(mk) ? mk : months[0] || monthKey(parseYmd(c.today));
  const { days } = monthDays(c, k); const list = active(c.S).filter(e => !dep || e.dept === dep);
  return (
    <Card title="Muster roll" sub="Tap any day to correct it" right={<>
      <Select value={k} onChange={ev => setMk(ev.target.value)} aria-label="Month" options={months.map(m => [m, monthLabel(m)] as [string, string])} />
      <Select value={dep} onChange={ev => setDep(ev.target.value)} aria-label="Department" options={[['', 'All departments'], ...depts(c.S)]} />
    </>}>
      <div className="card-body toolbar" style={{ paddingBottom: 10 }}>
        {[['P', 'Present', 'g'], ['HD', 'Half day', 'o'], ['A', 'Absent', 'r'], ['L', 'Leave', 'p'], ['WO', 'Week off', 'n'], ['H', 'Holiday', 't']].map(([code, l, t]) => <Pill key={code} tone={t}>{code} · {l}</Pill>)}
      </div>
      <div className="table-wrap"><table className="t muster">
        <thead><tr><th className="stick">Employee</th>{days.map(ds => { const d = parseYmd(ds); return <th key={ds}>{d.getDate()}<br />{DOW[d.getDay()][0]}</th>; })}<th>P</th><th>A</th><th>L</th></tr></thead>
        <tbody>{list.map(e => {
          let p = 0, a = 0, l = 0;
          const cells = days.map(ds => {
            const s = dayStatus(c, e, ds);
            if (s.code === 'P' || s.code === 'MP') p++; else if (s.code === 'HD') p += 0.5; else if (s.code === 'A') a++; else if (s.code === 'L') l++;
            return <td key={ds}><button type="button" className={`mc bg-${CODE_TONE[s.code] || 'n'}`} title={s.label} aria-label={`${e.name}, ${nice(ds)}: ${s.label || 'no record'}`} onClick={() => open(<AttLog id={e.id} ds={ds} />)}>{s.code === 'NI' ? '·' : s.code}</button></td>;
          });
          return <tr key={e.id}><td className="stick"><Person e={e} sub={e.dept} /></td>{cells}<td className="num"><b>{p}</b></td><td className="num">{a}</td><td className="num">{l}</td></tr>;
        })}</tbody>
      </table></div>
    </Card>
  );
}

function Perms({ c }: { c: Ctx }) {
  const mutate = useMutate();
  const setPerm = (id: string, p: Perm, v: boolean) => mutate(d => { const x = empOf(d, id); if (x) x.perms[p] = v; });
  return (
    <Card title="How each person may mark attendance" sub="Face and RFID terminals are always allowed">
      <div className="table-wrap"><table className="t">
        <thead><tr><th>Employee</th><th>Campus</th><th>Face</th><th>RFID card</th><th className="c">Mobile app</th><th className="c">Only inside campus</th><th className="c">Auto punch-out</th></tr></thead>
        <tbody>{active(c.S).map(e => (
          <tr key={e.id}><td><Person e={e} sub={e.dept} /></td><td>{campusOf(c.S, e).name}</td>
            <td>{e.face ? <Pill tone="g">Enrolled</Pill> : <Pill tone="o">Pending</Pill>}</td>
            <td className="num">{e.card ? e.card : <Pill tone="o">Not issued</Pill>}</td>
            {(['mobile', 'geo', 'autoOut'] as Perm[]).map(p => <td key={p} className="c"><Switch checked={!!e.perms[p]} onChange={v => setPerm(e.id, p, v)} label={`${p} for ${e.name}`} /></td>)}
          </tr>
        ))}</tbody>
      </table></div>
    </Card>
  );
}

export default function Attendance() {
  const c = useCtx(); const [tab, setTab] = useState<Tab>('daily');
  return <>
    <PageHead title="Attendance" sub="Punches arrive from face terminals, RFID card readers and the staff app." actions={<Seg value={tab} options={[['daily', 'Daily log'], ['muster', 'Monthly muster'], ['perms', 'Permissions']]} onChange={setTab} label="Attendance view" />} />
    {tab === 'daily' ? <Daily c={c} /> : tab === 'muster' ? <Muster c={c} /> : <Perms c={c} />}
  </>;
}
