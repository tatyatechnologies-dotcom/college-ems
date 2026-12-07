'use client';
/* Payroll: salaries worked out from attendance, leave, late marks, statutory deductions and loan EMIs.
   Also the payslip, the bank-transfer list and the statutory switches. */
import { useState, type KeyboardEvent } from 'react';
import { useCtx, useMutate } from '@/lib/hooks';
import { active, emp, payMonths, payrollRow, runFor, type PayRow } from '@/lib/domain';
import { inr, monthKey, monthLabel, nice, niceShort, parseYmd } from '@/lib/format';
import { copyText } from '@/lib/actions';
import { toast } from '@/lib/store';
import type { Ctx, State } from '@/lib/types';
import { Button, Card, Empty, Inset, PageHead, Person, Pill, Row, Select, Switch, Tile } from '@/components/ui';
import { SheetLayout, useSheet } from '@/components/Sheet';
import { EmployeeForm } from './employees';

const copyFail = () => toast('Copy is blocked here. Select the table and copy it.');
const onKeys = (fn: () => void) => (ev: KeyboardEvent) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } };
const dash = (n: number) => (n ? inr(n) : '–');
const rowsFor = (c: Ctx, k: string) => active(c.S).map(e => payrollRow(c, e, k));
const hasBank = (r: PayRow) => !!(r.e.bank && r.e.bank.acct && r.e.bank.ifsc);
const lakh = (n: number) => Math.round(n).toLocaleString('en-IN');

type TotKey = 'grossEarn' | 'pf' | 'esi' | 'pt' | 'tds' | 'penalty' | 'loan' | 'net' | 'earned' | 'ot';
const TOT_KEYS: TotKey[] = ['grossEarn', 'pf', 'esi', 'pt', 'tds', 'penalty', 'loan', 'net', 'earned', 'ot'];
const totals = (rows: PayRow[]) => Object.fromEntries(TOT_KEYS.map(f => [f, rows.reduce((a, r) => a + r[f], 0)])) as Record<TotKey, number>;

/* ---------- payslip ---------- */
export function Payslip({ id, k }: { id: string; k: string }) {
  const c = useCtx(); const S = c.S;
  const e = emp(S, id);
  if (!e) return <SheetLayout title="Payslip"><Empty>This person is no longer on the staff list.</Empty></SheetLayout>;
  const r = payrollRow(c, e, k), col = S.college, hourly = e.salaryType === 'hourly';
  const earn: [string, number][] = hourly ? [['Lecture hours (' + r.hours + ' h × ' + inr(e.salary) + ')', r.earned]] : [['Basic', r.basic], ['Dearness allowance', r.da], ['House rent allowance', r.hra], ['Special allowance', r.special], ['Overtime', r.ot]];
  const ded = ([['Provident Fund', r.pf], ['ESI', r.esi], ['Professional Tax', r.pt], ['Income tax (TDS)', r.tds], ['Late-mark fine', r.penalty], ['Loan / advance EMI', r.loan]] as [string, number][]).filter(x => x[1]);
  const loans = S.loans.filter(l => l.emp === e.id);
  const kv: [string, string | number][] = [['Name', e.name], ['Code', e.code], ['Designation', e.desig], ['Department', e.dept], ['Paid days', hourly ? r.hours + ' h' : `${r.paidDays} of ${r.all}`], ['Pay group', e.payGroup], ['Present', r.c.P], ['Leave', r.c.L + r.c.LWP],
    ...(e.bank && e.bank.acct ? [['Paid to', `${e.bank.bank || e.bank.ifsc} ····${e.bank.acct.slice(-4)}`] as [string, string]] : [])];
  return (
    <SheetLayout title="Payslip">
      <div className="paper">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><div><h3>{col.name}</h3><div className="muted">{col.address}</div></div><div style={{ textAlign: 'right' }}><b>Payslip</b><div className="muted">{monthLabel(k)}</div></div></div>
        <div className="kv">{kv.map(([a, v]) => <div key={a}><span>{a}</span><b>{v}</b></div>)}</div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16 }}>
          <table><tbody><tr><th>Earnings</th><th className="r">₹</th></tr>{earn.map(([a, v]) => <tr key={a}><td>{a}</td><td className="r">{lakh(v)}</td></tr>)}<tr><th>Gross</th><th className="r">{lakh(r.grossEarn)}</th></tr></tbody></table>
          <table><tbody><tr><th>Deductions</th><th className="r">₹</th></tr>{ded.length ? ded.map(([a, v]) => <tr key={a}><td>{a}</td><td className="r">{lakh(v)}</td></tr>) : <tr><td className="muted">None</td><td /></tr>}<tr><th>Total</th><th className="r">{lakh(r.deduct)}</th></tr></tbody></table>
        </div>
        <div className="net"><span>Net pay</span><b>{inr(r.net)}</b></div>
        {S.payslip.showLoan && loans.length > 0 && <>
          <p style={{ marginTop: 14 }}><b>Loans and advances</b></p>
          <table><tbody><tr><th>Loan</th><th className="r">Amount</th><th className="r">Repaid</th><th className="r">Balance</th></tr>
            {loans.map(l => <tr key={l.id}><td>{l.name}</td><td className="r">{l.amount.toLocaleString('en-IN')}</td><td className="r">{l.paid.toLocaleString('en-IN')}</td><td className="r">{(l.amount - l.paid).toLocaleString('en-IN')}</td></tr>)}</tbody></table>
        </>}
        <p className="muted" style={{ marginTop: 12 }}>Net pay = gross earnings − total deductions. This is a computer-generated payslip.</p>
      </div>
    </SheetLayout>
  );
}

/* ---------- bank transfer list: name, account, IFSC, amount, narration ---------- */
function BankSheet({ k }: { k: string }) {
  const c = useCtx(); const { open, close } = useSheet();
  const rows = rowsFor(c, k).filter(r => r.net > 0), ok = rows.filter(hasBank), miss = rows.filter(r => !hasBank(r));
  const copy = () => copyText([['Beneficiary name', 'Account number', 'IFSC', 'Amount', 'Narration'], ...ok.map(r => [r.e.name, r.e.bank!.acct, r.e.bank!.ifsc, Math.round(r.net), `Salary ${monthLabel(k)}`])].map(x => x.join('\t')).join('\n'), () => toast(`Copied ${ok.length} transfers.`), copyFail);
  return (
    <SheetLayout title={`Bank transfer · ${monthLabel(k)}`} foot={<><Button onClick={close}>Close</Button><Button variant="primary" icon="copy" disabled={!ok.length} onClick={copy}>Copy for bank upload</Button></>}>
      <div className="tiles" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
        <Tile label="Ready to pay" value={inr(ok.reduce((a, r) => a + r.net, 0))} sub={`${ok.length} accounts`} icon="bank" tone="g" />
        <Tile label="Missing bank details" value={String(miss.length)} sub={miss.length ? 'Paid another way' : 'Everyone is set'} icon="warn" tone={miss.length ? 'o' : 'g'} />
      </div>
      {miss.length > 0 && <div><div className="group-title" style={{ marginBottom: 8 }}>Add bank details for</div><Inset>
        {miss.map(r => { const go = () => open(<EmployeeForm id={r.e.id} />); return (
          <div key={r.e.id} className="row click" tabIndex={0} role="button" onClick={go} onKeyDown={onKeys(go)} aria-label={`Add bank details for ${r.e.name}`}><div className="l"><b>{r.e.name}</b><span>{r.e.dept}</span></div><div className="v">{inr(r.net)}</div></div>
        ); })}
      </Inset></div>}
      <div><div className="group-title" style={{ marginBottom: 8 }}>Transfers</div><Inset>
        {ok.length ? ok.map(r => <div key={r.e.id} className="row"><div className="l"><b>{r.e.name}</b><span>{r.e.bank!.bank || r.e.bank!.ifsc} ····{r.e.bank!.acct.slice(-4)} · {r.e.bank!.ifsc}</span></div><div className="v">{inr(r.net)}</div></div>)
          : <div className="row"><div className="l"><span>No one has bank details yet. Add them from each employee’s profile.</span></div></div>}
      </Inset></div>
      <p className="muted">“Copy for bank upload” copies one line per transfer: beneficiary name, account number, IFSC, amount and narration. Paste it into your bank’s bulk-payment template.</p>
    </SheetLayout>
  );
}

/* ---------- statutory switches ---------- */
type StatKey = keyof State['statutory'];
const STAT: [StatKey, string, string][] = [
  ['pf', 'Provident Fund', '12% of basic pay, basic capped at ₹15,000'],
  ['esi', 'Employees’ State Insurance', '0.75% for staff with gross up to ₹21,000'],
  ['pt', 'Professional Tax', '₹200 a month above ₹10,000 (Maharashtra slab)'],
  ['lwf', 'Labour Welfare Fund', 'Deducted in June and December'],
  ['gratuity', 'Gratuity', 'Accrued for staff with 5+ years of service'],
  ['tds', 'Income tax (TDS)', 'New regime, spread across the year'],
];
function Statutory() {
  const c = useCtx(); const mutate = useMutate();
  return (
    <SheetLayout title="Statutory compliance">
      <Inset>{STAT.map(([k, t, d]) => <Row key={k} label={t} sub={d}><Switch checked={c.S.statutory[k]} label={t} onChange={v => mutate(s => { s.statutory[k] = v; })} /></Row>)}</Inset>
      <p className="muted">These rates follow current government rules. Changing them affects the cost-to-college figures in payroll.</p>
    </SheetLayout>
  );
}

/* ---------- screen ---------- */
const GROUPS: (string | [string, string])[] = [['', 'All pay groups'], 'Teaching', 'Non-teaching', 'Support Staff', 'Visiting'];

export default function View() {
  const c = useCtx(); const mutate = useMutate(); const { open } = useSheet();
  const [pk, setPk] = useState(''); const [grp, setGrp] = useState('');
  const months = payMonths(c), k = months.includes(pk) ? pk : months[1] || months[0];
  if (!k) return <><PageHead title="Payroll" sub="Salaries are worked out from attendance, leave, late marks, statutory deductions and loan EMIs." /><Card><Empty>No attendance has been recorded yet.</Empty></Card></>;

  const S = c.S, st = S.statutory, run = runFor(S, k);
  const rows = active(S).filter(e => !grp || e.payGroup === grp).map(e => payrollRow(c, e, k));
  const tot = totals(rows);
  const partial = k === monthKey(parseYmd(c.today));
  const status = run ? (run.paid ? <Pill tone="g">{'Paid on ' + niceShort(run.paid)}</Pill> : <Pill tone="b">Finalized</Pill>) : <Pill tone="o">{partial ? 'Month in progress' : 'Draft'}</Pill>;

  const finalize = () => {
    const all = rowsFor(c, k);
    mutate(d => {
      all.forEach(r => d.loans.filter(l => l.emp === r.e.id && l.amount - l.paid > 0).forEach(l => { l.paid = Math.min(l.amount, l.paid + l.emi); }));
      d.runs.unshift({ month: k, count: all.length, net: all.reduce((a, r) => a + r.net, 0), on: c.today, paid: '', slips: Object.fromEntries(all.map(r => [r.e.id, { net: r.net }])) });
    }, `${monthLabel(k)} finalized`, `Finalized payroll for ${monthLabel(k)}`);
  };
  const markPaid = () => mutate(d => { const r = runFor(d, k); if (r) r.paid = c.today; }, 'Marked as paid', `Marked ${monthLabel(k)} salaries as paid`);
  const copyTable = () => {
    const h = ['Code', 'Name', 'Department', 'Paid days', 'Earned', 'Overtime', 'PF', 'ESI', 'PT', 'TDS', 'Late fine', 'Loan EMI', 'Net pay'];
    copyText([h, ...rowsFor(c, k).map(r => [r.e.code, r.e.name, r.e.dept, r.e.salaryType === 'hourly' ? r.hours + 'h' : r.paidDays, r.earned, r.ot, r.pf, r.esi, r.pt, r.tds, r.penalty, r.loan, r.net])].map(x => x.join('\t')).join('\n'),
      () => toast('Copied. Paste into Excel or Google Sheets.'), copyFail);
  };

  return <>
    <PageHead title="Payroll" sub="Salaries are worked out from attendance, leave, late marks, statutory deductions and loan EMIs." actions={<>
      <Button icon="shield" onClick={() => open(<Statutory />)}>Statutory</Button>
      <Button icon="copy" onClick={copyTable}>Copy as table</Button>
      <Button icon="bank" onClick={() => open(<BankSheet k={k} />)}>Bank transfer</Button>
      {run ? (run.paid ? null : <Button variant="good" onClick={markPaid}>Mark as paid</Button>)
        : <Button variant="primary" onClick={finalize} disabled={partial} title={partial ? 'Finish the month first' : undefined}>Finalize {monthLabel(k)}</Button>}
    </>} />
    <div className="tiles">
      <Tile label="Gross earnings" value={inr(tot.grossEarn)} sub={`${rows.length} employees`} icon="rupee" tone="b" />
      <Tile label="Deductions" value={inr(tot.pf + tot.esi + tot.pt + tot.tds + tot.penalty)} sub="PF, ESI, PT, TDS, late marks" icon="shield" tone="o" />
      <Tile label="Loan recovery" value={inr(tot.loan)} sub="EMIs this month" icon="bank" tone="p" />
      <Tile label="Net payable" value={inr(tot.net)} sub={monthLabel(k)} icon="check" tone="g" />
    </div>
    <Card title={<><h2>{monthLabel(k)}</h2>{status}</>} right={<>
      <Select value={k} onChange={ev => setPk(ev.target.value)} options={months.map(m => [m, monthLabel(m)] as [string, string])} aria-label="Month" />
      <Select value={grp} onChange={ev => setGrp(ev.target.value)} options={GROUPS} aria-label="Pay group" />
    </>}>
      {partial && <div className="card-body" style={{ paddingTop: 0 }}><p className="muted">This month is still running. Figures cover days up to today and will change.</p></div>}
      <div className="table-wrap"><table className="t">
        <thead><tr><th className="stick">Employee</th><th className="r">Present</th><th className="r">Half</th><th className="r">Leave</th><th className="r">Absent</th><th className="r">Late</th><th className="r">Paid days</th><th className="r">Fixed pay</th><th className="r">Earned</th><th className="r">Overtime</th>
          {st.pf && <th className="r">PF</th>}{st.esi && <th className="r">ESI</th>}{st.pt && <th className="r">PT</th>}{st.tds && <th className="r">TDS</th>}<th className="r">Late fine</th><th className="r">Loan EMI</th><th className="r">Net pay</th></tr></thead>
        <tbody>{rows.map(r => {
          const hourly = r.e.salaryType === 'hourly'; const slip = () => open(<Payslip id={r.e.id} k={k} />, { wide: true });
          return (
            <tr key={r.e.id} className="click" tabIndex={0} onClick={slip} onKeyDown={onKeys(slip)} aria-label={`${r.e.name}: net pay ${inr(r.net)}. Open payslip`}>
              <td className="stick"><Person e={r.e} sub={r.e.payGroup} /></td><td className="r">{r.c.P}</td><td className="r">{r.c.HD}</td><td className="r">{r.c.L + r.c.LWP}</td><td className="r">{r.c.A}</td><td className="r">{r.c.late}</td>
              <td className="r">{hourly ? r.hours + ' h' : r.paidDays + '/' + r.all}</td><td className="r">{inr(r.e.salary)}{hourly ? '/h' : ''}</td><td className="r">{inr(r.earned)}</td><td className="r">{dash(r.ot)}</td>
              {st.pf && <td className="r">{dash(r.pf)}</td>}{st.esi && <td className="r">{dash(r.esi)}</td>}{st.pt && <td className="r">{dash(r.pt)}</td>}{st.tds && <td className="r">{dash(r.tds)}</td>}
              <td className="r">{dash(r.penalty)}</td><td className="r">{dash(r.loan)}</td><td className="r"><b>{inr(r.net)}</b></td>
            </tr>
          );
        })}</tbody>
        <tfoot><tr><td className="stick">Total</td><td colSpan={7} /><td className="r">{inr(tot.earned)}</td><td className="r">{inr(tot.ot)}</td>
          {st.pf && <td className="r">{inr(tot.pf)}</td>}{st.esi && <td className="r">{inr(tot.esi)}</td>}{st.pt && <td className="r">{inr(tot.pt)}</td>}{st.tds && <td className="r">{inr(tot.tds)}</td>}
          <td className="r">{inr(tot.penalty)}</td><td className="r">{inr(tot.loan)}</td><td className="r">{inr(tot.net)}</td></tr></tfoot>
      </table></div>
    </Card>
    <Card title="Payroll history">
      {S.runs.length ? <div className="table-wrap"><table className="t">
        <thead><tr><th>Month</th><th className="r">Employees</th><th className="r">Net amount</th><th>Finalized</th><th>Paid</th></tr></thead>
        <tbody>{S.runs.map(r => { const pick = () => setPk(r.month); return (
          <tr key={r.month} className="click" tabIndex={0} onClick={pick} onKeyDown={onKeys(pick)} aria-label={`Show ${monthLabel(r.month)}`}>
            <td><b>{monthLabel(r.month)}</b></td><td className="r">{r.count}</td><td className="r">{inr(r.net)}</td><td>{nice(r.on)}</td><td>{r.paid ? <Pill tone="g">{nice(r.paid)}</Pill> : <Pill tone="o">Not yet</Pill>}</td>
          </tr>
        ); })}</tbody>
      </table></div> : <Empty>No month has been finalized yet. Finalize a completed month to lock its figures and recover loan EMIs.</Empty>}
    </Card>
  </>;
}
