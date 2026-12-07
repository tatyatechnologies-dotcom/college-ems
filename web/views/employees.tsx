'use client';
/* Employees: the staff list, one person's profile sheet, and the add / edit form (with IFSC and PIN look-ups). */
import { useId, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { useCtx, useMutate, useSession } from '@/lib/hooks';
import { active, byCat, campusOf, CATS, CODE_TONE, dayStatus, depts, eligible, emp as empOf, leaveUsed, monthDays, payMonths, payrollRow, shiftOf } from '@/lib/domain';
import { DOW, inr, monthKey, monthLabel, nice, parseYmd, t12 } from '@/lib/format';
import { IFSC_RE, PIN_RE, lookup, lookupFail } from '@/lib/api';
import { toast } from '@/lib/store';
import type { Cat, Employee } from '@/lib/types';
import { Avatar, BarTrack, Button, Card, Empty, Field, Inset, PageHead, Person, Pill, Row, Seg, Select, Switch } from '@/components/ui';
import { SheetLayout, useSheet } from '@/components/Sheet';
import { Payslip } from '@/views/payroll';
import { AttLog } from './shared';

/* A text input that can take a ref, so a failed check can move focus to it. */
const Inp = (p: ComponentProps<'input'>) => <input className="inp" {...p} />;
const onEnter = (fn: () => void) => (ev: KeyboardEvent) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } };

export default function Employees() {
  const c = useCtx(); const { open } = useSheet();
  const [q, setQ] = useState(''); const [dep, setDep] = useState(''); const [cat, setCat] = useState('all');
  const t = q.toLowerCase();
  const list = byCat(c.S.employees, cat).filter(e => (!dep || e.dept === dep) && (!t || (e.name + e.desig + e.dept + e.code).toLowerCase().includes(t)));
  return <>
    <PageHead title="Employees" sub={`${active(c.S).length} active staff across ${depts(c.S).length} departments`} actions={<Button variant="primary" icon="plus" onClick={() => open(<EmployeeForm />)}>Add employee</Button>} />
    <div className="toolbar">
      <input className="inp" value={q} onChange={ev => setQ(ev.target.value)} placeholder="Search by name, code or role" style={{ width: 'min(260px,100%)' }} aria-label="Search employees" />
      <Select value={dep} onChange={ev => setDep(ev.target.value)} aria-label="Department" options={[['', 'All departments'], ...depts(c.S)]} />
      <span className="grow" /><Seg value={cat} options={CATS} onChange={setCat} label="Staff category" />
    </div>
    <Card>{list.length ? <div className="table-wrap" style={{ borderRadius: 'var(--r-lg)' }}><table className="t">
      <thead><tr><th>Employee</th><th>Department</th><th>Campus</th><th>Shift</th><th>Joined</th><th className="r">Pay</th><th>Enrolment</th><th>Status</th></tr></thead>
      <tbody>{list.map(e => {
        const sh = shiftOf(c.S, e); const show = () => open(<EmployeeProfile id={e.id} />);
        return (
          <tr key={e.id} className="click" tabIndex={0} onClick={show} onKeyDown={onEnter(show)} aria-label={`${e.name}. Open profile`}>
            <td><Person e={e} /></td><td>{e.dept}<br /><small className="muted">{e.cat}</small></td><td>{campusOf(c.S, e).name}</td>
            <td><Pill tone={sh.color}>{sh.name}</Pill></td><td className="num">{nice(e.doj)}</td>
            <td className="r">{inr(e.salary)}<small className="muted">{e.salaryType === 'hourly' ? '/hr' : '/mo'}</small></td>
            <td>{e.face ? <Pill tone="g">Face</Pill> : <Pill tone="n">No face</Pill>} {e.card ? <Pill tone="b">Card</Pill> : <Pill tone="n">No card</Pill>}</td>
            <td>{e.status === 'active' ? <Pill tone="g">Active</Pill> : <Pill tone="r">Inactive</Pill>}</td>
          </tr>
        );
      })}</tbody>
    </table></div> : <Empty>No employees match. Try a different search or department.</Empty>}</Card>
  </>;
}

export function EmployeeProfile({ id }: { id: string }) {
  const c = useCtx(); const mutate = useMutate(); const { open, close } = useSheet();
  const e = empOf(c.S, id);
  if (!e) return <SheetLayout title="Employee"><Empty>This person is no longer on the staff list.</Empty></SheetLayout>;
  const k = monthKey(parseYmd(c.today)), row = payrollRow(c, e, k), md = monthDays(c, k).days, sh = shiftOf(c.S, e);
  const toggle = () => {
    const on = e.status !== 'active';
    mutate(d => { const x = empOf(d, id); if (x) x.status = on ? 'active' : 'inactive'; }, on ? 'Reactivated' : 'Deactivated', `${on ? 'Reactivated' : 'Deactivated'} ${e.name}`);
    close();
  };
  const facts: [string, string][] = [
    ['Campus', campusOf(c.S, e).name], ['Joined', nice(e.doj)], ['Phone', e.phone || '–'], ['Email', e.email || '–'],
    ['Pay', `${inr(e.salary)} ${e.salaryType === 'hourly' ? 'per lecture hour' : 'per month'}`], ['Pay group', e.payGroup],
    ['Week off', e.weekOff.map(i => DOW[i]).join(', ') || 'None'], ['Face enrolled', e.face ? 'Yes' : 'Not yet'], ['RFID card', e.card || 'Not issued'],
    ['Address', [e.address, e.city, e.state, e.pin].filter(Boolean).join(', ') || '–'],
    ['Salary account', e.bank && e.bank.acct ? `${e.bank.bank || e.bank.ifsc} ····${e.bank.acct.slice(-4)}` : 'Not added'],
  ];
  return (
    <SheetLayout title="Employee" foot={<>
      <Button variant={e.status === 'active' ? 'danger' : 'good'} onClick={toggle}>{e.status === 'active' ? 'Deactivate' : 'Reactivate'}</Button>
      <Button onClick={() => open(<Payslip id={e.id} k={payMonths(c)[1] || k} />)}>Payslip</Button>
      <Button variant="primary" onClick={() => open(<EmployeeForm id={e.id} />)}>Edit</Button>
    </>}>
      <div className="person"><Avatar name={e.name} size="lg" /><span><b style={{ fontSize: 19 }}>{e.name}</b><small>{e.desig} · {e.dept}</small><small>Staff code {e.code}</small></span></div>
      <div><Pill tone="b">{e.cat}</Pill> <Pill tone={sh.color}>{sh.name + ' shift'}</Pill> {e.status === 'active' ? <Pill tone="g">Active</Pill> : <Pill tone="r">Inactive</Pill>}</div>
      <div><div className="group-title" style={{ marginBottom: 8 }}>{monthLabel(k)} so far</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{md.map(ds => { const s = dayStatus(c, e, ds); return (
          <button type="button" key={ds} className={`mc bg-${CODE_TONE[s.code] || 'n'}`} title={`${nice(ds)}: ${s.label}`} aria-label={`${nice(ds)}: ${s.label || 'no record'}`} onClick={() => open(<AttLog id={e.id} ds={ds} />)}>{parseYmd(ds).getDate()}</button>
        ); })}</div>
        <p className="muted" style={{ marginTop: 8 }}>{row.c.P} present · {row.c.HD} half days · {row.c.A} absent · {row.c.L + row.c.LWP} on leave · {row.c.late} late</p></div>
      <Inset>{facts.map(([l, v]) => <Row key={l} label={l}><div className="v">{v}</div></Row>)}</Inset>
      <div><div className="group-title" style={{ marginBottom: 8 }}>Leave balance</div><Inset>{c.S.leaveTypes.filter(t => t.quota && eligible(e, t)).map(t => { const u = leaveUsed(c, e, t.id); return (
        <Row key={t.id} label={t.name} sub={`${u} used of ${t.quota}`}><BarTrack pct={(u / t.quota) * 100} style={{ maxWidth: 110 }} /><div className="v" style={{ width: 34 }}>{Math.max(0, t.quota - u)}</div></Row>
      ); })}</Inset></div>
    </SheetLayout>
  );
}

interface Form {
  name: string; phone: string; email: string; address: string; pin: string; city: string; state: string;
  dept: string; desig: string; cat: Cat; campus: string; shift: string; doj: string;
  salaryType: Employee['salaryType']; salary: string; payGroup: string; card: string;
  acct: string; ifsc: string; bank: string; branch: string; pf: boolean; esi: boolean;
}
interface Hint { text: string; bad?: boolean }

export function EmployeeForm({ id }: { id?: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet(); const { mode } = useSession();
  const found = id ? empOf(c.S, id) : undefined;
  const [f, setF] = useState<Form>(() => {
    const e = found, b = e?.bank;
    return {
      name: e?.name || '', phone: e?.phone || '', email: e?.email || '', address: e?.address || '', pin: e?.pin || '', city: e?.city || '', state: e?.state || '',
      dept: e ? e.dept : depts(c.S)[0] || '', desig: e?.desig || '', cat: e?.cat || 'Teaching', campus: e?.campus || 'main', shift: e?.shift || 'gen', doj: e ? e.doj : c.today,
      salaryType: e?.salaryType || 'monthly', salary: e ? String(e.salary ?? '') : '', payGroup: e?.payGroup || 'Teaching', card: e?.card || '',
      acct: b?.acct || '', ifsc: b?.ifsc || '', bank: b?.bank || '', branch: b?.branch || '', pf: e ? e.pf : true, esi: e ? e.esi : false,
    };
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(p => ({ ...p, [k]: v }));
  const [ifscHint, setIfscHint] = useState<Hint>({ text: found?.bank?.bank ? `${found.bank.bank} · ${found.bank.branch}` : '' });
  const [pinHint, setPinHint] = useState<Hint>({ text: '' });
  const [offices, setOffices] = useState<string[]>([]);
  /* Latest typed value, read when a look-up answers so a stale answer is ignored, and the value last looked up,
     so leaving the field without changing it does nothing (like the old 'change' event). */
  const ifscNow = useRef(f.ifsc), ifscDone = useRef(f.ifsc), pinNow = useRef(f.pin), pinDone = useRef(f.pin);
  const nameRef = useRef<HTMLInputElement>(null), salaryRef = useRef<HTMLInputElement>(null), acctRef = useRef<HTMLInputElement>(null), ifscRef = useRef<HTMLInputElement>(null), pinRef = useRef<HTMLInputElement>(null);
  const deptList = useId(), poList = useId();
  const server = mode === 'server';

  const ifscLookup = async (raw: string) => {
    const v = raw.trim().toUpperCase(); if (v === ifscDone.current) return; ifscDone.current = v; ifscNow.current = v;
    setF(p => ({ ...p, ifsc: v, bank: '', branch: '' }));
    if (!v) return setIfscHint({ text: '' }); if (!IFSC_RE.test(v)) return setIfscHint({ text: 'An IFSC is 11 characters, like SBIN0000300', bad: true });
    setIfscHint({ text: 'Looking up branch…' });
    try { const r = await lookup('ifsc', v, server); if (ifscNow.current !== v) return; setF(p => ({ ...p, bank: r.bank, branch: r.branch })); setIfscHint({ text: `${r.bank} · ${r.branch}${r.city ? ', ' + r.city : ''}` }); }
    catch (err) { if (ifscNow.current === v) setIfscHint({ text: lookupFail(err as Error), bad: true }); }
  };
  const pinLookup = async (raw: string) => {
    const v = raw.trim(); if (v === pinDone.current) return; pinDone.current = v;
    if (!v) return setPinHint({ text: '' }); if (!PIN_RE.test(v)) return setPinHint({ text: 'A PIN code is 6 digits', bad: true });
    setPinHint({ text: 'Looking up…' });
    try {
      const r = await lookup('pin', v, server); if (pinNow.current.trim() !== v) return;
      setF(p => ({ ...p, city: p.city.trim() ? p.city : r.district, state: p.state.trim() ? p.state : r.state }));
      setOffices([r.district, ...r.offices]);
      setPinHint({ text: `${r.district}, ${r.state}` });
    } catch (err) { if (pinNow.current.trim() === v) setPinHint({ text: lookupFail(err as Error), bad: true }); }
  };

  const save = () => {
    const name = f.name.trim(), salary = +f.salary.trim();
    if (!name) { toast('Enter the employee’s name'); nameRef.current?.focus(); return; }
    if (!salary) { toast('Enter the salary amount'); salaryRef.current?.focus(); return; }
    const acct = f.acct.trim().replace(/\s/g, ''), ifsc = f.ifsc.trim().toUpperCase(), pin = f.pin.trim();
    if (acct && !/^\d{9,18}$/.test(acct)) { toast('A bank account number is 9 to 18 digits'); acctRef.current?.focus(); return; }
    if (ifsc && !IFSC_RE.test(ifsc)) { toast('An IFSC is 11 characters, like SBIN0000300'); ifscRef.current?.focus(); return; }
    if (pin && !PIN_RE.test(pin)) { toast('A PIN code is 6 digits'); pinRef.current?.focus(); return; }
    const editing = !!(id && found);
    mutate(d => {
      let e = editing ? empOf(d, id) : undefined;
      if (!e) { const code = d.nextCode++; e = { id: 'e' + code, code, weekOff: [0], face: false, method: 'device', perms: { mobile: false, geo: false, autoOut: false }, status: 'active', gender: '' } as Employee; d.employees.push(e); }
      Object.assign(e, {
        name, phone: f.phone.trim(), email: f.email.trim(), dept: f.dept.trim() || 'Administration', desig: f.desig.trim() || 'Staff', cat: f.cat, campus: f.campus, shift: f.shift, doj: f.doj || c.today,
        salaryType: f.salaryType, salary, payGroup: f.payGroup, card: f.card.trim(), pf: f.pf, esi: f.esi,
        address: f.address.trim(), pin, city: f.city.trim(), state: f.state.trim(), bank: acct || ifsc ? { acct, ifsc, bank: f.bank.trim(), branch: f.branch.trim() } : null,
      });
    }, editing ? 'Changes saved' : `${name} added`, `${editing ? 'Updated' : 'Added'} employee ${name}`);
    close();
  };

  return (
    <SheetLayout title={id ? 'Edit employee' : 'Add employee'} foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>{id ? 'Save changes' : 'Add employee'}</Button></>}>
      <div className="group-title">Personal</div><div className="form-grid">
        <Field label="Full name" full>{fid => <Inp id={fid} ref={nameRef} value={f.name} onChange={ev => set('name', ev.target.value)} placeholder="e.g. Dr. Asha Kulkarni" required />}</Field>
        <Field label="Mobile number">{fid => <Inp id={fid} type="tel" value={f.phone} onChange={ev => set('phone', ev.target.value)} />}</Field>
        <Field label="Email">{fid => <Inp id={fid} type="email" value={f.email} onChange={ev => set('email', ev.target.value)} />}</Field>
      </div>
      <div className="group-title">Address</div><div className="form-grid">
        <Field label="Address" full>{fid => <Inp id={fid} value={f.address} onChange={ev => set('address', ev.target.value)} placeholder="House, street, area" autoComplete="street-address" />}</Field>
        <Field label="PIN code" hint={pinHint.text} hintBad={pinHint.bad}>{fid => <Inp id={fid} ref={pinRef} value={f.pin} inputMode="numeric" maxLength={6} placeholder="6 digits" autoComplete="postal-code"
          onChange={ev => { pinNow.current = ev.target.value; set('pin', ev.target.value); }} onBlur={ev => pinLookup(ev.target.value)} />}</Field>
        <Field label="City / district">{fid => <><Inp id={fid} value={f.city} list={poList} onChange={ev => set('city', ev.target.value)} /><datalist id={poList}>{offices.map((o, i) => <option key={`${i}-${o}`} value={o} />)}</datalist></>}</Field>
        <Field label="State">{fid => <Inp id={fid} value={f.state} onChange={ev => set('state', ev.target.value)} />}</Field>
      </div>
      <div className="group-title">Job</div><div className="form-grid">
        <Field label="Department">{fid => <><Inp id={fid} list={deptList} value={f.dept} onChange={ev => set('dept', ev.target.value)} /><datalist id={deptList}>{depts(c.S).map(x => <option key={x} value={x} />)}</datalist></>}</Field>
        <Field label="Designation">{fid => <Inp id={fid} value={f.desig} onChange={ev => set('desig', ev.target.value)} placeholder="e.g. Assistant Professor" />}</Field>
        <Field label="Category">{fid => <Select id={fid} value={f.cat} onChange={ev => set('cat', ev.target.value as Cat)} options={['Teaching', 'Non-teaching', 'Support']} />}</Field>
        <Field label="Campus">{fid => <Select id={fid} value={f.campus} onChange={ev => set('campus', ev.target.value)} options={c.S.campuses.map(x => [x.id, x.name] as [string, string])} />}</Field>
        <Field label="Shift">{fid => <Select id={fid} value={f.shift} onChange={ev => set('shift', ev.target.value)} options={c.S.shifts.map(s => [s.id, s.name + (s.start ? ` (${t12(s.start)} – ${t12(s.end)})` : ' (flexible)')] as [string, string])} />}</Field>
        <Field label="Date of joining">{fid => <Inp id={fid} type="date" value={f.doj} onChange={ev => set('doj', ev.target.value)} />}</Field>
      </div>
      <div className="group-title">Salary</div><div className="form-grid">
        <Field label="Salary type">{fid => <Select id={fid} value={f.salaryType} onChange={ev => set('salaryType', ev.target.value as Form['salaryType'])} options={[['monthly', 'Monthly'], ['hourly', 'Per lecture hour']]} />}</Field>
        <Field label="Amount (₹)">{fid => <Inp id={fid} ref={salaryRef} type="number" min={0} step={100} value={f.salary} onChange={ev => set('salary', ev.target.value)} />}</Field>
        <Field label="Pay group">{fid => <Select id={fid} value={f.payGroup} onChange={ev => set('payGroup', ev.target.value)} options={['Teaching', 'Non-teaching', 'Support Staff', 'Visiting']} />}</Field>
        <Field label="RFID card number">{fid => <Inp id={fid} value={f.card} onChange={ev => set('card', ev.target.value)} placeholder="Tap card on reader or type UID" />}</Field>
      </div>
      <div className="group-title">Bank account for salary</div><div className="form-grid">
        <Field label="Account number">{fid => <Inp id={fid} ref={acctRef} value={f.acct} onChange={ev => set('acct', ev.target.value)} inputMode="numeric" autoComplete="off" placeholder="9 to 18 digits" />}</Field>
        <Field label="IFSC" hint={ifscHint.text} hintBad={ifscHint.bad}>{fid => <Inp id={fid} ref={ifscRef} value={f.ifsc} maxLength={11} autoComplete="off" placeholder="e.g. SBIN0000300" style={{ textTransform: 'uppercase' }}
          onChange={ev => { ifscNow.current = ev.target.value.trim().toUpperCase(); set('ifsc', ev.target.value); }} onBlur={ev => ifscLookup(ev.target.value)} />}</Field>
      </div>
      <Inset>
        <Row label="Provident Fund" sub="12% of basic, capped at ₹15,000 basic"><Switch checked={f.pf} onChange={v => set('pf', v)} label="Provident Fund" /></Row>
        <Row label="ESI" sub="0.75% employee share, for gross up to ₹21,000"><Switch checked={f.esi} onChange={v => set('esi', v)} label="ESI" /></Row>
      </Inset>
    </SheetLayout>
  );
}
