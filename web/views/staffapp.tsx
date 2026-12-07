'use client';
/* Staff app: a phone mock-up of what each employee sees — punch, calendar, leave, notices and pay.
   Staff users (server mode) see only their own app; with a server their punch goes through /api/punch. */
import { useState } from 'react';
import { useCtx, useMutate, useSession } from '@/lib/hooks';
import { active, campusOf, dayStatus, eligible, emp as empOf, leaveUsed, monthDays, payMonths, payrollRow, shiftOf, worked } from '@/lib/domain';
import { addDays, DOW, dur, fromMin, inr, MON, monthKey, monthLabel, nice, niceShort, parseYmd, t12, toMin, uid, ymd } from '@/lib/format';
import { toast, store } from '@/lib/store';
import { api } from '@/lib/api';
import type { Ctx, Employee } from '@/lib/types';
import { Button, Empty, Field, Icon, Input, Inset, PageHead, Pill, Row, Select, Switch } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';
import { Payslip } from './payroll';

type Tab = 'home' | 'cal' | 'leave' | 'news' | 'pay';
const TABS: [Tab, string, string][] = [['home', 'Today', 'home'], ['cal', 'Calendar', 'cal'], ['leave', 'Leave', 'leaf'], ['news', 'Notices', 'mega'], ['pay', 'Pay', 'rupee']];

/* Server mode: punch through the server (with location when the person is geofenced), then pull the new state. */
function serverPunch(e: Employee | undefined) {
  const go = async (lat: number | null, lng: number | null) => {
    try { const r = await api<{ action: string; time: string }>('POST', '/api/punch', { lat, lng }); toast(r.action === 'duplicate' ? 'Already punched a moment ago' : `Punched ${r.action} at ${t12(r.time)}`); await store.pull(true); }
    catch (err) { toast((err as Error).message); }
  };
  if (e && e.perms.geo && navigator.geolocation) navigator.geolocation.getCurrentPosition(pos => go(pos.coords.latitude, pos.coords.longitude), () => go(null, null), { enableHighAccuracy: true, timeout: 10000 });
  else go(null, null);
}

function Home({ c, e }: { c: Ctx; e: Employee }) {
  const mutate = useMutate(); const { mode, me } = useSession();
  const rec = (c.S.att[c.today] || {})[e.id] || {}, sh = shiftOf(c.S, e), T = parseYmd(c.today);
  const inNow = !!(rec.in && !rec.out);
  const punch = () => {
    if (mode === 'server' && me?.emp === e.id) { serverPunch(e); return; }
    const r = (c.S.att[c.today] || {})[e.id];
    const now = fromMin(Math.max(c.now, r && r.in ? toMin(r.in) + 1 : 0));
    const out = !!(r && r.in && !r.out);
    mutate(d => {
      const day = (d.att[c.today] = d.att[c.today] || {}); const x = day[e.id];
      if (!x || !x.in) day[e.id] = { in: now, out: '', brk: 0, src: 'mobile' }; else if (!x.out) { x.out = now; x.onBreak = false; } else { x.out = ''; }
    }, out ? 'Punched out' : 'Punched in', `${e.name} punched ${out ? 'out' : 'in'} from the staff app`);
  };
  return <>
    <h2>Hi, {e.name.replace(/^Dr\. /, '').split(' ')[0]}</h2>
    <p className="muted" style={{ marginTop: -8 }}>{DOW[T.getDay()]}, {T.getDate()} {MON[T.getMonth()]} · {sh.name} shift</p>
    {rec.leave ? <div className="mini" style={{ textAlign: 'center' }}><b>On {c.S.leaveTypes.find(t => t.id === rec.leave)?.name || 'leave'} today</b></div>
      : e.perms.mobile ? <button type="button" className={`punch ${inNow ? 'out' : ''}`} onClick={punch}><span>{inNow ? 'Punch out' : rec.out ? 'Punch in again' : 'Punch in'}<small>{e.perms.geo ? 'Inside ' + campusOf(c.S, e).name : 'From anywhere'}</small></span></button>
      : <div className="mini" style={{ textAlign: 'center' }}><b>Punch at a campus terminal</b><p className="muted" style={{ fontSize: 12.5 }}>Mobile punching is switched off for you. Use face or your ID card.</p></div>}
    <div className="mini" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', textAlign: 'center', gap: 6 }}>
      <div><small className="muted">In</small><br /><b className="num">{t12(rec.in)}</b></div>
      <div><small className="muted">Out</small><br /><b className="num">{t12(rec.out)}</b></div>
      <div><small className="muted">Worked</small><br /><b className="num">{dur(worked(c, rec, c.today))}</b></div>
    </div>
    <div className="mini"><b>Leave balance</b>{c.S.leaveTypes.filter(t => t.quota && eligible(e, t)).slice(0, 3).map(t => <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}><span className="muted">{t.name}</span><b className="num">{Math.max(0, t.quota - leaveUsed(c, e, t.id))}</b></div>)}</div>
  </>;
}

function Calendar({ c, e }: { c: Ctx; e: Employee }) {
  const { days } = monthDays(c, monthKey(parseYmd(c.today)));
  return <>
    <h2>Calendar</h2>
    <div className="mini">{days.slice().reverse().map(ds => { const s = dayStatus(c, e, ds), r = (c.S.att[ds] || {})[e.id] || {}, d = parseYmd(ds); return (
      <div key={ds} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: '1px solid var(--line-2)' }}>
        <span className={`mc bg-${s.tone}`}>{d.getDate()}</span>
        <span style={{ flex: 1 }}><b style={{ fontSize: 13 }}>{s.label}</b><br /><small className="muted num">{r.in ? t12(r.in) + ' – ' + t12(r.out) : DOW[d.getDay()]}</small></span>
      </div>
    ); })}</div>
  </>;
}

function Leave({ c, e }: { c: Ctx; e: Employee }) {
  const mutate = useMutate();
  const types = c.S.leaveTypes.filter(t => eligible(e, t) && t.id !== 'CO');
  const tomorrow = ymd(addDays(parseYmd(c.today), 1));
  const defType = types.some(t => t.id === 'CL') ? 'CL' : types[0]?.id || '';
  const [type, setType] = useState(defType); const [from, setFrom] = useState(tomorrow); const [to, setTo] = useState(tomorrow); const [reason, setReason] = useState('');
  const mine = c.S.requests.filter(r => r.emp === e.id);
  const send = () => {
    if (!from || !to || to < from) { toast('Pick a valid date range'); return; }
    const rs = reason.trim() || 'Not specified';
    mutate(d => { d.requests.unshift({ id: 'r' + uid(), kind: 'leave', emp: e.id, type, from, to, reason: rs, status: 'pending', on: c.today }); }, 'Request sent for approval', `${e.name} applied for leave`);
    setType(defType); setFrom(tomorrow); setTo(tomorrow); setReason('');
  };
  return <>
    <h2>Apply leave</h2>
    <div className="mini" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Field label="Leave type">{fid => <Select id={fid} value={type} onChange={ev => setType(ev.target.value)} options={types.map(t => [t.id, t.name] as [string, string])} />}</Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Field label="From">{fid => <Input id={fid} type="date" value={from} onChange={ev => setFrom(ev.target.value)} />}</Field>
        <Field label="To">{fid => <Input id={fid} type="date" value={to} onChange={ev => setTo(ev.target.value)} />}</Field>
      </div>
      <Field label="Reason">{fid => <Input id={fid} type="text" value={reason} onChange={ev => setReason(ev.target.value)} placeholder="Short reason" />}</Field>
      <Button variant="primary" onClick={send}>Send request</Button>
    </div>
    {mine.length ? <div className="mini"><b>My requests</b>{mine.map(r => <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 8, fontSize: 12.5 }}>
      <span>{r.kind === 'leave' ? r.type + ' · ' + niceShort(r.from) : r.kind === 'advance' ? 'Advance' : 'Correction'}</span>
      <Pill tone={r.status === 'approved' ? 'g' : r.status === 'rejected' ? 'r' : 'o'}>{r.status}</Pill>
    </div>)}</div> : null}
  </>;
}

function Notices({ c, e }: { c: Ctx; e: Employee }) {
  const list = c.S.announcements.filter(a => a.status === 'Published' && (a.audience === 'All staff' || a.audience === e.cat || a.audience === e.dept || (a.audience === 'Hostel' && e.campus === 'hostel')));
  return <>
    <h2>Notices</h2>
    {list.length ? list.map(a => <div key={a.id} className="mini"><small className="muted">{nice(a.on)} · {a.cat}</small><b style={{ display: 'block', margin: '3px 0' }}>{a.title}</b><p className="muted" style={{ fontSize: 12.5 }}>{a.body}</p></div>) : <div className="mini muted">No notices for you.</div>}
    <b>Holidays</b>
    {c.S.holidays.filter(h => h.on && h.date >= c.today).slice(0, 4).map(h => <div key={h.date} className="mini" style={{ display: 'flex', justifyContent: 'space-between' }}><span>{h.name}</span><span className="muted">{niceShort(h.date)}</span></div>)}
  </>;
}

function AdvanceForm({ id }: { id: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const [amt, setAmt] = useState('5000'); const [reason, setReason] = useState('');
  const save = () => {
    const a = +amt; if (!a) { toast('Enter an amount'); return; }
    const e = empOf(c.S, id); if (!e) return;
    const rs = reason.trim() || 'Not specified';
    close(); mutate(d => { d.requests.unshift({ id: 'r' + uid(), kind: 'advance', emp: id, amount: a, reason: rs, status: 'pending', on: c.today }); }, 'Request sent', `${e.name} asked for a ${inr(a)} advance`);
  };
  return (
    <SheetLayout title="Ask for salary advance" foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>Send</Button></>}>
      <Field label="Amount (₹)">{fid => <Input id={fid} type="number" min={500} step={500} value={amt} onChange={ev => setAmt(ev.target.value)} />}</Field>
      <Field label="Reason">{fid => <Input id={fid} type="text" value={reason} onChange={ev => setReason(ev.target.value)} />}</Field>
    </SheetLayout>
  );
}

function Pay({ c, e }: { c: Ctx; e: Employee }) {
  const { open } = useSheet();
  const months = payMonths(c), k = months[1] || months[0];
  const loans = c.S.loans.filter(l => l.emp === e.id && l.amount > l.paid);
  const r = k ? payrollRow(c, e, k) : null;
  return <>
    <h2>Payslips</h2>
    {k && r && <div className="mini"><small className="muted">{monthLabel(k)}</small><div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.03em' }} className="num">{inr(r.net)}</div><small className="muted">Net pay · {e.salaryType === 'hourly' ? r.hours + ' hours' : r.paidDays + ' paid days'}</small><div style={{ marginTop: 10 }}><Button size="sm" variant="tint" onClick={() => open(<Payslip id={e.id} k={k} />, { wide: true })}>View payslip</Button></div></div>}
    {loans.length ? <div className="mini"><b>My loans</b>{loans.map(l => <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}><span className="muted">{l.name}</span><b className="num">{inr(l.amount - l.paid)} left</b></div>)}</div> : null}
    <div className="mini"><Button size="sm" onClick={() => open(<AdvanceForm id={e.id} />)}>Ask for salary advance</Button></div>
  </>;
}

export default function StaffApp() {
  const c = useCtx(); const mutate = useMutate(); const { mode, me } = useSession();
  const [pick, setPick] = useState(''); const [tab, setTab] = useState<Tab>('home');
  const list = active(c.S);
  const server = mode === 'server', isStaff = server && me?.role === 'staff';
  const self = server && me?.emp && empOf(c.S, me.emp) ? me.emp : null;
  const head = <PageHead title="Staff App" sub="What every employee sees on their phone. Actions here behave as they would in the real app." />;
  if (!list.length) return <><PageHead title="Staff App" /><div className="card"><Empty>Add employees first, then preview their phone app here.</Empty></div></>;
  const id = isStaff ? self : pick && empOf(c.S, pick) ? pick : self || (list[4] || list[0]).id;
  const e = id ? empOf(c.S, id) : undefined;
  if (!e) return <>{head}<div className="card"><Empty>Your login is not linked to a staff record yet. Ask HR to link it.</Empty></div></>;
  const setPerm = (p: 'mobile' | 'geo', v: boolean) => mutate(d => { const x = d.employees.find(y => y.id === e.id); if (x) x.perms[p] = v; });
  const cp = campusOf(c.S, e);
  return <>
    {head}
    <div className="phone-stage">
      <div className="phone"><div className="phone-screen"><div className="phone-notch"><i /></div>
        <div className="phone-body">
          {tab === 'home' ? <Home c={c} e={e} /> : tab === 'cal' ? <Calendar c={c} e={e} /> : tab === 'leave' ? <Leave key={e.id} c={c} e={e} /> : tab === 'news' ? <Notices c={c} e={e} /> : <Pay c={c} e={e} />}
        </div>
        <div className="phone-tabs">{TABS.map(([k, l, i]) => <button type="button" key={k} className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}><Icon n={i} />{l}</button>)}</div>
      </div></div>
      {isStaff ? null : <div className="card" style={{ flex: 1, minWidth: 260, maxWidth: 440 }}>
        <div className="card-head"><h2>Preview as</h2></div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Select value={e.id} onChange={ev => setPick(ev.target.value)} aria-label="Employee" options={list.map(x => [x.id, `${x.name} · ${x.dept}`] as [string, string])} />
          <Inset>
            <Row label="Mobile punching" sub="Lets this person punch from the app"><Switch checked={e.perms.mobile} onChange={v => setPerm('mobile', v)} label="Mobile punching" /></Row>
            <Row label="Only inside campus" sub={`${cp.name}, ${cp.radius} m radius`}><Switch checked={e.perms.geo} onChange={v => setPerm('geo', v)} label="Only inside campus" /></Row>
          </Inset>
          <p className="muted">Leave requests and advances sent from here appear under Approvals. Punches appear on the dashboard straight away.</p>
        </div>
      </div>}
    </div>
  </>;
}
