'use client';
/* Dashboard: today's headcount, who is in, requests waiting, the attendance trend and departments. */
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCtx } from '@/lib/hooks';
import { active, byCat, CATS, dayStatus, depts, pending, rec, todayStats, weekTrend } from '@/lib/domain';
import { DOW, MON, parseYmd } from '@/lib/format';
import type { Ctx, Employee } from '@/lib/types';
import { useGradient } from '@/lib/gradient';
import { BarTrack, Button, Card, Empty, Seg, Tile } from '@/components/ui';
import { useSheet } from '@/components/Sheet';
import { AttTable, ReqRow } from './shared';
import { EmployeeForm } from './employees';

type Fil = 'all' | 'in' | 'notin' | 'leave';
const presence = (c: Ctx, e: Employee): Fil | 'off' => { const r = rec(c.S, c.today, e.id); const s = dayStatus(c, e, c.today).code; return s === 'L' ? 'leave' : r?.in ? 'in' : s === 'NI' ? 'notin' : 'off'; };

function Hero({ c }: { c: Ctx }) {
  const host = useRef<HTMLDivElement>(null); useGradient(host, 'hero');
  const { open } = useSheet(); const router = useRouter();
  const st = todayStats(c), n = pending(c.S).length, T = parseYmd(c.today), hr = c.now / 60;
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <section className="hero"><div ref={host} className="grad-host" />
      <div className="hero-in">
        <div><h1>{greet}</h1><p>{c.S.college.name} · {DOW[T.getDay()]}, {T.getDate()} {MON[T.getMonth()]} {T.getFullYear()}</p>
          <p className="hero-line">{st.checkedIn} of {st.total} staff have punched in{n ? <> · {n}&nbsp;request{n > 1 ? 's' : ''}&nbsp;waiting</> : null}</p></div>
        <div className="actions"><Button icon="phone" onClick={() => router.push('/app/staffapp')}>Staff app</Button><Button variant="primary" icon="plus" onClick={() => open(<EmployeeForm />)}>Add employee</Button></div>
      </div>
    </section>
  );
}

function Trend({ c }: { c: Ctx }) {
  const data = weekTrend(c);
  if (!data.length) return <Empty>No history yet.</Empty>;
  const W = 340, H = 170, bw = 26, gap = (W - 30 - data.length * bw) / (data.length - 1 || 1), base = 138, top = 18, lo = 60;
  const yy = (v: number) => base - ((Math.max(lo, v) - lo) / (100 - lo)) * (base - top);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Attendance percentage for the last ${data.length} working days`}>
      {[60, 80, 100].map(v => <g key={v}><line className="grid" x1={26} x2={W} y1={yy(v)} y2={yy(v)} /><text x={0} y={yy(v) + 4}>{v}%</text></g>)}
      {data.map((d, i) => { const x = 30 + i * (bw + gap), y = yy(d.pct), dt = parseYmd(d.ds); return (
        <g key={d.ds}><rect x={x} y={y} width={bw} height={base - y} rx={6} fill="var(--accent)" opacity={i === data.length - 1 ? 1 : 0.55} />
          <text className="val" x={x + bw / 2} y={y - 5} textAnchor="middle">{d.pct}</text>
          <text x={x + bw / 2} y={base + 15} textAnchor="middle">{DOW[dt.getDay()]}</text><text x={x + bw / 2} y={base + 28} textAnchor="middle">{dt.getDate()}</text></g>
      ); })}
    </svg>
  );
}

export default function Dashboard() {
  const c = useCtx(); const router = useRouter();
  const [cat, setCat] = useState('all'); const [fil, setFil] = useState<Fil>('all');
  const st = todayStats(c); const list = byCat(active(c.S), cat);
  const cnt = (k: Fil) => list.filter(e => presence(c, e) === k).length;
  const shown = (fil === 'all' ? list : list.filter(e => presence(c, e) === fil)).slice().sort((a, b) => (rec(c.S, c.today, b.id)?.in ? 1 : 0) - (rec(c.S, c.today, a.id)?.in ? 1 : 0));
  const pend = pending(c.S);
  const deptRows = depts(c.S).map(d => { const due = active(c.S).filter(e => e.dept === d && dayStatus(c, e, c.today).code !== 'WO' && e.salaryType !== 'hourly'); return { d, p: due.filter(e => rec(c.S, c.today, e.id)?.in).length, n: due.length }; }).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 7);
  const teaching = active(c.S).filter(e => e.cat === 'Teaching').length;

  return <>
    <Hero c={c} />
    <div className="tiles">
      <Tile label="Total staff" value={st.total} sub={`${teaching} teaching`} icon="people" tone="b" onClick={() => router.push('/app/employees')} />
      <Tile label="Working now" value={st.inNow} sub={`${st.checkedIn} checked in today`} icon="check" tone="g" />
      <Tile label="On break" value={st.brk} sub="Stepped out" icon="clock" tone="o" />
      <Tile label="On leave" value={st.leave} sub="Approved for today" icon="leaf" tone="p" />
      <Tile label="Not in yet" value={st.notIn} sub={`${st.late} came in late`} icon="warn" tone="r" />
      <Tile label="Not enrolled" value={st.pendingBio} sub="No face or card on file" icon="face" tone="t" onClick={() => router.push('/app/idcards')} />
    </div>
    <div className="grid cols-2">
      <Card title="Today’s attendance" right={<Seg value={cat} options={CATS} onChange={setCat} label="Staff category" />}>
        <div className="card-body toolbar" style={{ paddingBottom: 10 }}>
          {([['all', 'Everyone', list.length, ''], ['in', 'Checked in', cnt('in'), 'g'], ['notin', 'Not in yet', cnt('notin'), 'r'], ['leave', 'On leave', cnt('leave'), 'p']] as [Fil, string, number, string][]).map(([k, l, n, tone]) => (
            <button type="button" key={k} className={`chip ${fil === k ? 'on' : ''}`} aria-pressed={fil === k} onClick={() => setFil(k)}>{tone && <span className={`dot ${tone}`} />}{l} <b>{n}</b></button>
          ))}
        </div>
        <AttTable list={shown.slice(0, 12)} ds={c.today} />
        {shown.length > 12 && <div className="card-body" style={{ paddingTop: 12 }}><Link className="btn tint sm" href="/app/attendance">See all {shown.length}</Link></div>}
      </Card>
      <div className="grid" style={{ alignContent: 'start' }}>
        <Card title="Waiting for you" right={<Link className="btn sm tint" href="/app/approvals">All {pend.length}</Link>}>
          <div className="card-body">{pend.length ? pend.slice(0, 4).map(r => <ReqRow key={r.id} r={r} />) : <Empty>No requests are waiting.</Empty>}</div>
        </Card>
        <Card title="Attendance trend" sub="% of staff present, last working days"><div className="card-body"><Trend c={c} /></div></Card>
        <Card title="By department" sub="In today / expected"><div className="card-body">
          {deptRows.map(x => <div key={x.d} className="list-row" style={{ padding: '7px 0' }}>
            <span style={{ width: 118, flex: 'none', fontWeight: 550, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.d}</span>
            <BarTrack pct={(x.p / x.n) * 100} /><span className="num muted" style={{ width: 38, textAlign: 'right' }}>{x.p}/{x.n}</span>
          </div>)}
        </div></Card>
      </div>
    </div>
  </>;
}
