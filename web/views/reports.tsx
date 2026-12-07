'use client';
/* Reports: pick a report and a month, then copy the table into a spreadsheet. */
import { useState } from 'react';
import { useCtx } from '@/lib/hooks';
import { active, dayStatus, depts, monthDays, payMonths, payrollRow, rec, shiftOf } from '@/lib/domain';
import { dur, inr, monthLabel, nice, t12 } from '@/lib/format';
import { copyText } from '@/lib/actions';
import { toast } from '@/lib/store';
import type { Ctx, Employee } from '@/lib/types';
import { Button, Card, Empty, PageHead, Select } from '@/components/ui';

type Cell = string | number;
type Report = [name: string, desc: string, fn: (c: Ctx, k: string) => [Cell[], Cell[][]]];

const REPORTS: Record<string, Report> = {
  late: ['Late arrivals', 'Who came in after grace time this month', (c, k) => {
    const rows = active(c.S).map(e => [e, payrollRow(c, e, k).c.late] as [Employee, number]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    return [['Employee', 'Department', 'Shift', 'Late days', 'Fine'], rows.map(([e, n]) => [e.name, e.dept, shiftOf(c.S, e).name, n, inr(Math.max(0, n - c.S.rules.lateAllowed) * c.S.rules.latePenalty)])];
  }],
  hours: ['Working hours', 'Total hours and overtime per person this month', (c, k) => [['Employee', 'Department', 'Days worked', 'Hours', 'Avg per day', 'Overtime'], active(c.S).map(e => {
    const r = payrollRow(c, e, k); const dd = r.c.P + r.c.HD;
    return [e.name, e.dept, dd, (r.c.mins / 60).toFixed(1), dd ? dur(r.c.mins / dd) : '–', dur(r.c.ot)];
  })]],
  leave: ['Leave taken', 'Leave days by type this month', (c, k) => {
    const types = c.S.leaveTypes.filter(t => t.id !== 'CO'); const { days } = monthDays(c, k);
    const rows = active(c.S).map(e => { const n: Record<string, number> = {}; days.forEach(ds => { const l = rec(c.S, ds, e.id)?.leave; if (l) n[l] = (n[l] || 0) + 1; }); return [e, n] as [Employee, Record<string, number>]; }).filter(x => Object.keys(x[1]).length);
    return [['Employee', 'Department', ...types.map(t => t.id), 'Total'], rows.map(([e, n]) => [e.name, e.dept, ...types.map(t => n[t.id] || 0), Object.values(n).reduce((a, b) => a + b, 0)])];
  }],
  dept: ['Department summary', 'Attendance rate by department this month', (c, k) => [['Department', 'Staff', 'Present days', 'Absent days', 'Leave days', 'Attendance'], depts(c.S).map(d => {
    const rs = active(c.S).filter(e => e.dept === d && e.salaryType !== 'hourly').map(e => payrollRow(c, e, k));
    const p = rs.reduce((a, r) => a + r.c.P + r.c.HD * 0.5, 0), a = rs.reduce((x, r) => x + r.c.A, 0), l = rs.reduce((x, r) => x + r.c.L + r.c.LWP, 0);
    return [d, rs.length, p, a, l, p + a + l ? Math.round((p / (p + a + l)) * 100) + '%' : '–'] as Cell[];
  }).filter(r => r[1])]],
  missing: ['Missing punches', 'Days with a punch-in but no punch-out', (c, k) => {
    const out: Cell[][] = [];
    monthDays(c, k).days.forEach(ds => active(c.S).forEach(e => { if (dayStatus(c, e, ds).code === 'MP') out.push([nice(ds), e.name, e.dept, t12(rec(c.S, ds, e.id)?.in)]); }));
    return [['Date', 'Employee', 'Department', 'Punch in'], out];
  }],
  payreg: ['Salary register', 'Earnings and deductions for the month', (c, k) => [['Code', 'Employee', 'Earned', 'PF', 'ESI', 'PT', 'TDS', 'Loan', 'Net'], active(c.S).map(e => {
    const r = payrollRow(c, e, k);
    return [e.code, e.name, inr(r.grossEarn), inr(r.pf), inr(r.esi), inr(r.pt), inr(r.tds), inr(r.loan), inr(r.net)];
  })]],
};

export default function View() {
  const c = useCtx();
  const [rk, setRk] = useState(''); const [rep, setRep] = useState('late');
  const months = payMonths(c), k = months.includes(rk) ? rk : months[0], id = REPORTS[rep] ? rep : 'late';
  const head = <PageHead title="Reports" sub="Pick a report, then copy it into a spreadsheet." actions={k ? <Select value={k} onChange={ev => setRk(ev.target.value)} options={months.map(m => [m, monthLabel(m)] as [string, string])} aria-label="Month" /> : undefined} />;
  if (!k) return <>{head}<Card><Empty>Nothing to report for this month.</Empty></Card></>;
  const [name, desc, fn] = REPORTS[id]; const [h, rows] = fn(c, k);
  const copy = () => { if (!rows.length) return; copyText([h, ...rows].map(r => r.map(String).join('\t')).join('\n'), () => toast('Copied. Paste into Excel or Google Sheets.'), () => toast('Copy is blocked here. Select the table and copy it.')); };
  return <>
    {head}
    <div className="toolbar">{Object.entries(REPORTS).map(([key, [n]]) => <button type="button" key={key} className={`chip ${id === key ? 'on' : ''}`} aria-pressed={id === key} onClick={() => setRep(key)}>{n}</button>)}</div>
    <Card title={name} sub={`${desc} · ${monthLabel(k)}`} right={<Button size="sm" variant="primary" icon="copy" onClick={copy}>Copy as table</Button>}>
      {rows.length ? <div className="table-wrap"><table className="t" id="rep-table">
        <thead><tr>{h.map((x, i) => <th key={i} className={i > 1 ? 'r' : ''}>{x}</th>)}</tr></thead>
        <tbody>{rows.map((r, j) => <tr key={j}>{r.map((x, i) => <td key={i} className={i > 1 ? 'r' : ''}>{x}</td>)}</tr>)}</tbody>
      </table></div> : <Empty>Nothing to report for this month.</Empty>}
    </Card>
  </>;
}
