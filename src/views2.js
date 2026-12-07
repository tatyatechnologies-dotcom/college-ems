/* Views: payroll, loans, ID cards & devices, announcements, letters, reports, staff app, roles, activity, settings. */

/* ---------- payroll ---------- */
VIEWS.payroll = () => {
  const months = payMonths(), k = months.includes(ui.q.pk) ? ui.q.pk : months[1] || months[0];
  const run = runFor(k), grp = ui.q.pg || '';
  const rows = active().filter(e => !grp || e.payGroup === grp).map(e => payrollRow(e, k));
  const tot = rows.reduce((a, r) => { ['grossEarn', 'pf', 'esi', 'pt', 'tds', 'penalty', 'loan', 'net'].forEach(f => (a[f] = (a[f] || 0) + r[f])); return a; }, {});
  const partial = k === monthKey(TODAY);
  const status = run ? (run.paid ? pill('Paid on ' + niceShort(run.paid), 'g') : pill('Finalized', 'b')) : pill(partial ? 'Month in progress' : 'Draft', 'o');
  const st = S.statutory;
  return `${head('Payroll', 'Salaries are worked out from attendance, leave, late marks, statutory deductions and loan EMIs.', `<button class="btn" data-act="statutory">${ic('shield')}Statutory</button><button class="btn" data-act="payCopy" data-k="${k}">${ic('copy')}Copy as table</button><button class="btn" data-act="payBank" data-k="${k}">${ic('bank')}Bank transfer</button>${run ? (run.paid ? '' : `<button class="btn good" data-act="payPaid" data-k="${k}">Mark as paid</button>`) : `<button class="btn primary" data-act="payFinal" data-k="${k}" ${partial ? 'disabled title="Finish the month first"' : ''}>Finalize ${monthLabel(k)}</button>`}`)}
  <div class="tiles">
    ${tile('Gross earnings', inr(tot.grossEarn || 0), `${rows.length} employees`, 'rupee', 'b')}
    ${tile('Deductions', inr((tot.pf || 0) + (tot.esi || 0) + (tot.pt || 0) + (tot.tds || 0) + (tot.penalty || 0)), 'PF, ESI, PT, TDS, late marks', 'shield', 'o')}
    ${tile('Loan recovery', inr(tot.loan || 0), 'EMIs this month', 'bank', 'p')}
    ${tile('Net payable', inr(tot.net || 0), monthLabel(k), 'check', 'g')}
  </div>
  <div class="card"><div class="card-head"><h2>${monthLabel(k)}</h2>${status}<div class="right">${sel('pay-k', months.map(m => [m, monthLabel(m)]), k, 'data-chg="setq" data-key="pk" aria-label="Month"')}${sel('pay-g', [['', 'All pay groups'], 'Teaching', 'Non-teaching', 'Support Staff', 'Visiting'], grp, 'data-chg="setq" data-key="pg" aria-label="Pay group"')}</div></div>
    ${partial ? `<div class="card-body" style="padding-top:0"><p class="muted">This month is still running. Figures cover days up to today and will change.</p></div>` : ''}
    <div class="table-wrap"><table class="t"><thead><tr><th class="stick">Employee</th><th class="r">Present</th><th class="r">Half</th><th class="r">Leave</th><th class="r">Absent</th><th class="r">Late</th><th class="r">Paid days</th><th class="r">Fixed pay</th><th class="r">Earned</th><th class="r">Overtime</th>
      ${st.pf ? '<th class="r">PF</th>' : ''}${st.esi ? '<th class="r">ESI</th>' : ''}${st.pt ? '<th class="r">PT</th>' : ''}${st.tds ? '<th class="r">TDS</th>' : ''}<th class="r">Late fine</th><th class="r">Loan EMI</th><th class="r">Net pay</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="click" data-act="slip" data-id="${r.e.id}" data-k="${k}"><td class="stick">${person(r.e, r.e.payGroup)}</td><td class="r">${r.c.P}</td><td class="r">${r.c.HD}</td><td class="r">${r.c.L + r.c.LWP}</td><td class="r">${r.c.A}</td><td class="r">${r.c.late}</td>
        <td class="r">${r.e.salaryType === 'hourly' ? r.hours + ' h' : r.paidDays + '/' + r.all}</td><td class="r">${inr(r.e.salary)}${r.e.salaryType === 'hourly' ? '/h' : ''}</td><td class="r">${inr(r.earned)}</td><td class="r">${r.ot ? inr(r.ot) : '–'}</td>
        ${st.pf ? `<td class="r">${r.pf ? inr(r.pf) : '–'}</td>` : ''}${st.esi ? `<td class="r">${r.esi ? inr(r.esi) : '–'}</td>` : ''}${st.pt ? `<td class="r">${r.pt ? inr(r.pt) : '–'}</td>` : ''}${st.tds ? `<td class="r">${r.tds ? inr(r.tds) : '–'}</td>` : ''}
        <td class="r">${r.penalty ? inr(r.penalty) : '–'}</td><td class="r">${r.loan ? inr(r.loan) : '–'}</td><td class="r"><b>${inr(r.net)}</b></td></tr>`).join('')}
    </tbody><tfoot><tr><td class="stick">Total</td><td colspan="7"></td><td class="r">${inr(rows.reduce((a, r) => a + r.earned, 0))}</td><td class="r">${inr(rows.reduce((a, r) => a + r.ot, 0))}</td>${st.pf ? `<td class="r">${inr(tot.pf)}</td>` : ''}${st.esi ? `<td class="r">${inr(tot.esi)}</td>` : ''}${st.pt ? `<td class="r">${inr(tot.pt)}</td>` : ''}${st.tds ? `<td class="r">${inr(tot.tds)}</td>` : ''}<td class="r">${inr(tot.penalty)}</td><td class="r">${inr(tot.loan)}</td><td class="r">${inr(tot.net)}</td></tr></tfoot></table></div></div>
  <div class="card"><div class="card-head"><h2>Payroll history</h2></div>${S.runs.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Month</th><th class="r">Employees</th><th class="r">Net amount</th><th>Finalized</th><th>Paid</th></tr></thead><tbody>${S.runs.map(r => `<tr class="click" data-act="setv" data-key="pk" data-v="${r.month}"><td><b>${monthLabel(r.month)}</b></td><td class="r">${r.count}</td><td class="r">${inr(r.net)}</td><td>${nice(r.on)}</td><td>${r.paid ? pill(nice(r.paid), 'g') : pill('Not yet', 'o')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No month has been finalized yet. Finalize a completed month to lock its figures and recover loan EMIs.</div>'}</div>`;
};
ACT.payFinal = d => {
  const rows = active().map(e => payrollRow(e, d.k));
  rows.forEach(r => S.loans.filter(l => l.emp === r.e.id && l.amount - l.paid > 0).forEach(l => (l.paid = Math.min(l.amount, l.paid + l.emi))));
  S.runs.unshift({ month: d.k, count: rows.length, net: rows.reduce((a, r) => a + r.net, 0), on: TODAY_S, paid: '', slips: Object.fromEntries(rows.map(r => [r.e.id, { net: r.net }])) });
  commit(`${monthLabel(d.k)} finalized`, `Finalized payroll for ${monthLabel(d.k)}`);
};
ACT.payPaid = d => { runFor(d.k).paid = TODAY_S; commit('Marked as paid', `Marked ${monthLabel(d.k)} salaries as paid`); };
ACT.payCopy = d => { const rows = active().map(e => payrollRow(e, d.k)); const h = ['Code', 'Name', 'Department', 'Paid days', 'Earned', 'Overtime', 'PF', 'ESI', 'PT', 'TDS', 'Late fine', 'Loan EMI', 'Net pay']; copyText([h, ...rows.map(r => [r.e.code, r.e.name, r.e.dept, r.e.salaryType === 'hourly' ? r.hours + 'h' : r.paidDays, r.earned, r.ot, r.pf, r.esi, r.pt, r.tds, r.penalty, r.loan, r.net])].map(x => x.join('\t')).join('\n'), 'Copied. Paste into Excel or Google Sheets.'); };
/* Salary transfer list for the bank's bulk-payment upload: name, account, IFSC, amount, narration. */
ACT.payBank = d => {
  const rows = active().map(e => payrollRow(e, d.k)).filter(r => r.net > 0), ok = rows.filter(r => r.e.bank && r.e.bank.acct && r.e.bank.ifsc), miss = rows.filter(r => !ok.includes(r));
  openSheet(`Bank transfer · ${monthLabel(d.k)}`, `
    <div class="tiles" style="grid-template-columns:repeat(2,1fr)">${tile('Ready to pay', inr(ok.reduce((a, r) => a + r.net, 0)), `${ok.length} accounts`, 'bank', 'g')}${tile('Missing bank details', String(miss.length), miss.length ? 'Paid another way' : 'Everyone is set', 'warn', miss.length ? 'o' : 'g')}</div>
    ${miss.length ? `<div><div class="group-title" style="margin-bottom:8px">Add bank details for</div><div class="inset">${miss.map(r => `<div class="row click" data-act="empForm" data-id="${r.e.id}"><div class="l"><b>${esc(r.e.name)}</b><span>${esc(r.e.dept)}</span></div><div class="v">${inr(r.net)}</div></div>`).join('')}</div></div>` : ''}
    <div><div class="group-title" style="margin-bottom:8px">Transfers</div><div class="inset">${ok.map(r => `<div class="row"><div class="l"><b>${esc(r.e.name)}</b><span>${esc(r.e.bank.bank || r.e.bank.ifsc)} ····${esc(r.e.bank.acct.slice(-4))} · ${esc(r.e.bank.ifsc)}</span></div><div class="v">${inr(r.net)}</div></div>`).join('') || '<div class="row"><div class="l"><span>No one has bank details yet. Add them from each employee’s profile.</span></div></div>'}</div></div>
    <p class="muted">“Copy for bank upload” copies one line per transfer: beneficiary name, account number, IFSC, amount and narration. Paste it into your bank’s bulk-payment template.</p>`,
    `<button class="btn" data-act="close">Close</button><button class="btn primary" data-act="payBankCopy" data-k="${d.k}" ${ok.length ? '' : 'disabled'}>${ic('copy')}Copy for bank upload</button>`);
};
ACT.payBankCopy = d => {
  const rows = active().map(e => payrollRow(e, d.k)).filter(r => r.net > 0 && r.e.bank && r.e.bank.acct && r.e.bank.ifsc);
  copyText([['Beneficiary name', 'Account number', 'IFSC', 'Amount', 'Narration'], ...rows.map(r => [r.e.name, r.e.bank.acct, r.e.bank.ifsc, Math.round(r.net), `Salary ${monthLabel(d.k)}`])].map(x => x.join('\t')).join('\n'), `Copied ${rows.length} transfers.`);
};
ACT.statutory = () => {
  const s = S.statutory, row = (k, t, d) => `<div class="row"><div class="l"><b>${t}</b><span>${d}</span></div>${sw(`data-chg="statSet" data-k="${k}"`, s[k])}</div>`;
  openSheet('Statutory compliance', `<div class="inset">${row('pf', 'Provident Fund', '12% of basic pay, basic capped at ₹15,000')}${row('esi', 'Employees’ State Insurance', '0.75% for staff with gross up to ₹21,000')}${row('pt', 'Professional Tax', '₹200 a month above ₹10,000 (Maharashtra slab)')}${row('lwf', 'Labour Welfare Fund', 'Deducted in June and December')}${row('gratuity', 'Gratuity', 'Accrued for staff with 5+ years of service')}${row('tds', 'Income tax (TDS)', 'New regime, spread across the year')}</div>
    <p class="muted">These rates follow current government rules. Changing them affects the cost-to-college figures in payroll.</p>`);
};
ACT.statSet = (d, el) => { S.statutory[d.k] = el.checked; save(); render(true); };
ACT.slip = d => {
  const e = emp(d.id), r = payrollRow(e, d.k), c = S.college;
  const earn = e.salaryType === 'hourly' ? [['Lecture hours (' + r.hours + ' h × ' + inr(e.salary) + ')', r.earned]] : [['Basic', r.basic], ['Dearness allowance', r.da], ['House rent allowance', r.hra], ['Special allowance', r.special], ['Overtime', r.ot]];
  const ded = [['Provident Fund', r.pf], ['ESI', r.esi], ['Professional Tax', r.pt], ['Income tax (TDS)', r.tds], ['Late-mark fine', r.penalty], ['Loan / advance EMI', r.loan]].filter(x => x[1]);
  const loans = S.loans.filter(l => l.emp === e.id);
  openSheet('Payslip', `<div class="paper"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h3>${esc(c.name)}</h3><div class="muted">${esc(c.address)}</div></div><div style="text-align:right"><b>Payslip</b><div class="muted">${monthLabel(d.k)}</div></div></div>
    <div class="kv">${[['Name', e.name], ['Code', e.code], ['Designation', e.desig], ['Department', e.dept], ['Paid days', e.salaryType === 'hourly' ? r.hours + ' h' : `${r.paidDays} of ${r.all}`], ['Pay group', e.payGroup], ['Present', r.c.P], ['Leave', r.c.L + r.c.LWP], ...(e.bank && e.bank.acct ? [['Paid to', `${e.bank.bank || e.bank.ifsc} ····${e.bank.acct.slice(-4)}`]] : [])].map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px"><table><tr><th>Earnings</th><th class="r">₹</th></tr>${earn.map(([k, v]) => `<tr><td>${k}</td><td class="r">${Math.round(v).toLocaleString('en-IN')}</td></tr>`).join('')}<tr><th>Gross</th><th class="r">${Math.round(r.grossEarn).toLocaleString('en-IN')}</th></tr></table>
    <table><tr><th>Deductions</th><th class="r">₹</th></tr>${ded.map(([k, v]) => `<tr><td>${k}</td><td class="r">${Math.round(v).toLocaleString('en-IN')}</td></tr>`).join('') || '<tr><td class="muted">None</td><td></td></tr>'}<tr><th>Total</th><th class="r">${Math.round(r.deduct).toLocaleString('en-IN')}</th></tr></table></div>
    <div class="net"><span>Net pay</span><b>${inr(r.net)}</b></div>
    ${S.payslip.showLoan && loans.length ? `<p style="margin-top:14px"><b>Loans and advances</b></p><table><tr><th>Loan</th><th class="r">Amount</th><th class="r">Repaid</th><th class="r">Balance</th></tr>${loans.map(l => `<tr><td>${esc(l.name)}</td><td class="r">${l.amount.toLocaleString('en-IN')}</td><td class="r">${l.paid.toLocaleString('en-IN')}</td><td class="r">${(l.amount - l.paid).toLocaleString('en-IN')}</td></tr>`).join('')}</table>` : ''}
    <p class="muted" style="margin-top:12px">Net pay = gross earnings − total deductions. This is a computer-generated payslip.</p></div>`, '', true);
};

/* ---------- loans ---------- */
VIEWS.loans = () => {
  const list = S.loans, open = list.filter(l => l.amount > l.paid);
  return `${head('Loans & Advances', 'Loans are recovered in monthly instalments. Advances are recovered from the next salary.', `<button class="btn primary" data-act="loanForm">${ic('plus')}Add loan or advance</button>`)}
  <div class="tiles">${tile('Active', open.length, 'Loans and advances', 'bank', 'b')}${tile('Given out', inr(list.reduce((a, l) => a + l.amount, 0)), 'Total amount', 'rupee', 'p')}${tile('Recovered', inr(list.reduce((a, l) => a + l.paid, 0)), 'Through payroll', 'check', 'g')}${tile('Outstanding', inr(list.reduce((a, l) => a + l.amount - l.paid, 0)), 'Still to recover', 'clock', 'o')}</div>
  <div class="card">${list.length ? `<div class="table-wrap" style="border-radius:var(--r-lg)"><table class="t"><thead><tr><th>Employee</th><th>Name</th><th>Type</th><th>Given on</th><th class="r">Amount</th><th class="r">Monthly EMI</th><th>Repaid</th><th class="r">Balance</th><th></th></tr></thead><tbody>
    ${list.map(l => { const e = emp(l.emp); if (!e) return ''; const pct = (l.paid / l.amount) * 100; return `<tr><td>${person(e, e.dept)}</td><td>${esc(l.name)}</td><td>${pill(l.type, l.type === 'Loan' ? 'b' : 'p')}</td><td class="num">${nice(l.date)}</td><td class="r">${inr(l.amount)}</td><td class="r">${inr(l.emi)}</td><td><span style="display:flex;align-items:center;gap:8px;min-width:130px"><span class="bar-track"><i style="width:${pct}%;background:${pct >= 100 ? '#34c759' : 'var(--accent)'}"></i></span><small class="num muted">${Math.round(pct)}%</small></span></td><td class="r"><b>${inr(l.amount - l.paid)}</b></td><td>${l.amount > l.paid ? `<button class="btn sm" data-act="loanPay" data-id="${l.id}">Record repayment</button>` : pill('Closed', 'g')}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">No loans or advances yet.</div>'}</div>`;
};
ACT.loanForm = () => openSheet('Add loan or advance', `<div class="form-grid">${field('Employee', sel('ln-emp', empOptions(), ''), true)}${field('Name', inp('ln-name', '', 'text', 'placeholder="e.g. Medical loan"'), true)}${field('Type', sel('ln-type', ['Loan', 'Advance'], 'Loan'))}${field('Amount (₹)', inp('ln-amt', '', 'number', 'min="0" step="500"'))}${field('Monthly instalment (₹)', inp('ln-emi', '', 'number', 'min="0" step="500"'))}${field('Given on', inp('ln-date', TODAY_S, 'date'))}</div><p class="muted">The instalment is deducted automatically each time payroll is finalized. For an advance, set the instalment equal to the amount.</p>`, `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="loanSave">Add</button>`);
ACT.loanSave = () => { const amt = +val('ln-amt'), emi = +val('ln-emi') || amt; if (!amt) { toast('Enter the amount'); return; } const e = emp(val('ln-emp')); S.loans.unshift({ id: 'l' + uid(), emp: e.id, name: val('ln-name') || (val('ln-type') === 'Loan' ? 'Loan' : 'Salary advance'), type: val('ln-type'), amount: amt, emi: Math.min(emi, amt), paid: 0, date: val('ln-date') || TODAY_S }); closeSheet(); commit('Added', `Gave ${val('ln-type').toLowerCase()} of ${inr(amt)} to ${e.name}`); };
ACT.loanPay = d => { const l = S.loans.find(x => x.id === d.id); openSheet('Record repayment', `<p>${esc(emp(l.emp).name)} · ${esc(l.name)} · balance ${inr(l.amount - l.paid)}</p>${field('Amount received (₹)', inp('lp-amt', Math.min(l.emi, l.amount - l.paid), 'number', 'min="0"'))}`, `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="loanPaySave" data-id="${l.id}">Record</button>`); };
ACT.loanPaySave = d => { const l = S.loans.find(x => x.id === d.id), a = +val('lp-amt'); if (!a) { toast('Enter an amount'); return; } l.paid = Math.min(l.amount, l.paid + a); closeSheet(); commit('Repayment recorded', `Recorded ${inr(a)} repayment from ${emp(l.emp).name}`); };

/* ---------- ID cards & devices ---------- */
function idCard(e) {
  const c = S.college;
  return `<div style="width:220px;border-radius:16px;overflow:hidden;background:var(--surface);box-shadow:var(--shadow);border:1px solid var(--line);flex:none">
    <div style="background:linear-gradient(160deg,#3f9a5f,#1a5c33);color:#fff;padding:10px 12px;display:flex;align-items:center;gap:8px"><span style="width:26px;height:26px;border-radius:7px;background:rgba(255,255,255,.2);display:grid;place-items:center">${ic('cap')}</span><span style="min-width:0"><b style="display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</b><small style="opacity:.85;font-size:10.5px">Staff identity card</small></span></div>
    <div style="padding:14px 12px 12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center">${avatar(e, 'lg')}<b style="font-size:14px">${esc(e.name)}</b><small class="muted">${esc(e.desig)}<br>${esc(e.dept)}</small>
      <div style="display:flex;justify-content:space-between;width:100%;font-size:11px;margin-top:6px"><span class="muted">Code</span><b class="num">${e.code}</b></div><div style="display:flex;justify-content:space-between;width:100%;font-size:11px"><span class="muted">Valid till</span><b>${MON[5]} ${TODAY.getFullYear() + 1}</b></div>
      <div style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:10.5px;color:var(--fg-3)">${ic('wifi')}<span class="num">${e.card ? 'RFID ' + esc(e.card) : 'No RFID chip linked'}</span></div></div></div>`;
}
VIEWS.idcards = () => {
  const tab = ui.tab.id || 'enrol', list = active();
  const tabs = seg('id', [['enrol', 'Face & card enrolment'], ['devices', 'Devices'], ['cards', 'ID card designs']], tab);
  let body = '';
  if (tab === 'enrol') {
    const q = (ui.q.idq || '').toLowerCase(), f = ui.tab.idf || 'all';
    const shown = list.filter(e => (!q || (e.name + e.dept).toLowerCase().includes(q)) && (f === 'all' || (f === 'pending' && (!e.face || !e.card))));
    body = `<div class="tiles">${tile('Face enrolled', list.filter(e => e.face).length + ' / ' + list.length, 'Can punch by face', 'face', 'g')}${tile('RFID cards issued', list.filter(e => e.card).length + ' / ' + list.length, 'Tap to punch', 'card', 'b')}${tile('Not enrolled at all', list.filter(e => !e.face && !e.card).length, 'Cannot punch on terminals', 'warn', 'r')}</div>
    <div class="card"><div class="card-head"><h2>Enrolment</h2><div class="right"><input class="inp" id="id-q" data-live="idq" value="${esc(ui.q.idq || '')}" placeholder="Search" aria-label="Search staff">${seg('idf', [['all', 'Everyone'], ['pending', 'Incomplete']], f)}</div></div>
      <div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>Campus</th><th>Face</th><th>RFID card</th><th></th></tr></thead><tbody>
      ${shown.map(e => `<tr><td>${person(e, e.dept)}</td><td>${esc(campusOf(e).name)}</td><td>${e.face ? pill('Enrolled', 'g') : `<button class="btn sm tint" data-act="enrolFace" data-id="${e.id}">${ic('face')}Enrol face</button>`}</td><td class="num">${e.card ? pill(e.card, 'b') : `<button class="btn sm tint" data-act="enrolCard" data-id="${e.id}">${ic('card')}Link card</button>`}</td><td><button class="btn sm" data-act="idPreview" data-id="${e.id}">ID card</button></td></tr>`).join('')}</tbody></table></div></div>`;
  } else if (tab === 'devices') {
    body = `<div class="grid cols-eq">${S.devices.map(dv => `<div class="card"><div class="card-head"><span class="pill bg-${dv.online ? 'g' : 'r'}">${dv.online ? 'Online' : 'Offline'}</span><h2>${esc(dv.name)}</h2></div><div class="card-body">
      <div class="inset"><div class="row"><div class="l"><b>Type</b></div><div class="v">${esc(dv.kind)}</div></div><div class="row"><div class="l"><b>Campus</b></div><div class="v">${esc((S.campuses.find(c => c.id === dv.campus) || {}).name || '')}</div></div><div class="row"><div class="l"><b>Last sync</b></div><div class="v">${dv.sync < 60 ? dv.sync + ' min ago' : Math.round(dv.sync / 60) + ' h ago'}</div></div><div class="row"><div class="l"><b>Punches held on device</b><span>Stored offline, uploaded when the network returns</span></div><div class="v">${dv.pending}</div></div></div>
      <div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm ${dv.online ? '' : 'primary'}" data-act="devSync" data-id="${dv.id}">Sync now</button></div></div></div>`).join('')}
      <div class="card"><div class="card-head"><h2>What the terminals do</h2></div><div class="card-body"><div class="inset">${[['Face recognition with liveness check', 'Rejects photos and videos held up to the camera'], ['RFID / NFC card tap', 'Works with the staff ID card'], ['Voice greeting with name', 'Confirms the punch out loud'], ['Offline storage', 'Keeps punches during network cuts and uploads them later']].map(([a, b]) => `<div class="row"><div class="l"><b>${a}</b><span>${b}</span></div></div>`).join('')}</div></div></div></div>`;
  } else {
    body = `<div class="card"><div class="card-head"><h2>Staff ID cards</h2><span class="sub">The RFID chip in each card is what staff tap at the terminals</span></div><div class="card-body"><div style="display:flex;flex-wrap:wrap;gap:16px">${list.slice(0, 8).map(idCard).join('')}</div></div></div>`;
  }
  return `${head('ID Cards & Devices', 'Enrol faces, link RFID cards and watch the attendance terminals.', tabs)}${body}`;
};
ACT.enrolFace = d => { const e = emp(d.id); e.face = true; commit(`${e.name.split(' ')[0]}’s face enrolled`, `Enrolled face for ${e.name}`); };
ACT.enrolCard = d => { const e = emp(d.id); openSheet('Link RFID card', `<p>Tap the new card on any reader, or type the number printed on it.</p>${field('Card number', inp('rf-uid', '04:' + [0, 0, 0].map(() => pad(Math.floor(Math.random() * 99))).join(':'), 'text'))}`, `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="cardSave" data-id="${e.id}">Link card</button>`); };
ACT.cardSave = d => { const e = emp(d.id), u = val('rf-uid').toUpperCase(); if (!u) { toast('Enter the card number'); return; } if (S.employees.some(x => x.card === u && x.id !== e.id)) { toast('That card is already linked to someone else'); return; } e.card = u; closeSheet(); commit('Card linked', `Linked RFID card ${u} to ${e.name}`); };
ACT.idPreview = d => openSheet('ID card', `<div style="display:flex;justify-content:center;padding:10px">${idCard(emp(d.id))}</div>`);
ACT.devSync = d => { const dv = S.devices.find(x => x.id === d.id); const n = dv.pending; dv.online = true; dv.sync = 0; dv.pending = 0; commit(n ? `${n} punches uploaded` : 'Up to date', `Synced ${dv.name}${n ? `, ${n} offline punches uploaded` : ''}`); };

/* ---------- announcements ---------- */
VIEWS.notices = () => {
  const tab = ui.tab.nt || 'all', list = S.announcements.filter(a => tab === 'all' || a.status === tab);
  const tone = { General: 'b', Exam: 'p', Event: 'g', Emergency: 'r' };
  return `${head('Announcements', 'Notices go to the staff app the moment you publish them.', seg('nt', [['all', 'All'], ['Published', 'Published'], ['Draft', 'Drafts']], tab) + `<button class="btn primary" data-act="noteForm">${ic('plus')}New announcement</button>`)}
  <div class="grid cols-eq">${list.map(a => `<div class="card"><div class="card-head">${pill(a.cat, tone[a.cat] || 'n')}${pill(a.status, a.status === 'Published' ? 'g' : 'n')}<span class="sub" style="margin-left:auto">${nice(a.on)}</span></div><div class="card-body"><h2 style="font-size:16px;margin-bottom:6px">${esc(a.title)}</h2><p class="muted">${esc(a.body)}</p><p style="margin-top:10px;font-size:12.5px"><b>To:</b> ${esc(a.audience)}</p>
    <div style="display:flex;gap:8px;margin-top:12px">${a.status === 'Draft' ? `<button class="btn sm primary" data-act="notePub" data-id="${a.id}">Publish</button>` : ''}<button class="btn sm danger" data-act="noteDel" data-id="${a.id}">Delete</button></div></div></div>`).join('') || '<div class="card"><div class="empty">Nothing here yet.</div></div>'}</div>`;
};
ACT.noteForm = () => openSheet('New announcement', `${aiBox('notice', 'What is it about? e.g. Campus closed Monday for elections, classes move online')}<div class="form-grid">${field('Title', inp('nt-title', '', 'text', 'placeholder="e.g. Staff meeting on Friday"'), true)}${field('Category', sel('nt-cat', ['General', 'Exam', 'Event', 'Emergency'], 'General'))}${field('Send to', sel('nt-aud', ['All staff', 'Teaching', 'Non-teaching', 'Support', 'Hostel', ...depts()], 'All staff'))}${field('Message', '<textarea class="inp" id="nt-body" rows="6"></textarea>', true)}</div>`, `<button class="btn" data-act="noteSave" data-v="Draft">Save draft</button><button class="btn primary" data-act="noteSave" data-v="Published">Publish</button>`);
ACT.noteSave = d => { const title = val('nt-title'); if (!title) { toast('Add a title'); return; } S.announcements.unshift({ id: 'a' + uid(), title, body: val('nt-body'), cat: val('nt-cat'), audience: val('nt-aud'), status: d.v, on: TODAY_S }); closeSheet(); commit(d.v === 'Published' ? 'Published' : 'Draft saved', `${d.v === 'Published' ? 'Published' : 'Drafted'} announcement “${title}”`); };
ACT.notePub = d => { const a = S.announcements.find(x => x.id === d.id); a.status = 'Published'; a.on = TODAY_S; commit('Published', `Published announcement “${a.title}”`); };
ACT.noteDel = d => { const a = S.announcements.find(x => x.id === d.id); openSheet('Delete announcement?', `<p>“${esc(a.title)}” will be removed from the staff app.</p>`, `<button class="btn" data-act="close">Keep it</button><button class="btn danger" data-act="noteDelYes" data-id="${a.id}">Delete</button>`); };
ACT.noteDelYes = d => { const a = S.announcements.find(x => x.id === d.id); S.announcements = S.announcements.filter(x => x.id !== d.id); closeSheet(); commit('Deleted', `Deleted announcement “${a.title}”`); };

/* ---------- letters ---------- */
const LETTERS = {
  appointment: ['Appointment letter', (e, c) => `Date: ${nice(TODAY_S)}\n\nTo,\n${e.name}\n\nSubject: Appointment as ${e.desig}\n\nDear ${e.name.split(' ').slice(-1)[0] === e.name ? e.name : e.name},\n\nWe are pleased to appoint you as ${e.desig} in the Department of ${e.dept} at ${c.name}, with effect from ${nice(e.doj)}.\n\nYour ${e.salaryType === 'hourly' ? 'remuneration will be ' + inr(e.salary) + ' per lecture hour' : 'monthly gross salary will be ' + inr(e.salary)}, subject to statutory deductions. You will be on probation for one year from the date of joining. Your working hours follow the ${shiftOf(e).name} shift${shiftOf(e).start ? ' (' + t12(shiftOf(e).start) + ' to ' + t12(shiftOf(e).end) + ')' : ''}.\n\nPlease sign and return a copy of this letter as your acceptance.\n\nFor ${c.name}\n\n\nPrincipal`],
  experience: ['Experience certificate', (e, c) => `Date: ${nice(TODAY_S)}\n\nTO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that ${e.name} (Staff code ${e.code}) has been working with ${c.name} as ${e.desig} in the Department of ${e.dept} since ${nice(e.doj)}.\n\nDuring this period we found ${e.name} sincere, punctual and dedicated to the responsibilities entrusted.\n\nWe wish ${e.name} every success.\n\nFor ${c.name}\n\n\nRegistrar`],
  salary: ['Salary certificate', (e, c) => `Date: ${nice(TODAY_S)}\n\nTO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that ${e.name} (Staff code ${e.code}) is a permanent employee of ${c.name}, working as ${e.desig} in the Department of ${e.dept} since ${nice(e.doj)}.\n\nThe present gross monthly salary is ${inr(e.salary)}.\n\nThis certificate is issued on request for submission to the bank.\n\nFor ${c.name}\n\n\nAccounts Officer`],
  relieving: ['Relieving letter', (e, c) => `Date: ${nice(TODAY_S)}\n\nTo,\n${e.name}\n\nSubject: Relieving letter\n\nWith reference to your resignation, you are relieved from your duties as ${e.desig}, Department of ${e.dept}, at the close of working hours on ${nice(TODAY_S)}.\n\nAll dues have been settled and no amount is outstanding. We thank you for your service to ${c.name}.\n\nFor ${c.name}\n\n\nPrincipal`],
};
VIEWS.letters = () => {
  const k = ui.q.lt || 'appointment', id = ui.q.le && emp(ui.q.le) ? ui.q.le : active()[3].id, e = emp(id);
  const text = LETTERS[k][1](e, S.college);
  return `${head('Letters', 'HR letters filled in from employee records.', '')}
  <div class="grid cols-2 letters-grid"><div class="card" style="align-self:start"><div class="card-head"><h2>Template</h2></div><div class="card-body" style="display:flex;flex-direction:column;gap:12px">
    ${Object.entries(LETTERS).map(([key, [name]]) => `<button class="chip ${k === key ? 'on' : ''}" style="justify-content:flex-start;padding:9px 14px" data-act="setv" data-key="lt" data-v="${key}">${ic('doc')}${name}</button>`).join('')}
    ${field('Employee', sel('lt-emp', empOptions(), id, 'data-chg="setq" data-key="le"'))}${AI_READY ? `<div class="group-title" style="margin-top:4px">Or write a custom letter</div>${aiBox('letter', 'e.g. Appreciation for running the NAAC visit')}` : ''}</div></div>
  <div class="card"><div class="card-head"><h2>${LETTERS[k][0]}</h2><div class="right"><button class="btn sm primary" data-act="letterCopy">${ic('copy')}Copy text</button></div></div><div class="card-body"><div class="paper letter" id="letter-text">${esc(text)}</div></div></div></div>`;
};
/* "Write with AI": shown only when the server has an OpenAI-compatible gateway set up (AI_BASE_URL, e.g. OmniRoute). */
const aiBox = (kind, ph) => AI_READY ? `<div class="ai-box"><span class="badge bg-p">${ic('spark')}</span><input class="inp" id="ai-ask" placeholder="${esc(ph)}" aria-label="Describe the draft"><button class="btn" data-act="aiDraft" data-v="${kind}" id="ai-go">Write with AI</button></div>` : '';
ACT.aiDraft = async d => {
  const ask = val('ai-ask'), btn = $('#ai-go'); if (ask.length < 4) { toast('Say what the draft should be about'); $('#ai-ask').focus(); return; }
  let prompt = ask;
  if (d.v === 'letter') { const e = emp(ui.q.le && emp(ui.q.le) ? ui.q.le : active()[3].id); prompt = `Letter for ${e.name}, ${e.desig}, ${e.dept} department, staff code ${e.code}, joined ${nice(e.doj)}. Request: ${ask}`; }
  btn.disabled = true; btn.textContent = 'Writing…';
  try {
    const r = await api('POST', '/api/ai', { kind: d.v, prompt });
    if (d.v === 'notice') { if (r.title) $('#nt-title').value = r.title; $('#nt-body').value = r.body; }
    else { const el = $('#letter-text'); el.textContent = r.body; el.contentEditable = 'true'; el.focus(); }
    toast('Draft ready. Read it through before you use it.');
  } catch (e) { toast(e.message || 'The AI service did not answer'); }
  if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Write with AI'; }
};
ACT.letterCopy = () => copyText($('#letter-text').textContent, 'Letter copied');

/* ---------- reports ---------- */
const REPORTS = {
  late: ['Late arrivals', 'Who came in after grace time this month', k => { const rows = active().map(e => { const r = payrollRow(e, k); return [e, r.c.late]; }).filter(x => x[1]).sort((a, b) => b[1] - a[1]); return [['Employee', 'Department', 'Shift', 'Late days', 'Fine'], rows.map(([e, n]) => [e.name, e.dept, shiftOf(e).name, n, inr(Math.max(0, n - S.rules.lateAllowed) * S.rules.latePenalty)])]; }],
  hours: ['Working hours', 'Total hours and overtime per person this month', k => [['Employee', 'Department', 'Days worked', 'Hours', 'Avg per day', 'Overtime'], active().map(e => { const r = payrollRow(e, k); const dd = r.c.P + r.c.HD; return [e.name, e.dept, dd, (r.c.mins / 60).toFixed(1), dd ? dur(r.c.mins / dd) : '–', dur(r.c.ot)]; })]],
  leave: ['Leave taken', 'Leave days by type this month', k => { const types = S.leaveTypes.filter(t => t.id !== 'CO'); const rows = active().map(e => { const { days } = monthDays(k); const c = {}; days.forEach(ds => { const l = (S.att[ds] || {})[e.id]?.leave; if (l) c[l] = (c[l] || 0) + 1; }); return [e, c]; }).filter(x => Object.keys(x[1]).length); return [['Employee', 'Department', ...types.map(t => t.id), 'Total'], rows.map(([e, c]) => [e.name, e.dept, ...types.map(t => c[t.id] || 0), Object.values(c).reduce((a, b) => a + b, 0)])]; }],
  dept: ['Department summary', 'Attendance rate by department this month', k => [['Department', 'Staff', 'Present days', 'Absent days', 'Leave days', 'Attendance'], depts().map(d => { const rs = active().filter(e => e.dept === d && e.salaryType !== 'hourly').map(e => payrollRow(e, k)); const p = rs.reduce((a, r) => a + r.c.P + r.c.HD * 0.5, 0), a = rs.reduce((x, r) => x + r.c.A, 0), l = rs.reduce((x, r) => x + r.c.L + r.c.LWP, 0); return [d, rs.length, p, a, l, p + a + l ? Math.round((p / (p + a + l)) * 100) + '%' : '–']; }).filter(r => r[1])]],
  missing: ['Missing punches', 'Days with a punch-in but no punch-out', k => { const out = []; monthDays(k).days.forEach(ds => active().forEach(e => { if (dayStatus(e, ds).code === 'MP') out.push([nice(ds), e.name, e.dept, t12(S.att[ds][e.id].in)]); })); return [['Date', 'Employee', 'Department', 'Punch in'], out]; }],
  payreg: ['Salary register', 'Earnings and deductions for the month', k => [['Code', 'Employee', 'Earned', 'PF', 'ESI', 'PT', 'TDS', 'Loan', 'Net'], active().map(e => { const r = payrollRow(e, k); return [e.code, e.name, inr(r.grossEarn), inr(r.pf), inr(r.esi), inr(r.pt), inr(r.tds), inr(r.loan), inr(r.net)]; })]],
};
VIEWS.reports = () => {
  const months = payMonths(), k = months.includes(ui.q.rk) ? ui.q.rk : months[0], id = REPORTS[ui.q.rep] ? ui.q.rep : 'late';
  const [name, desc, fn] = REPORTS[id]; const [h, rows] = fn(k);
  return `${head('Reports', 'Pick a report, then copy it into a spreadsheet.', sel('rep-k', months.map(m => [m, monthLabel(m)]), k, 'data-chg="setq" data-key="rk" aria-label="Month"'))}
  <div class="toolbar">${Object.entries(REPORTS).map(([key, [n]]) => `<button class="chip ${id === key ? 'on' : ''}" data-act="rep" data-v="${key}">${n}</button>`).join('')}</div>
  <div class="card"><div class="card-head"><h2>${name}</h2><span class="sub">${desc} · ${monthLabel(k)}</span><div class="right"><button class="btn sm primary" data-act="repCopy">${ic('copy')}Copy as table</button></div></div>
    ${rows.length ? `<div class="table-wrap"><table class="t" id="rep-table"><thead><tr>${h.map((x, i) => `<th class="${i > 1 ? 'r' : ''}">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((x, i) => `<td class="${i > 1 ? 'r' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nothing to report for this month.</div>'}</div>`;
};
ACT.rep = d => { ui.q.rep = d.v; render(true); };
ACT.repCopy = () => { const t = $('#rep-table'); if (!t) return; copyText($$('tr', t).map(tr => $$('th,td', tr).map(c => c.textContent).join('\t')).join('\n'), 'Copied. Paste into Excel or Google Sheets.'); };

/* ---------- staff app ---------- */
VIEWS.staffapp = () => {
  const self = SRV && SRV.me.emp && emp(SRV.me.emp) ? SRV.me.emp : null;
  if (!active().length) return `${head('Staff App', '', '')}<div class="card"><div class="empty">Add employees first, then preview their phone app here.</div></div>`;
  const id = SRV && SRV.me.role === 'staff' ? self : ui.q.app && emp(ui.q.app) ? ui.q.app : self || (active()[4] || active()[0]).id, e = emp(id), tab = ui.tab.app || 'home';
  const rec = (S.att[TODAY_S] || {})[e.id] || {}, sh = shiftOf(e);
  let screen = '';
  if (tab === 'home') {
    const inNow = rec.in && !rec.out;
    screen = `<h2>Hi, ${esc(e.name.replace(/^Dr\. /, '').split(' ')[0])}</h2><p class="muted" style="margin-top:-8px">${DOW[TODAY.getDay()]}, ${TODAY.getDate()} ${MON[TODAY.getMonth()]} · ${esc(sh.name)} shift</p>
      ${rec.leave ? `<div class="mini" style="text-align:center"><b>On ${esc(S.leaveTypes.find(t => t.id === rec.leave)?.name || 'leave')} today</b></div>` : e.perms.mobile ? `<button class="punch ${inNow ? 'out' : ''}" data-act="appPunch" data-id="${e.id}"><span>${inNow ? 'Punch out' : rec.out ? 'Punch in again' : 'Punch in'}<small>${e.perms.geo ? 'Inside ' + esc(campusOf(e).name) : 'From anywhere'}</small></span></button>` : `<div class="mini" style="text-align:center"><b>Punch at a campus terminal</b><p class="muted" style="font-size:12.5px">Mobile punching is switched off for you. Use face or your ID card.</p></div>`}
      <div class="mini" style="display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;gap:6px"><div><small class="muted">In</small><br><b class="num">${t12(rec.in)}</b></div><div><small class="muted">Out</small><br><b class="num">${t12(rec.out)}</b></div><div><small class="muted">Worked</small><br><b class="num">${dur(worked(rec, TODAY_S))}</b></div></div>
      <div class="mini"><b>Leave balance</b>${S.leaveTypes.filter(t => t.quota && eligible(e, t)).slice(0, 3).map(t => `<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">${esc(t.name)}</span><b class="num">${Math.max(0, t.quota - leaveUsed(e, t.id))}</b></div>`).join('')}</div>`;
  } else if (tab === 'cal') {
    const { days } = monthDays(monthKey(TODAY));
    screen = `<h2>Calendar</h2><div class="mini">${days.slice().reverse().map(ds => { const s = dayStatus(e, ds), r = (S.att[ds] || {})[e.id] || {}; return `<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--line-2)"><span class="mc bg-${s.tone}">${parseYmd(ds).getDate()}</span><span style="flex:1"><b style="font-size:13px">${esc(s.label)}</b><br><small class="muted num">${r.in ? t12(r.in) + ' – ' + t12(r.out) : DOW[parseYmd(ds).getDay()]}</small></span></div>`; }).join('')}</div>`;
  } else if (tab === 'leave') {
    const mine = S.requests.filter(r => r.emp === e.id);
    screen = `<h2>Apply leave</h2><div class="mini" style="display:flex;flex-direction:column;gap:10px">${field('Leave type', sel('ap-type', S.leaveTypes.filter(t => eligible(e, t) && t.id !== 'CO').map(t => [t.id, t.name]), 'CL'))}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${field('From', inp('ap-from', ymd(addDays(TODAY, 1)), 'date'))}${field('To', inp('ap-to', ymd(addDays(TODAY, 1)), 'date'))}</div>${field('Reason', inp('ap-reason', '', 'text', 'placeholder="Short reason"'))}<button class="btn primary" data-act="appLeave" data-id="${e.id}">Send request</button></div>
      ${mine.length ? `<div class="mini"><b>My requests</b>${mine.map(r => `<div style="display:flex;justify-content:space-between;gap:8px;margin-top:8px;font-size:12.5px"><span>${r.kind === 'leave' ? esc(r.type) + ' · ' + niceShort(r.from) : r.kind === 'advance' ? 'Advance' : 'Correction'}</span>${pill(r.status, r.status === 'approved' ? 'g' : r.status === 'rejected' ? 'r' : 'o')}</div>`).join('')}</div>` : ''}`;
  } else if (tab === 'news') {
    const list = S.announcements.filter(a => a.status === 'Published' && (a.audience === 'All staff' || a.audience === e.cat || a.audience === e.dept || (a.audience === 'Hostel' && e.campus === 'hostel')));
    screen = `<h2>Notices</h2>${list.map(a => `<div class="mini"><small class="muted">${nice(a.on)} · ${esc(a.cat)}</small><b style="display:block;margin:3px 0">${esc(a.title)}</b><p class="muted" style="font-size:12.5px">${esc(a.body)}</p></div>`).join('') || '<div class="mini muted">No notices for you.</div>'}
      <b>Holidays</b>${S.holidays.filter(h => h.on && h.date >= TODAY_S).slice(0, 4).map(h => `<div class="mini" style="display:flex;justify-content:space-between"><span>${esc(h.name)}</span><span class="muted">${niceShort(h.date)}</span></div>`).join('')}`;
  } else {
    const k = payMonths()[1] || payMonths()[0], r = payrollRow(e, k), loans = S.loans.filter(l => l.emp === e.id && l.amount > l.paid);
    screen = `<h2>Payslips</h2><div class="mini"><small class="muted">${monthLabel(k)}</small><div style="font-size:28px;font-weight:700;letter-spacing:-.03em" class="num">${inr(r.net)}</div><small class="muted">Net pay · ${e.salaryType === 'hourly' ? r.hours + ' hours' : r.paidDays + ' paid days'}</small><div style="margin-top:10px"><button class="btn sm tint" data-act="slip" data-id="${e.id}" data-k="${k}">View payslip</button></div></div>
      ${loans.length ? `<div class="mini"><b>My loans</b>${loans.map(l => `<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="muted">${esc(l.name)}</span><b class="num">${inr(l.amount - l.paid)} left</b></div>`).join('')}</div>` : ''}
      <div class="mini"><button class="btn sm" data-act="appAdvance" data-id="${e.id}">Ask for salary advance</button></div>`;
  }
  const tabsHtml = [['home', 'Today', 'home'], ['cal', 'Calendar', 'cal'], ['leave', 'Leave', 'leaf'], ['news', 'Notices', 'mega'], ['pay', 'Pay', 'rupee']].map(([k, l, i]) => `<button class="${tab === k ? 'on' : ''}" data-act="tab" data-key="app" data-v="${k}">${ic(i)}${l}</button>`).join('');
  return `${head('Staff App', 'What every employee sees on their phone. Actions here behave as they would in the real app.', '')}
  <div class="phone-stage"><div class="phone"><div class="phone-screen"><div class="phone-notch"><i></i></div><div class="phone-body">${screen}</div><div class="phone-tabs">${tabsHtml}</div></div></div>
    ${SRV && SRV.me.role === 'staff' ? '' : `<div class="card" style="flex:1;min-width:260px;max-width:440px"><div class="card-head"><h2>Preview as</h2></div><div class="card-body" style="display:flex;flex-direction:column;gap:12px">${sel('app-emp', empOptions(), id, 'data-chg="setq" data-key="app" aria-label="Employee"')}
      <div class="inset"><div class="row"><div class="l"><b>Mobile punching</b><span>Lets this person punch from the app</span></div>${sw(`data-chg="perm2" data-id="${e.id}" data-p="mobile"`, e.perms.mobile)}</div><div class="row"><div class="l"><b>Only inside campus</b><span>${esc(campusOf(e).name)}, ${campusOf(e).radius} m radius</span></div>${sw(`data-chg="perm2" data-id="${e.id}" data-p="geo"`, e.perms.geo)}</div></div>
      <p class="muted">Leave requests and advances sent from here appear under Approvals. Punches appear on the dashboard straight away.</p></div></div>`}</div>`;
};
ACT.perm2 = (d, el) => { emp(d.id).perms[d.p] = el.checked; save(); render(true); };
ACT.appPunch = d => {
  if (SRV && SRV.me.emp === d.id) return SRV.punch();
  const day = (S.att[TODAY_S] = S.att[TODAY_S] || {}); const r = day[d.id]; const now = fromMin(Math.max(NOW_MIN, r && r.in ? toMin(r.in) + 1 : 0));
  if (!r || !r.in) day[d.id] = { in: now, out: '', brk: 0, src: 'mobile' }; else if (!r.out) { r.out = now; r.onBreak = false; } else { r.out = ''; }
  commit(day[d.id].out ? 'Punched out' : 'Punched in', `${emp(d.id).name} punched ${day[d.id].out ? 'out' : 'in'} from the staff app`);
};
ACT.appLeave = d => { const from = val('ap-from'), to = val('ap-to'); if (!from || !to || to < from) { toast('Pick a valid date range'); return; } S.requests.unshift({ id: 'r' + uid(), kind: 'leave', emp: d.id, type: val('ap-type'), from, to, reason: val('ap-reason') || 'Not specified', status: 'pending', on: TODAY_S }); commit('Request sent for approval', `${emp(d.id).name} applied for leave`); };
ACT.appAdvance = d => openSheet('Ask for salary advance', `${field('Amount (₹)', inp('adv-amt', 5000, 'number', 'min="500" step="500"'))}${field('Reason', inp('adv-r', ''))}`, `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="appAdvSave" data-id="${d.id}">Send</button>`);
ACT.appAdvSave = d => { const a = +val('adv-amt'); if (!a) { toast('Enter an amount'); return; } S.requests.unshift({ id: 'r' + uid(), kind: 'advance', emp: d.id, amount: a, reason: val('adv-r') || 'Not specified', status: 'pending', on: TODAY_S }); closeSheet(); commit('Request sent', `${emp(d.id).name} asked for a ${inr(a)} advance`); };

/* ---------- roles ---------- */
VIEWS.roles = () => {
  const L = [['v', 'View'], ['c', 'Create'], ['e', 'Edit'], ['a', 'Approve']];
  return `${head('Roles & Access', 'Decide what each role can see and change. Tap a letter to switch it.', '')}
  <div class="toolbar">${L.map(([k, l]) => `<span class="pill bg-b">${k.toUpperCase()} · ${l}</span>`).join('')}</div>
  <div class="card"><div class="table-wrap" style="border-radius:var(--r-lg)"><table class="t"><thead><tr><th class="stick">Module</th>${S.roles.map(r => `<th class="c">${esc(r.name)}<span class="th-sub">${r.users} ${r.users === 1 ? 'user' : 'users'}</span></th>`).join('')}</tr></thead><tbody>
    ${S.modules.map(m => `<tr><td class="stick"><b>${esc(m)}</b></td>${S.roles.map(r => `<td class="c"><span class="wk">${L.map(([k, l]) => `<button class="${(r.p[m] || '').includes(k) ? 'on' : ''}" data-act="perm3" data-r="${r.id}" data-m="${esc(m)}" data-k="${k}" title="${l}" aria-pressed="${(r.p[m] || '').includes(k)}">${k.toUpperCase()}</button>`).join('')}</span></td>`).join('')}</tr>`).join('')}
  </tbody></table></div></div>`;
};
ACT.perm3 = d => { const r = S.roles.find(x => x.id === d.r); let p = r.p[d.m] || ''; p = p.includes(d.k) ? p.replace(d.k, '') : p + d.k; if (d.k !== 'v' && p && !p.includes('v')) p += 'v'; if (d.k === 'v' && !p.includes('v')) p = ''; r.p[d.m] = p; save(); render(true); };

/* ---------- activity ---------- */
VIEWS.activity = () => {
  const when = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  return `${head('Activity Log', 'Every change made in Rollcall, newest first.', '')}<div class="card"><div class="card-body" style="padding-top:8px">${S.log.map(l => `<div class="list-row"><span class="avatar" style="background:hsl(${hue(l.who)} 40% 50%)">${esc(initials(l.who))}</span><div class="mid"><b>${esc(l.what)}</b><span>${esc(l.who)}</span></div><span class="muted num" style="white-space:nowrap">${when(l.t)}</span></div>`).join('')}</div></div>`;
};

/* ---------- settings ---------- */
VIEWS.setup = () => {
  const c = S.college, r = S.rules;
  return `${head('Settings', 'College details, attendance rules and payslip options.', '')}
  <div class="grid cols-eq">
    <div class="card"><div class="card-head"><h2>College</h2></div><div class="card-body" style="display:flex;flex-direction:column;gap:12px">
      ${field('College name', inp('st-name', c.name))}${field('Address', inp('st-addr', c.address))}<div class="form-grid">${field('Phone', inp('st-phone', c.phone, 'tel'))}${field('Email', inp('st-email', c.email, 'email'))}</div>${field('Academic year', inp('st-year', c.year))}
      <button class="btn primary" data-act="collegeSave" style="align-self:flex-start">Save</button></div></div>
    <div class="card"><div class="card-head"><h2>Attendance rules</h2></div><div class="card-body"><div class="inset">
      ${[['fullHours', 'Full day after', 'hours worked', 1, 12], ['halfHours', 'Half day after', 'hours worked', 1, 8], ['grace', 'Grace time', 'minutes after shift start', 0, 60], ['lateAllowed', 'Late marks allowed', 'per month before a fine', 0, 10], ['latePenalty', 'Fine per extra late mark', 'rupees', 0, 2000]].map(([k, t, s, mn, mx]) => `<div class="row"><div class="l"><b>${t}</b><span>${s}</span></div><input class="inp num" type="number" id="rule-${k}" style="width:84px" min="${mn}" max="${mx}" value="${r[k]}" data-chg="ruleSet" data-k="${k}"></div>`).join('')}
      <div class="row"><div class="l"><b>Auto punch-out</b><span>Close open punches at shift end</span></div>${sw('data-chg="ruleBool" data-k="autoPunchOut"', r.autoPunchOut)}</div>
      <div class="row"><div class="l"><b>Overtime for support staff</b><span>Paid at the hourly rate past shift end</span></div>${sw('data-chg="ruleBool" data-k="otForSupport"', r.otForSupport)}</div></div></div></div>
    <div class="card"><div class="card-head"><h2>Campuses</h2><span class="sub">Geofence radius for mobile punching</span></div><div class="card-body"><div class="inset">
      ${S.campuses.map(cp => `<div class="row campus-row"><span class="pill bg-b">${ic('pin')}</span><div class="l"><b>${esc(cp.name)}</b><span>${cp.geo ? 'Geofence on' : 'Geofence off'}</span></div><span class="ctl"><input class="inp num" type="number" style="width:78px" min="25" max="2000" value="${cp.radius}" data-chg="campusR" data-id="${cp.id}" aria-label="Radius in metres"><span class="muted">m</span>${sw(`data-chg="campusGeo" data-id="${cp.id}"`, cp.geo)}${SRV ? `<button class="btn sm" data-act="campusLoc" data-id="${cp.id}">${cp.lat != null ? 'Location set' : 'Set location'}</button>` : ''}</span></div>`).join('')}</div></div></div>
    <div class="card"><div class="card-head"><h2>Payslips</h2></div><div class="card-body"><div class="inset">
      <div class="row"><div class="l"><b>Release payslips automatically</b><span>Staff see them as soon as payroll is marked paid</span></div>${sw('data-chg="slipSet" data-k="autoRelease"', S.payslip.autoRelease)}</div>
      <div class="row"><div class="l"><b>Show loan details</b><span>Print active loans on the payslip</span></div>${sw('data-chg="slipSet" data-k="showLoan"', S.payslip.showLoan)}</div>
      <div class="row"><div class="l"><b>Show leave balance</b></div>${sw('data-chg="slipSet" data-k="showLeave"', S.payslip.showLeave)}</div></div>
      ${SRV ? '' : `<div style="margin-top:18px;display:flex;flex-direction:column;gap:8px"><b>Example data</b><p class="muted">The staff, punches and payroll shown are examples. Changes are kept in this browser only.</p><button class="btn danger" data-act="resetAsk" style="align-self:flex-start">Reset to example data</button></div>`}</div></div>
  </div>`;
};
ACT.collegeSave = () => { Object.assign(S.college, { name: val('st-name') || 'Your College', address: val('st-addr'), phone: val('st-phone'), email: val('st-email'), year: val('st-year') }); commit('Saved', 'Updated college details'); };
ACT.ruleSet = (d, el) => { S.rules[d.k] = Math.max(0, +el.value || 0); save(); toast('Rule saved'); };
ACT.ruleBool = (d, el) => { S.rules[d.k] = el.checked; save(); };
ACT.campusR = (d, el) => { S.campuses.find(c => c.id === d.id).radius = +el.value || 100; save(); };
ACT.campusGeo = (d, el) => { S.campuses.find(c => c.id === d.id).geo = el.checked; save(); render(true); };
ACT.slipSet = (d, el) => { S.payslip[d.k] = el.checked; save(); };
ACT.resetAsk = () => openSheet('Reset everything?', '<p>All your changes will be replaced with the example data.</p>', '<button class="btn" data-act="close">Cancel</button><button class="btn danger" data-act="resetYes">Reset</button>');
ACT.resetYes = () => { try { localStorage.removeItem(STORE_KEY); } catch (e) {} S = seedState(); S.seedDay = TODAY_S; closeSheet(); render(); toast('Example data restored'); };

ACT.setv = d => { ui.q[d.key] = d.v; render(true); };

/* ---------- boot ---------- */

