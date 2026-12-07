'use client';
/* Loans & Advances: loans are recovered in monthly instalments, advances from the next salary. */
import { useState } from 'react';
import { useCtx, useMutate } from '@/lib/hooks';
import { active, emp } from '@/lib/domain';
import { inr, nice, uid } from '@/lib/format';
import { toast } from '@/lib/store';
import type { Loan } from '@/lib/types';
import { Button, Empty, Field, Input, PageHead, Person, Pill, Select, Tile } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';

export function LoanForm() {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const opts = active(c.S).map(e => [e.id, `${e.name} · ${e.dept}`] as [string, string]);
  const [who, setWho] = useState(opts[0]?.[0] ?? ''); const [name, setName] = useState(''); const [type, setType] = useState<Loan['type']>('Loan');
  const [amount, setAmount] = useState(''); const [emiS, setEmi] = useState(''); const [date, setDate] = useState(c.today);
  const save = () => {
    const amt = +amount.trim(), emi = +emiS.trim() || amt;
    if (!amt) { toast('Enter the amount'); return; }
    const e = emp(c.S, who); if (!e) return;
    mutate(d => { d.loans.unshift({ id: 'l' + uid(), emp: e.id, name: name.trim() || (type === 'Loan' ? 'Loan' : 'Salary advance'), type, amount: amt, emi: Math.min(emi, amt), paid: 0, date: date.trim() || c.today }); },
      'Added', `Gave ${type.toLowerCase()} of ${inr(amt)} to ${e.name}`);
    close();
  };
  return (
    <SheetLayout title="Add loan or advance" foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>Add</Button></>}>
      <div className="form-grid">
        <Field label="Employee" full>{fid => <Select id={fid} value={who} onChange={ev => setWho(ev.target.value)} options={opts} />}</Field>
        <Field label="Name" full>{fid => <Input id={fid} value={name} placeholder="e.g. Medical loan" onChange={ev => setName(ev.target.value)} />}</Field>
        <Field label="Type">{fid => <Select id={fid} value={type} onChange={ev => setType(ev.target.value as Loan['type'])} options={['Loan', 'Advance']} />}</Field>
        <Field label="Amount (₹)">{fid => <Input id={fid} type="number" min={0} step={500} value={amount} onChange={ev => setAmount(ev.target.value)} />}</Field>
        <Field label="Monthly instalment (₹)">{fid => <Input id={fid} type="number" min={0} step={500} value={emiS} onChange={ev => setEmi(ev.target.value)} />}</Field>
        <Field label="Given on">{fid => <Input id={fid} type="date" value={date} onChange={ev => setDate(ev.target.value)} />}</Field>
      </div>
      <p className="muted">The instalment is deducted automatically each time payroll is finalized. For an advance, set the instalment equal to the amount.</p>
    </SheetLayout>
  );
}

export function LoanPay({ id }: { id: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const l = c.S.loans.find(x => x.id === id); const e = l && emp(c.S, l.emp);
  const [amt, setAmt] = useState(l ? String(Math.min(l.emi, l.amount - l.paid)) : '');
  if (!l || !e) return <SheetLayout title="Record repayment"><Empty>This loan is no longer on record.</Empty></SheetLayout>;
  const save = () => {
    const a = +amt.trim(); if (!a) { toast('Enter an amount'); return; }
    mutate(d => { const x = d.loans.find(y => y.id === id); if (x) x.paid = Math.min(x.amount, x.paid + a); }, 'Repayment recorded', `Recorded ${inr(a)} repayment from ${e.name}`);
    close();
  };
  return (
    <SheetLayout title="Record repayment" foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>Record</Button></>}>
      <p>{e.name} · {l.name} · balance {inr(l.amount - l.paid)}</p>
      <Field label="Amount received (₹)">{fid => <Input id={fid} type="number" min={0} value={amt} onChange={ev => setAmt(ev.target.value)} />}</Field>
    </SheetLayout>
  );
}

export default function Loans() {
  const c = useCtx(); const { open } = useSheet();
  const list = c.S.loans, live = list.filter(l => l.amount > l.paid);
  return <>
    <PageHead title="Loans & Advances" sub="Loans are recovered in monthly instalments. Advances are recovered from the next salary."
      actions={<Button variant="primary" icon="plus" onClick={() => open(<LoanForm />)}>Add loan or advance</Button>} />
    <div className="tiles">
      <Tile label="Active" value={live.length} sub="Loans and advances" icon="bank" tone="b" />
      <Tile label="Given out" value={inr(list.reduce((a, l) => a + l.amount, 0))} sub="Total amount" icon="rupee" tone="p" />
      <Tile label="Recovered" value={inr(list.reduce((a, l) => a + l.paid, 0))} sub="Through payroll" icon="check" tone="g" />
      <Tile label="Outstanding" value={inr(list.reduce((a, l) => a + l.amount - l.paid, 0))} sub="Still to recover" icon="clock" tone="o" />
    </div>
    <div className="card">{list.length ? (
      <div className="table-wrap" style={{ borderRadius: 'var(--r-lg)' }}><table className="t">
        <thead><tr><th>Employee</th><th>Name</th><th>Type</th><th>Given on</th><th className="r">Amount</th><th className="r">Monthly EMI</th><th>Repaid</th><th className="r">Balance</th><th></th></tr></thead>
        <tbody>{list.map(l => {
          const e = emp(c.S, l.emp); if (!e) return null; const pct = (l.paid / l.amount) * 100;
          return (
            <tr key={l.id}>
              <td><Person e={e} sub={e.dept} /></td><td>{l.name}</td><td><Pill tone={l.type === 'Loan' ? 'b' : 'p'}>{l.type}</Pill></td>
              <td className="num">{nice(l.date)}</td><td className="r">{inr(l.amount)}</td><td className="r">{inr(l.emi)}</td>
              <td><span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 130 }}><span className="bar-track"><i style={{ width: `${pct}%`, background: pct >= 100 ? '#34c759' : 'var(--accent)' }} /></span><small className="num muted">{Math.round(pct)}%</small></span></td>
              <td className="r"><b>{inr(l.amount - l.paid)}</b></td>
              <td>{l.amount > l.paid ? <Button size="sm" onClick={() => open(<LoanPay id={l.id} />)}>Record repayment</Button> : <Pill tone="g">Closed</Pill>}</td>
            </tr>
          );
        })}</tbody>
      </table></div>
    ) : <Empty>No loans or advances yet.</Empty>}</div>
  </>;
}
