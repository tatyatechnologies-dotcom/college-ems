'use client';
/* Leave & Holidays: leave rules, balances per person, and the academic holiday calendar. */
import { useState, type KeyboardEvent } from 'react';
import { useCtx, useMutate } from '@/lib/hooks';
import { active, eligible, leaveUsed } from '@/lib/domain';
import { DOW, MON, parseYmd } from '@/lib/format';
import { toast } from '@/lib/store';
import type { Ctx, LeaveType } from '@/lib/types';
import { Button, Card, Field, Input, PageHead, Person, Pill, Seg, Select, Switch } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';
import { EmployeeProfile } from './employees';

type Tab = 'types' | 'bal' | 'hol';
const onActivate = (fn: () => void) => (ev: KeyboardEvent) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } };

function Types({ c }: { c: Ctx }) {
  const { open } = useSheet();
  return (
    <div className="card"><div className="table-wrap" style={{ borderRadius: 'var(--r-lg)' }}><table className="t">
      <thead><tr><th>Leave</th><th>Code</th><th>Allocation</th><th>Carry forward</th><th>Applies to</th><th>Paid</th><th className="r">Days / year</th></tr></thead>
      <tbody>{c.S.leaveTypes.map(t => {
        const edit = () => open(<LeaveTypeForm id={t.id} />);
        return (
          <tr key={t.id} className="click" tabIndex={0} onClick={edit} onKeyDown={onActivate(edit)} aria-label={`${t.name}. Edit leave type`}>
            <td><b>{t.name}</b></td><td><Pill tone="p">{t.id}</Pill></td><td>{t.alloc}</td><td>{t.carry}</td><td>{t.who}</td>
            <td>{t.paid ? <Pill tone="g">Paid</Pill> : <Pill tone="r">Unpaid</Pill>}</td><td className="r">{t.quota || '–'}</td>
          </tr>
        );
      })}</tbody>
    </table></div></div>
  );
}

function Balances({ c }: { c: Ctx }) {
  const { open } = useSheet();
  const types = c.S.leaveTypes.filter(t => t.quota);
  return (
    <Card title="Balance remaining" sub={`Calendar year ${parseYmd(c.today).getFullYear()} · used / allowed`}>
      <div className="table-wrap"><table className="t">
        <thead><tr><th>Employee</th>{types.map(t => <th key={t.id} className="r">{t.name}</th>)}</tr></thead>
        <tbody>{active(c.S).filter(e => e.salaryType !== 'hourly').map(e => {
          const prof = () => open(<EmployeeProfile id={e.id} />);
          return (
            <tr key={e.id} className="click" tabIndex={0} onClick={prof} onKeyDown={onActivate(prof)} aria-label={`${e.name}. Open profile`}>
              <td><Person e={e} sub={e.dept} /></td>
              {types.map(t => {
                if (!eligible(e, t)) return <td key={t.id} className="r muted">–</td>;
                const u = leaveUsed(c, e, t.id), left = t.quota - u;
                return <td key={t.id} className="r"><b style={{ color: left <= 1 ? 'var(--red)' : 'inherit' }}>{Math.max(0, left)}</b> <small className="muted">{u}/{t.quota}</small></td>;
              })}
            </tr>
          );
        })}</tbody>
      </table></div>
    </Card>
  );
}

function Holidays({ c }: { c: Ctx }) {
  const mutate = useMutate();
  const [name, setName] = useState(''); const [date, setDate] = useState('');
  const list = [...c.S.holidays].sort((a, b) => a.date.localeCompare(b.date));
  const toggle = (ds: string, on: boolean) => mutate(d => { const h = d.holidays.find(x => x.date === ds); if (h) h.on = on; });
  const add = () => {
    const nm = name.trim(), dt = date.trim();
    if (!nm || !dt) { toast('Enter a name and pick a date'); return; }
    mutate(d => { d.holidays.push({ date: dt, name: nm, on: true }); }, 'Holiday added', `Added holiday ${nm}`);
    setName(''); setDate('');
  };
  return (
    <div className="grid cols-2">
      <Card title={`Academic year ${c.S.college.year}`} sub={`${list.filter(h => h.on).length} holidays switched on`}>
        <div className="card-body">{list.map(h => { const d = parseYmd(h.date); return (
          <div key={h.date + h.name} className="list-row">
            <span className={`mc bg-${h.date < c.today ? 'n' : 't'}`} style={{ width: 42, height: 42, borderRadius: 12, fontSize: 15, flex: 'none' }}>{d.getDate()}</span>
            <div className="mid"><b>{h.name}</b><span>{DOW[d.getDay()]}, {MON[d.getMonth()]} {d.getFullYear()}</span></div>
            <Switch checked={h.on} onChange={v => toggle(h.date, v)} label={h.name} />
          </div>
        ); })}</div>
      </Card>
      <Card title="Add a holiday" style={{ alignSelf: 'start' }}>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field label="Name">{fid => <Input id={fid} value={name} placeholder="e.g. College Foundation Day" onChange={ev => setName(ev.target.value)} />}</Field>
          <Field label="Date">{fid => <Input id={fid} type="date" value={date} onChange={ev => setDate(ev.target.value)} />}</Field>
          <Button variant="primary" onClick={add}>Add to calendar</Button>
          <p className="muted">Holidays count as paid days in payroll. Anyone who punches in on a holiday is marked present.</p>
        </div>
      </Card>
    </div>
  );
}

/* Add or edit a leave type. The short code can only be set when the type is created. */
export function LeaveTypeForm({ id }: { id?: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const t: LeaveType = (id && c.S.leaveTypes.find(x => x.id === id)) || { id: '', name: '', quota: 6, alloc: 'Every academic year', carry: 'Lapses at year end', who: 'All staff', paid: true };
  const [name, setName] = useState(t.name); const [code, setCode] = useState(t.id); const [quota, setQuota] = useState(String(t.quota));
  const [who, setWho] = useState(t.who); const [alloc, setAlloc] = useState(t.alloc); const [carry, setCarry] = useState(t.carry); const [paid, setPaid] = useState(t.paid);
  const save = () => {
    const nm = name.trim(); const existing = id ? c.S.leaveTypes.find(x => x.id === id) : undefined;
    if (!nm) { toast('Give the leave a name'); return; }
    const newId = existing ? existing.id : (code.trim() || nm.slice(0, 2)).toUpperCase();
    if (!existing && c.S.leaveTypes.some(x => x.id === newId)) { toast(`The code ${newId} is already used`); return; }
    mutate(d => {
      let lt = d.leaveTypes.find(x => x.id === newId);
      if (!lt) { lt = { id: newId, name: '', quota: 0, alloc: '', carry: '', paid: true, who: '' }; d.leaveTypes.push(lt); }
      Object.assign(lt, { name: nm, quota: +quota.trim() || 0, who: who.trim() || lt.who, alloc: alloc.trim(), carry: carry.trim(), paid });
    }, 'Leave type saved', `Saved leave type ${nm}`);
    close();
  };
  return (
    <SheetLayout title={id ? 'Edit leave type' : 'New leave type'} foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}>
      <div className="form-grid">
        <Field label="Name">{fid => <Input id={fid} value={name} placeholder="e.g. Maternity Leave" onChange={ev => setName(ev.target.value)} />}</Field>
        <Field label="Short code">{fid => <Input id={fid} value={code} maxLength={4} disabled={!!id} onChange={ev => setCode(ev.target.value)} />}</Field>
        <Field label="Days per year">{fid => <Input id={fid} type="number" min={0} value={quota} onChange={ev => setQuota(ev.target.value)} />}</Field>
        <Field label="Applies to">{fid => <Select id={fid} value={who} onChange={ev => setWho(ev.target.value)} options={['All staff', 'Teaching', 'Non-teaching, Support']} />}</Field>
        <Field label="Allocation" full>{fid => <Input id={fid} value={alloc} onChange={ev => setAlloc(ev.target.value)} />}</Field>
        <Field label="Carry forward" full>{fid => <Input id={fid} value={carry} onChange={ev => setCarry(ev.target.value)} />}</Field>
      </div>
      <div className="inset"><div className="row"><div className="l"><b>Paid leave</b><span>Unpaid leave reduces payable days</span></div><Switch checked={paid} onChange={setPaid} label="Paid leave" /></div></div>
    </SheetLayout>
  );
}

export default function Leave() {
  const c = useCtx(); const { open } = useSheet();
  const [tab, setTab] = useState<Tab>('types');
  return <>
    <PageHead title="Leave & Holidays" sub="Leave rules, balances and the academic holiday calendar." actions={<>
      <Seg value={tab} options={[['types', 'Leave types'], ['bal', 'Balances'], ['hol', 'Holiday calendar']]} onChange={setTab} label="Leave view" />
      {tab === 'types' && <Button variant="primary" icon="plus" onClick={() => open(<LeaveTypeForm />)}>New leave type</Button>}
    </>} />
    {tab === 'types' ? <Types c={c} /> : tab === 'bal' ? <Balances c={c} /> : <Holidays c={c} />}
  </>;
}
