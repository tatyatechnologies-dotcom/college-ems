/* Views: dashboard, employees, attendance, shifts, leave, approvals. */
const CATS = [['all', 'All'], ['Teaching', 'Teaching'], ['Non-teaching', 'Non-teaching'], ['Support', 'Support']];
const byCat = (list, c) => (c && c !== 'all' ? list.filter(e => e.cat === c) : list);
const srcLabel = { face: 'Face', card: 'RFID card', mobile: 'Mobile app', manual: 'Manual' };

function attRows(list, ds) {
  if (!list.length) return `<div class="empty">Nobody matches this filter.</div>`;
  return `<div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>Department</th><th>First punch</th><th>Last punch</th><th class="r">Working</th><th class="r">Break</th><th>Via</th><th>Status</th></tr></thead><tbody>${list.map(e => {
    const rec = (S.att[ds] || {})[e.id] || {}, st = dayStatus(e, ds), late = isLate(e, rec);
    return `<tr class="click" data-act="log" data-id="${e.id}" data-date="${ds}"><td>${person(e)}</td><td>${esc(e.dept)}</td>
      <td class="num">${t12(rec.in)} ${late ? `<span class="pill bg-o" title="After grace time">Late</span>` : ''}</td><td class="num">${t12(rec.out)}</td>
      <td class="r">${dur(worked(rec, ds))}</td><td class="r">${rec.in && rec.brk ? rec.brk + 'm' : '–'}</td><td class="muted">${rec.in ? srcLabel[rec.src] || '–' : '–'}</td><td>${pill(st.label, st.tone)}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

function weekChart() {
  const days = []; for (let d = addDays(TODAY, -1); days.length < 7; d = addDays(d, -1)) { const ds = ymd(d); if (!S.att[ds]) break; if (d.getDay() === 0 || isHoliday(ds)) continue; days.unshift(ds); }
  const data = days.map(ds => { const due = active().filter(e => e.salaryType !== 'hourly' && !e.weekOff.includes(parseYmd(ds).getDay())); const p = due.filter(e => ['P', 'HD', 'MP'].includes(dayStatus(e, ds).code)).length; return { ds, pct: due.length ? Math.round((p / due.length) * 100) : 0 }; });
  if (!data.length) return '<div class="empty">No history yet.</div>';
  const W = 340, H = 170, bw = 26, gap = (W - 30 - data.length * bw) / (data.length - 1 || 1), base = 138, top = 18, lo = 60;
  const yy = v => base - ((Math.max(lo, v) - lo) / (100 - lo)) * (base - top);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Attendance percentage for the last ${data.length} working days">
    ${[60, 80, 100].map(v => `<line class="grid" x1="26" x2="${W}" y1="${yy(v)}" y2="${yy(v)}"/><text x="0" y="${yy(v) + 4}">${v}%</text>`).join('')}
    ${data.map((d, i) => { const x = 30 + i * (bw + gap), y = yy(d.pct); const dt = parseYmd(d.ds); return `<rect x="${x}" y="${y}" width="${bw}" height="${base - y}" rx="6" fill="var(--accent)" opacity="${i === data.length - 1 ? 1 : 0.55}"/><text class="val" x="${x + bw / 2}" y="${y - 5}" text-anchor="middle">${d.pct}</text><text x="${x + bw / 2}" y="${base + 15}" text-anchor="middle">${DOW[dt.getDay()]}</text><text x="${x + bw / 2}" y="${base + 28}" text-anchor="middle">${dt.getDate()}</text>`; }).join('')}</svg>`;
}

VIEWS.dashboard = () => {
  const st = todayStats(), cat = ui.tab.dcat || 'all', f = ui.tab.dfil || 'all';
  let list = byCat(active(), cat);
  const code = e => { const r = (S.att[TODAY_S] || {})[e.id] || {}; const s = dayStatus(e, TODAY_S).code; return s === 'L' ? 'leave' : r.in ? 'in' : s === 'NI' ? 'notin' : 'off'; };
  const cnt = k => list.filter(e => code(e) === k).length;
  const shown = (f === 'all' ? list : list.filter(e => code(e) === f)).sort((a, b) => ((S.att[TODAY_S] || {})[b.id]?.in ? 1 : 0) - ((S.att[TODAY_S] || {})[a.id]?.in ? 1 : 0));
  const hr = NOW_MIN / 60, greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const pend = pending().slice(0, 4);
  const deptRows = depts().map(d => { const due = active().filter(e => e.dept === d && dayStatus(e, TODAY_S).code !== 'WO' && e.salaryType !== 'hourly'); const p = due.filter(e => (S.att[TODAY_S] || {})[e.id]?.in).length; return { d, p, n: due.length }; }).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 7);
  return `<section class="hero"><div id="hero-slot" class="grad-host"></div><div class="hero-in"><div><h1>${greet}</h1><p>${esc(S.college.name)} · ${DOW[TODAY.getDay()]}, ${TODAY.getDate()} ${MON[TODAY.getMonth()]} ${TODAY.getFullYear()}</p><p class="hero-line">${st.checkedIn} of ${st.total} staff have punched in${pending().length ? ` · ${pending().length}&nbsp;request${pending().length > 1 ? 's' : ''}&nbsp;waiting` : ''}</p></div><div class="actions"><button class="btn" data-act="goto" data-v="staffapp">${ic('phone')}Staff app</button><button class="btn primary" data-act="empForm">${ic('plus')}Add employee</button></div></div></section>
  <div class="tiles">
    ${tile('Total staff', st.total, `${active().filter(e => e.cat === 'Teaching').length} teaching`, 'people', 'b', 'data-act="goto" data-v="employees"')}
    ${tile('Working now', st.inNow, `${st.checkedIn} checked in today`, 'check', 'g')}
    ${tile('On break', st.brk, 'Stepped out', 'clock', 'o')}
    ${tile('On leave', st.leave, 'Approved for today', 'leaf', 'p')}
    ${tile('Not in yet', st.notIn, `${st.late} came in late`, 'warn', 'r')}
    ${tile('Not enrolled', st.pendingBio, 'No face or card on file', 'face', 't', 'data-act="goto" data-v="idcards"')}
  </div>
  <div class="grid cols-2">
    <div class="card"><div class="card-head"><h2>Today’s attendance</h2><div class="right">${seg('dcat', CATS, cat)}</div></div>
      <div class="card-body toolbar" style="padding-bottom:10px">
        ${[['all', 'Everyone', list.length, ''], ['in', 'Checked in', cnt('in'), 'g'], ['notin', 'Not in yet', cnt('notin'), 'r'], ['leave', 'On leave', cnt('leave'), 'p']].map(([k, l, n, c]) => `<button class="chip ${f === k ? 'on' : ''}" data-act="tab" data-key="dfil" data-v="${k}">${c ? `<span class="dot ${c}"></span>` : ''}${l} <b>${n}</b></button>`).join('')}
      </div>${attRows(shown.slice(0, 12), TODAY_S)}
      ${shown.length > 12 ? `<div class="card-body" style="padding-top:12px"><button class="btn tint sm" data-act="goto" data-v="attendance">See all ${shown.length}</button></div>` : ''}</div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h2>Waiting for you</h2><div class="right"><a class="btn sm tint" href="#approvals">All ${pending().length}</a></div></div><div class="card-body">
        ${pend.length ? pend.map(reqRow).join('') : '<div class="empty">No requests are waiting.</div>'}</div></div>
      <div class="card"><div class="card-head"><h2>Attendance trend</h2><span class="sub">% of staff present, last working days</span></div><div class="card-body">${weekChart()}</div></div>
      <div class="card"><div class="card-head"><h2>By department</h2><span class="sub">In today / expected</span></div><div class="card-body">
        ${deptRows.map(x => `<div class="list-row" style="padding:7px 0"><span style="width:118px;flex:none;font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.d)}</span><span class="bar-track"><i style="width:${(x.p / x.n) * 100}%"></i></span><span class="num muted" style="width:38px;text-align:right">${x.p}/${x.n}</span></div>`).join('')}</div></div>
    </div>
  </div>`;
};
ACT.goto = d => { location.hash = d.v; };

function reqRow(r) {
  const e = emp(r.emp); if (!e) return '';
  const what = r.kind === 'leave' ? `${S.leaveTypes.find(t => t.id === r.type)?.name || r.type} · ${niceShort(r.from)}${r.to !== r.from ? ' – ' + niceShort(r.to) : ''} (${reqDays(r)}d)` : r.kind === 'regularise' ? `Fix attendance · ${niceShort(r.date)} · ${t12(r.in)} – ${t12(r.out)}` : `Salary advance · ${inr(r.amount)}`;
  const tone = r.status === 'approved' ? 'g' : r.status === 'rejected' ? 'r' : 'o';
  return `<div class="list-row">${avatar(e)}<div class="mid"><b>${esc(e.name)}</b><span>${esc(what)}</span><span>“${esc(r.reason)}”</span></div>
    ${r.status === 'pending' ? `<button class="btn sm danger" data-act="decide" data-id="${r.id}" data-v="rejected">Decline</button><button class="btn sm good" data-act="decide" data-id="${r.id}" data-v="approved">Approve</button>` : pill(r.status[0].toUpperCase() + r.status.slice(1), tone)}</div>`;
}
ACT.decide = d => {
  const r = S.requests.find(x => x.id === d.id); if (!r) return; r.status = d.v; const e = emp(r.emp);
  if (d.v === 'approved') {
    if (r.kind === 'leave') applyLeave(r);
    if (r.kind === 'regularise') (S.att[r.date] = S.att[r.date] || {})[r.emp] = { in: r.in, out: r.out, brk: 30, src: 'manual' };
    if (r.kind === 'advance') S.loans.unshift({ id: 'l' + uid(), emp: r.emp, name: 'Salary advance', type: 'Advance', amount: r.amount, emi: r.amount, paid: 0, date: TODAY_S });
  }
  commit(d.v === 'approved' ? 'Approved' : 'Declined', `${d.v === 'approved' ? 'Approved' : 'Declined'} ${r.kind === 'leave' ? 'leave' : r.kind === 'advance' ? 'salary advance' : 'attendance correction'} for ${e.name}`);
};

/* ---------- attendance log sheet ---------- */
ACT.log = d => {
  const e = emp(d.id), ds = d.date, rec = (S.att[ds] || {})[e.id] || {}, st = dayStatus(e, ds), sh = shiftOf(e);
  openSheet('Attendance log', `
    <div class="person">${avatar(e, 'lg')}<span><b style="font-size:17px">${esc(e.name)}</b><small>${esc(e.desig)} · ${esc(e.dept)}</small><small>${nice(ds)} · ${esc(sh.name)} shift ${sh.start ? `${t12(sh.start)} – ${t12(sh.end)}` : '(flexible)'}</small></span></div>
    <div>${pill(st.label || 'No record', st.tone)} ${isLate(e, rec) ? pill('Late arrival', 'o') : ''} ${rec.src ? pill('Via ' + srcLabel[rec.src], 'n') : ''}</div>
    <div class="form-grid">
      ${field('Punch in', inp('lg-in', rec.in || '', 'time'))}${field('Punch out', inp('lg-out', rec.out || '', 'time'))}
      ${field('Break (minutes)', inp('lg-brk', rec.brk ?? 30, 'number', 'min="0" max="240"'))}
      ${field('Or mark as leave', sel('lg-leave', [['', 'Not on leave'], ...S.leaveTypes.map(t => [t.id, t.name])], rec.leave || ''))}
    </div>
    <p class="muted">Changes made here are recorded in the activity log as a manual correction.</p>`,
    `<button class="btn danger" data-act="logClear" data-id="${e.id}" data-date="${ds}">Clear record</button><button class="btn primary" data-act="logSave" data-id="${e.id}" data-date="${ds}">Save</button>`);
};
ACT.logSave = d => {
  const lv = val('lg-leave'), tin = val('lg-in'), tout = val('lg-out'); const day = (S.att[d.date] = S.att[d.date] || {});
  if (lv) day[d.id] = { leave: lv };
  else if (tin) day[d.id] = { in: tin, out: tout, brk: Math.max(0, +val('lg-brk') || 0), src: 'manual' };
  else { toast('Enter a punch-in time or pick a leave type'); return; }
  closeSheet(); commit('Attendance saved', `Corrected attendance of ${emp(d.id).name} for ${nice(d.date)}`);
};
ACT.logClear = d => { if (S.att[d.date]) delete S.att[d.date][d.id]; closeSheet(); commit('Record cleared', `Cleared attendance of ${emp(d.id).name} for ${nice(d.date)}`); };

/* ---------- employees ---------- */
VIEWS.employees = () => {
  const q = (ui.q.emp || '').toLowerCase(), dep = ui.q.empDept || '', cat = ui.tab.ecat || 'all';
  let list = byCat(S.employees, cat).filter(e => (!dep || e.dept === dep) && (!q || (e.name + e.desig + e.dept + e.code).toLowerCase().includes(q)));
  return `${head('Employees', `${active().length} active staff across ${depts().length} departments`, `<button class="btn primary" data-act="empForm">${ic('plus')}Add employee</button>`)}
  <div class="toolbar"><input class="inp" id="emp-q" data-live="emp" value="${esc(ui.q.emp || '')}" placeholder="Search by name, code or role" style="width:min(260px,100%)" aria-label="Search employees">
    ${sel('emp-dept', [['', 'All departments'], ...depts()], dep, 'data-chg="setq" data-key="empDept" aria-label="Department"')}<span class="grow"></span>${seg('ecat', CATS, cat)}</div>
  <div class="card">${list.length ? `<div class="table-wrap" style="border-radius:var(--r-lg)"><table class="t"><thead><tr><th>Employee</th><th>Department</th><th>Campus</th><th>Shift</th><th>Joined</th><th class="r">Pay</th><th>Enrolment</th><th>Status</th></tr></thead><tbody>
    ${list.map(e => `<tr class="click" data-act="profile" data-id="${e.id}"><td>${person(e)}</td><td>${esc(e.dept)}<br><small class="muted">${esc(e.cat)}</small></td><td>${esc(campusOf(e).name)}</td><td>${pill(shiftOf(e).name, shiftOf(e).color)}</td><td class="num">${nice(e.doj)}</td>
      <td class="r">${inr(e.salary)}<small class="muted">${e.salaryType === 'hourly' ? '/hr' : '/mo'}</small></td>
      <td>${e.face ? pill('Face', 'g') : pill('No face', 'n')} ${e.card ? pill('Card', 'b') : pill('No card', 'n')}</td><td>${e.status === 'active' ? pill('Active', 'g') : pill('Inactive', 'r')}</td></tr>`).join('')}
  </tbody></table></div>` : '<div class="empty">No employees match. Try a different search or department.</div>'}</div>`;
};
ACT.profile = d => {
  const e = emp(d.id); ($('#search-pop') || {}).hidden = true; if ($('#global-search')) $('#global-search').value = '';
  const k = monthKey(TODAY), row = payrollRow(e, k), md = monthDays(k).days;
  const tone = { P: 'g', HD: 'o', A: 'r', L: 'p', WO: 'n', H: 't', NI: 'n', MP: 'o', '–': 'n' };
  openSheet('Employee', `
    <div class="person">${avatar(e, 'lg')}<span><b style="font-size:19px">${esc(e.name)}</b><small>${esc(e.desig)} · ${esc(e.dept)}</small><small>Staff code ${e.code}</small></span></div>
    <div>${pill(e.cat, 'b')} ${pill(shiftOf(e).name + ' shift', shiftOf(e).color)} ${e.status === 'active' ? pill('Active', 'g') : pill('Inactive', 'r')}</div>
    <div><div class="group-title" style="margin-bottom:8px">${monthLabel(k)} so far</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px">${md.map(ds => { const s = dayStatus(e, ds); return `<button class="mc bg-${tone[s.code] || 'n'}" title="${nice(ds)}: ${esc(s.label)}" data-act="log" data-id="${e.id}" data-date="${ds}">${parseYmd(ds).getDate()}</button>`; }).join('')}</div>
      <p class="muted" style="margin-top:8px">${row.c.P} present · ${row.c.HD} half days · ${row.c.A} absent · ${row.c.L + row.c.LWP} on leave · ${row.c.late} late</p></div>
    <div class="inset">
      ${[['Campus', campusOf(e).name], ['Joined', nice(e.doj)], ['Phone', e.phone || '–'], ['Email', e.email || '–'], ['Pay', `${inr(e.salary)} ${e.salaryType === 'hourly' ? 'per lecture hour' : 'per month'}`], ['Pay group', e.payGroup], ['Week off', e.weekOff.map(i => DOW[i]).join(', ') || 'None'], ['Face enrolled', e.face ? 'Yes' : 'Not yet'], ['RFID card', e.card || 'Not issued'], ['Address', [e.address, e.city, e.state, e.pin].filter(Boolean).join(', ') || '–'], ['Salary account', e.bank && e.bank.acct ? `${e.bank.bank || e.bank.ifsc} ····${e.bank.acct.slice(-4)}` : 'Not added']].map(([l, v]) => `<div class="row"><div class="l"><b>${l}</b></div><div class="v">${esc(v)}</div></div>`).join('')}
    </div>
    <div><div class="group-title" style="margin-bottom:8px">Leave balance</div><div class="inset">${S.leaveTypes.filter(t => t.quota && eligible(e, t)).map(t => { const u = leaveUsed(e, t.id); return `<div class="row"><div class="l"><b>${esc(t.name)}</b><span>${u} used of ${t.quota}</span></div><span class="bar-track" style="max-width:110px"><i style="width:${Math.min(100, (u / t.quota) * 100)}%"></i></span><div class="v" style="width:34px">${Math.max(0, t.quota - u)}</div></div>`; }).join('')}</div></div>`,
    `<button class="btn ${e.status === 'active' ? 'danger' : 'good'}" data-act="empToggle" data-id="${e.id}">${e.status === 'active' ? 'Deactivate' : 'Reactivate'}</button><button class="btn" data-act="slip" data-id="${e.id}" data-k="${payMonths()[1] || k}">Payslip</button><button class="btn primary" data-act="empForm" data-id="${e.id}">Edit</button>`);
};
ACT.empToggle = d => { const e = emp(d.id); e.status = e.status === 'active' ? 'inactive' : 'active'; closeSheet(); commit(e.status === 'active' ? 'Reactivated' : 'Deactivated', `${e.status === 'active' ? 'Reactivated' : 'Deactivated'} ${e.name}`); };
ACT.empForm = d => {
  const e = d.id ? emp(d.id) : { name: '', dept: depts()[0], desig: '', cat: 'Teaching', campus: 'main', shift: 'gen', salaryType: 'monthly', salary: '', doj: TODAY_S, phone: '', email: '', payGroup: 'Teaching', pf: true, esi: false, card: '' };
  const b = e.bank || {};
  openSheet(d.id ? 'Edit employee' : 'Add employee', `
    <div class="group-title">Personal</div><div class="form-grid">
      ${field('Full name', inp('ef-name', e.name, 'text', 'placeholder="e.g. Dr. Asha Kulkarni" required'), true)}
      ${field('Mobile number', inp('ef-phone', e.phone, 'tel'))}${field('Email', inp('ef-email', e.email, 'email'))}</div>
    <div class="group-title">Address</div><div class="form-grid">
      ${field('Address', inp('ef-addr', e.address, 'text', 'placeholder="House, street, area" autocomplete="street-address"'), true)}
      ${field('PIN code', inp('ef-pin', e.pin, 'text', 'inputmode="numeric" maxlength="6" placeholder="6 digits" autocomplete="postal-code" data-chg="pinLookup"') + `<small class="hint" id="ef-pin-hint" aria-live="polite"></small>`)}
      ${field('City / district', inp('ef-city', e.city, 'text', 'list="ef-po-list"') + '<datalist id="ef-po-list"></datalist>')}${field('State', inp('ef-state', e.state))}</div>
    <div class="group-title">Job</div><div class="form-grid">
      ${field('Department', `<input class="inp" id="ef-dept" list="dept-list" value="${esc(e.dept)}"><datalist id="dept-list">${depts().map(x => `<option value="${esc(x)}">`).join('')}</datalist>`)}
      ${field('Designation', inp('ef-desig', e.desig, 'text', 'placeholder="e.g. Assistant Professor"'))}
      ${field('Category', sel('ef-cat', ['Teaching', 'Non-teaching', 'Support'], e.cat))}${field('Campus', sel('ef-campus', S.campuses.map(c => [c.id, c.name]), e.campus))}
      ${field('Shift', sel('ef-shift', S.shifts.map(s => [s.id, s.name + (s.start ? ` (${t12(s.start)} – ${t12(s.end)})` : ' (flexible)')]), e.shift))}${field('Date of joining', inp('ef-doj', e.doj, 'date'))}</div>
    <div class="group-title">Salary</div><div class="form-grid">
      ${field('Salary type', sel('ef-stype', [['monthly', 'Monthly'], ['hourly', 'Per lecture hour']], e.salaryType))}${field('Amount (₹)', inp('ef-salary', e.salary, 'number', 'min="0" step="100"'))}
      ${field('Pay group', sel('ef-pg', ['Teaching', 'Non-teaching', 'Support Staff', 'Visiting'], e.payGroup))}${field('RFID card number', inp('ef-card', e.card, 'text', 'placeholder="Tap card on reader or type UID"'))}</div>
    <div class="group-title">Bank account for salary</div><div class="form-grid">
      ${field('Account number', inp('ef-acct', b.acct, 'text', 'inputmode="numeric" autocomplete="off" placeholder="9 to 18 digits"'))}
      ${field('IFSC', inp('ef-ifsc', b.ifsc, 'text', 'maxlength="11" autocomplete="off" placeholder="e.g. SBIN0000300" style="text-transform:uppercase" data-chg="ifscLookup"') + `<small class="hint" id="ef-ifsc-hint" aria-live="polite">${b.bank ? esc(`${b.bank} · ${b.branch}`) : ''}</small>`)}
      <input type="hidden" id="ef-bank" value="${esc(b.bank || '')}"><input type="hidden" id="ef-branch" value="${esc(b.branch || '')}"></div>
    <div class="inset"><div class="row"><div class="l"><b>Provident Fund</b><span>12% of basic, capped at ₹15,000 basic</span></div>${sw('id="ef-pf"', e.pf)}</div><div class="row"><div class="l"><b>ESI</b><span>0.75% employee share, for gross up to ₹21,000</span></div>${sw('id="ef-esi"', e.esi)}</div></div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="empSave" data-id="${d.id || ''}">${d.id ? 'Save changes' : 'Add employee'}</button>`);
};
/* Auto-fill from public APIs: bank branch from the IFSC (Razorpay IFSC), district and state from the PIN code (India Post).
   The server proxies and caches them; offline the browser asks the APIs itself. A failed lookup never blocks saving. */
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/, PIN_RE = /^[1-9][0-9]{5}$/;
async function lookup(kind, v) {
  if (SRV) return api('GET', `/api/lookup/${kind}?${kind === 'ifsc' ? 'code' : 'pin'}=${encodeURIComponent(v)}`);
  const r = await fetch(kind === 'ifsc' ? `https://ifsc.razorpay.com/${v}` : `https://api.postalpincode.in/pincode/${v}`);
  if (r.status === 404) throw new Error(kind === 'ifsc' ? `No bank branch has the IFSC ${v}.` : `No post office has the PIN code ${v}.`);
  if (!r.ok) throw new Error('lookup failed');
  const j = await r.json();
  if (kind === 'ifsc') return { bank: j.BANK || '', branch: j.BRANCH || '', city: j.CITY || '', state: j.STATE || '' };
  const po = (j[0] && j[0].Status === 'Success' && j[0].PostOffice) || []; if (!po.length) throw new Error(`No post office has the PIN code ${v}.`);
  return { district: po[0].District, state: po[0].State, offices: po.map(o => o.Name) };
}
const hint = (id, text, bad) => { const h = $('#' + id); if (h) { h.textContent = text; h.classList.toggle('bad', !!bad); } };
const lookupFail = e => /^No /.test(e.message) ? e.message : 'Couldn’t look this up right now. Fill it in by hand.';
ACT.ifscLookup = async (d, el) => {
  const v = el.value.trim().toUpperCase(); el.value = v; $('#ef-bank').value = ''; $('#ef-branch').value = '';
  if (!v) return hint('ef-ifsc-hint', ''); if (!IFSC_RE.test(v)) return hint('ef-ifsc-hint', 'An IFSC is 11 characters, like SBIN0000300', true);
  hint('ef-ifsc-hint', 'Looking up branch…');
  try { const r = await lookup('ifsc', v); if (el.value !== v) return; $('#ef-bank').value = r.bank; $('#ef-branch').value = r.branch; hint('ef-ifsc-hint', `${r.bank} · ${r.branch}${r.city ? ', ' + r.city : ''}`); }
  catch (e) { if (el.value === v) hint('ef-ifsc-hint', lookupFail(e), true); }
};
ACT.pinLookup = async (d, el) => {
  const v = el.value.trim(); if (!v) return hint('ef-pin-hint', ''); if (!PIN_RE.test(v)) return hint('ef-pin-hint', 'A PIN code is 6 digits', true);
  hint('ef-pin-hint', 'Looking up…');
  try {
    const r = await lookup('pin', v); if (el.value.trim() !== v) return;
    if (!val('ef-city')) $('#ef-city').value = r.district; if (!val('ef-state')) $('#ef-state').value = r.state;
    $('#ef-po-list').innerHTML = [r.district, ...r.offices].map(o => `<option value="${esc(o)}">`).join('');
    hint('ef-pin-hint', `${r.district}, ${r.state}`);
  } catch (e) { if (el.value.trim() === v) hint('ef-pin-hint', lookupFail(e), true); }
};
ACT.empSave = d => {
  const name = val('ef-name'), salary = +val('ef-salary');
  if (!name) { toast('Enter the employee’s name'); $('#ef-name').focus(); return; }
  if (!salary) { toast('Enter the salary amount'); $('#ef-salary').focus(); return; }
  const acct = val('ef-acct').replace(/\s/g, ''), ifsc = val('ef-ifsc').toUpperCase(), pin = val('ef-pin');
  if (acct && !/^\d{9,18}$/.test(acct)) { toast('A bank account number is 9 to 18 digits'); $('#ef-acct').focus(); return; }
  if (ifsc && !IFSC_RE.test(ifsc)) { toast('An IFSC is 11 characters, like SBIN0000300'); $('#ef-ifsc').focus(); return; }
  if (pin && !PIN_RE.test(pin)) { toast('A PIN code is 6 digits'); $('#ef-pin').focus(); return; }
  let e = d.id ? emp(d.id) : null;
  if (!e) { const code = S.nextCode++; e = { id: 'e' + code, code, weekOff: [0], face: false, method: 'device', perms: { mobile: false, geo: false, autoOut: false }, status: 'active', gender: '' }; S.employees.push(e); }
  Object.assign(e, { name, phone: val('ef-phone'), email: val('ef-email'), dept: val('ef-dept') || 'Administration', desig: val('ef-desig') || 'Staff', cat: val('ef-cat'), campus: val('ef-campus'), shift: val('ef-shift'), doj: val('ef-doj') || TODAY_S, salaryType: val('ef-stype'), salary, payGroup: val('ef-pg'), card: val('ef-card'), pf: $('#ef-pf').checked, esi: $('#ef-esi').checked,
    address: val('ef-addr'), pin, city: val('ef-city'), state: val('ef-state'), bank: acct || ifsc ? { acct, ifsc, bank: val('ef-bank'), branch: val('ef-branch') } : null });
  closeSheet(); commit(d.id ? 'Changes saved' : `${name} added`, `${d.id ? 'Updated' : 'Added'} employee ${name}`);
};

/* ---------- attendance ---------- */
VIEWS.attendance = () => {
  const tab = ui.tab.att || 'daily';
  const tabs = seg('att', [['daily', 'Daily log'], ['muster', 'Monthly muster'], ['perms', 'Permissions']], tab);
  let body = '';
  if (tab === 'daily') {
    const ds = ui.q.attDate && S.att[ui.q.attDate] ? ui.q.attDate : TODAY_S, cat = ui.tab.acat || 'all';
    const list = byCat(active(), cat); const n = list.filter(e => (S.att[ds] || {})[e.id]?.in).length;
    body = `<div class="card"><div class="card-head"><h2>${nice(ds)}</h2><span class="sub">${n} of ${list.length} punched in</span><div class="right">
      <button class="btn icon sm" data-act="attDay" data-n="-1" aria-label="Previous day">${ic('left')}</button><input class="inp" type="date" id="att-date" value="${ds}" max="${TODAY_S}" data-chg="setq" data-key="attDate" aria-label="Date"><button class="btn icon sm" data-act="attDay" data-n="1" aria-label="Next day" ${ds >= TODAY_S ? 'disabled' : ''}>${ic('right')}</button>${seg('acat', CATS, cat)}</div></div>${attRows(list, ds)}</div>`;
  } else if (tab === 'muster') {
    const months = payMonths(), k = months.includes(ui.q.mk) ? ui.q.mk : months[0], dep = ui.q.mDept || '';
    const { days } = monthDays(k); const list = active().filter(e => !dep || e.dept === dep);
    const tone = { P: 'g', HD: 'o', A: 'r', L: 'p', WO: 'n', H: 't', NI: 'n', MP: 'o' };
    body = `<div class="card"><div class="card-head"><h2>Muster roll</h2><span class="sub">Tap any day to correct it</span><div class="right">${sel('m-k', months.map(m => [m, monthLabel(m)]), k, 'data-chg="setq" data-key="mk" aria-label="Month"')}${sel('m-dept', [['', 'All departments'], ...depts()], dep, 'data-chg="setq" data-key="mDept" aria-label="Department"')}</div></div>
      <div class="card-body toolbar" style="padding-bottom:10px">${[['P', 'Present', 'g'], ['HD', 'Half day', 'o'], ['A', 'Absent', 'r'], ['L', 'Leave', 'p'], ['WO', 'Week off', 'n'], ['H', 'Holiday', 't']].map(([c, l, t]) => `<span class="pill bg-${t}">${c} · ${l}</span>`).join('')}</div>
      <div class="table-wrap"><table class="t muster"><thead><tr><th class="stick">Employee</th>${days.map(ds => `<th>${parseYmd(ds).getDate()}<br>${DOW[parseYmd(ds).getDay()][0]}</th>`).join('')}<th>P</th><th>A</th><th>L</th></tr></thead><tbody>
      ${list.map(e => { let p = 0, a = 0, l = 0; const cells = days.map(ds => { const s = dayStatus(e, ds); if (s.code === 'P' || s.code === 'MP') p++; else if (s.code === 'HD') p += 0.5; else if (s.code === 'A') a++; else if (s.code === 'L') l++; return `<td><button class="mc bg-${tone[s.code] || 'n'}" data-act="log" data-id="${e.id}" data-date="${ds}" title="${esc(s.label)}">${s.code === 'NI' ? '·' : s.code}</button></td>`; }).join(''); return `<tr><td class="stick">${person(e, e.dept)}</td>${cells}<td class="num"><b>${p}</b></td><td class="num">${a}</td><td class="num">${l}</td></tr>`; }).join('')}
      </tbody></table></div></div>`;
  } else {
    body = `<div class="card"><div class="card-head"><h2>How each person may mark attendance</h2><span class="sub">Face and RFID terminals are always allowed</span></div><div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>Campus</th><th>Face</th><th>RFID card</th><th class="c">Mobile app</th><th class="c">Only inside campus</th><th class="c">Auto punch-out</th></tr></thead><tbody>
      ${active().map(e => `<tr><td>${person(e, e.dept)}</td><td>${esc(campusOf(e).name)}</td><td>${e.face ? pill('Enrolled', 'g') : pill('Pending', 'o')}</td><td class="num">${e.card ? esc(e.card) : pill('Not issued', 'o')}</td>
        ${['mobile', 'geo', 'autoOut'].map(p => `<td class="c">${sw(`data-chg="perm" data-id="${e.id}" data-p="${p}" aria-label="${p} for ${esc(e.name)}"`, e.perms[p])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }
  return `${head('Attendance', 'Punches arrive from face terminals, RFID card readers and the staff app.', tabs)}${body}`;
};
ACT.attDay = d => { const cur = ui.q.attDate || TODAY_S; const nx = ymd(addDays(parseYmd(cur), +d.n)); if (nx <= TODAY_S && S.att[nx]) { ui.q.attDate = nx; render(true); } else toast('No attendance recorded for that day'); };
ACT.perm = (d, el) => { emp(d.id).perms[d.p] = el.checked; save(); };

/* ---------- shifts ---------- */
VIEWS.shifts = () => {
  const tab = ui.tab.sh || 'shifts';
  const tabs = seg('sh', [['shifts', 'Shifts'], ['assign', 'Assignment'], ['roster', 'Weekly roster']], tab);
  let body = '';
  if (tab === 'shifts') {
    body = `<div class="grid cols-eq">${S.shifts.map(s => { const n = active().filter(e => e.shift === s.id).length; let len = s.start ? toMin(s.end) - toMin(s.start) : 0; if (len < 0) len += 1440; return `<div class="card"><div class="card-head"><span class="badge pill bg-${s.color}">${ic('clock')}</span><h2>${esc(s.name)}</h2><div class="right"><button class="btn sm" data-act="shiftForm" data-id="${s.id}">Edit</button></div></div><div class="card-body">
      <div style="font-size:26px;font-weight:700;letter-spacing:-.03em" class="num">${s.start ? `${t12(s.start)} – ${t12(s.end)}` : 'Flexible hours'}</div><p class="muted" style="margin:4px 0 12px">${esc(s.note)}</p>
      <div class="inset"><div class="row"><div class="l"><b>Length</b></div><div class="v">${s.start ? dur(len) : 'Varies'}</div></div><div class="row"><div class="l"><b>Assigned staff</b></div><div class="v">${n}</div></div><div class="row"><div class="l"><b>Late after</b></div><div class="v">${s.start ? t12(fromMin(toMin(s.start) + S.rules.grace)) : '–'}</div></div></div></div></div>`; }).join('')}</div>`;
  } else if (tab === 'assign') {
    body = `<div class="card"><div class="card-head"><h2>Shift and week-off assignment</h2></div><div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th>Punch-in campus</th><th>Week offs</th><th>Shift</th></tr></thead><tbody>
      ${active().map(e => `<tr><td>${person(e, e.dept)}</td><td>${sel('as-c-' + e.id, S.campuses.map(c => [c.id, c.name]), e.campus, `data-chg="assign" data-id="${e.id}" data-f="campus" aria-label="Campus"`)}</td>
        <td><span class="wk">${DOW.map((n, i) => `<button class="${e.weekOff.includes(i) ? 'on' : ''}" data-act="weekoff" data-id="${e.id}" data-i="${i}" title="${n}" aria-pressed="${e.weekOff.includes(i)}">${n[0]}</button>`).join('')}</span></td>
        <td>${sel('as-s-' + e.id, S.shifts.map(s => [s.id, s.name]), e.shift, `data-chg="assign" data-id="${e.id}" data-f="shift" aria-label="Shift"`)}</td></tr>`).join('')}</tbody></table></div></div>`;
  } else {
    const off = +(ui.q.wk || 0); const mon = addDays(TODAY, -((TODAY.getDay() + 6) % 7) + off * 7); const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(mon, i));
    body = `<div class="card"><div class="card-head"><h2>Week of ${nice(ymd(mon))}</h2><div class="right"><button class="btn icon sm" data-act="week" data-n="-1" aria-label="Previous week">${ic('left')}</button><button class="btn sm" data-act="week" data-n="0">This week</button><button class="btn icon sm" data-act="week" data-n="1" aria-label="Next week">${ic('right')}</button></div></div>
      <div class="table-wrap"><table class="t"><thead><tr><th class="stick">Employee</th>${days.map(d => `<th class="c">${DOW[d.getDay()]} ${d.getDate()}</th>`).join('')}</tr></thead><tbody>
      ${active().map(e => `<tr><td class="stick">${person(e, e.dept)}</td>${days.map(d => { const ds = ymd(d), s = shiftOf(e), rec = (S.att[ds] || {})[e.id]; const h = isHoliday(ds); return `<td class="c">${rec && rec.leave ? pill('Leave', 'p') : h ? pill('Holiday', 't') : e.weekOff.includes(d.getDay()) ? '<span class="muted">Off</span>' : pill(s.name, s.color)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }
  return `${head('Shifts & Roster', 'Set working hours, then decide who works when.', tabs + `<button class="btn primary" data-act="shiftForm">${ic('plus')}New shift</button>`)}${body}`;
};
ACT.week = d => { ui.q.wk = +d.n === 0 ? 0 : +(ui.q.wk || 0) + +d.n; render(true); };
ACT.assign = (d, el) => { emp(d.id)[d.f] = el.value; save(); toast('Saved'); };
ACT.weekoff = d => { const e = emp(d.id), i = +d.i; e.weekOff = e.weekOff.includes(i) ? e.weekOff.filter(x => x !== i) : [...e.weekOff, i]; save(); render(true); };
ACT.shiftForm = d => {
  const s = d.id ? S.shifts.find(x => x.id === d.id) : { name: '', start: '09:00', end: '17:00', note: '', color: 'g' };
  openSheet(d.id ? 'Edit shift' : 'New shift', `<div class="form-grid">${field('Shift name', inp('sf-name', s.name, 'text', 'placeholder="e.g. Evening college"'), true)}${field('Starts', inp('sf-start', s.start, 'time'))}${field('Ends', inp('sf-end', s.end, 'time'))}${field('Note', inp('sf-note', s.note), true)}</div><p class="muted">Leave both times empty for a flexible shift. Staff on a flexible shift are paid for the hours they punch.</p>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="shiftSave" data-id="${d.id || ''}">Save shift</button>`);
};
ACT.shiftSave = d => { const name = val('sf-name'); if (!name) { toast('Give the shift a name'); return; } let s = d.id ? S.shifts.find(x => x.id === d.id) : null; if (!s) { s = { id: 's' + uid(), color: ['g', 'r', 'b', 'o'][S.shifts.length % 4] }; S.shifts.push(s); } Object.assign(s, { name, start: val('sf-start'), end: val('sf-end'), note: val('sf-note') }); closeSheet(); commit('Shift saved', `Saved shift ${name}`); };

/* ---------- leave & holidays ---------- */
VIEWS.leave = () => {
  const tab = ui.tab.lv || 'types';
  const tabs = seg('lv', [['types', 'Leave types'], ['bal', 'Balances'], ['hol', 'Holiday calendar']], tab);
  let body = '';
  if (tab === 'types') {
    body = `<div class="card"><div class="table-wrap" style="border-radius:var(--r-lg)"><table class="t"><thead><tr><th>Leave</th><th>Code</th><th>Allocation</th><th>Carry forward</th><th>Applies to</th><th>Paid</th><th class="r">Days / year</th></tr></thead><tbody>
      ${S.leaveTypes.map(t => `<tr class="click" data-act="ltForm" data-id="${t.id}"><td><b>${esc(t.name)}</b></td><td>${pill(t.id, 'p')}</td><td>${esc(t.alloc)}</td><td>${esc(t.carry)}</td><td>${esc(t.who)}</td><td>${t.paid ? pill('Paid', 'g') : pill('Unpaid', 'r')}</td><td class="r">${t.quota || '–'}</td></tr>`).join('')}</tbody></table></div></div>`;
  } else if (tab === 'bal') {
    const types = S.leaveTypes.filter(t => t.quota);
    body = `<div class="card"><div class="card-head"><h2>Balance remaining</h2><span class="sub">Calendar year ${TODAY.getFullYear()} · used / allowed</span></div><div class="table-wrap"><table class="t"><thead><tr><th>Employee</th>${types.map(t => `<th class="r">${esc(t.name)}</th>`).join('')}</tr></thead><tbody>
      ${active().filter(e => e.salaryType !== 'hourly').map(e => `<tr class="click" data-act="profile" data-id="${e.id}"><td>${person(e, e.dept)}</td>${types.map(t => { if (!eligible(e, t)) return '<td class="r muted">–</td>'; const u = leaveUsed(e, t.id), left = t.quota - u; return `<td class="r"><b style="color:${left <= 1 ? 'var(--red)' : 'inherit'}">${Math.max(0, left)}</b> <small class="muted">${u}/${t.quota}</small></td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  } else {
    const list = [...S.holidays].sort((a, b) => a.date.localeCompare(b.date));
    body = `<div class="grid cols-2"><div class="card"><div class="card-head"><h2>Academic year ${esc(S.college.year)}</h2><span class="sub">${list.filter(h => h.on).length} holidays switched on</span></div><div class="card-body">
      ${list.map(h => { const d = parseYmd(h.date); return `<div class="list-row"><span class="mc bg-${h.date < TODAY_S ? 'n' : 't'}" style="width:42px;height:42px;border-radius:12px;font-size:15px;flex:none">${d.getDate()}</span><div class="mid"><b>${esc(h.name)}</b><span>${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getFullYear()}</span></div>${sw(`data-chg="holToggle" data-date="${h.date}" aria-label="${esc(h.name)}"`, h.on)}</div>`; }).join('')}</div></div>
      <div class="card" style="align-self:start"><div class="card-head"><h2>Add a holiday</h2></div><div class="card-body" style="display:flex;flex-direction:column;gap:12px">
        ${field('Name', inp('hol-name', '', 'text', 'placeholder="e.g. College Foundation Day"'))}${field('Date', inp('hol-date', '', 'date'))}
        <button class="btn primary" data-act="holAdd">Add to calendar</button><p class="muted">Holidays count as paid days in payroll. Anyone who punches in on a holiday is marked present.</p></div></div></div>`;
  }
  return `${head('Leave & Holidays', 'Leave rules, balances and the academic holiday calendar.', tabs + (tab === 'types' ? `<button class="btn primary" data-act="ltForm">${ic('plus')}New leave type</button>` : ''))}${body}`;
};
ACT.holToggle = (d, el) => { S.holidays.find(h => h.date === d.date).on = el.checked; save(); render(true); };
ACT.holAdd = () => { const name = val('hol-name'), date = val('hol-date'); if (!name || !date) { toast('Enter a name and pick a date'); return; } S.holidays.push({ date, name, on: true }); commit('Holiday added', `Added holiday ${name}`); };
ACT.ltForm = d => {
  const t = d.id ? S.leaveTypes.find(x => x.id === d.id) : { id: '', name: '', quota: 6, alloc: 'Every academic year', carry: 'Lapses at year end', who: 'All staff', paid: true };
  openSheet(d.id ? 'Edit leave type' : 'New leave type', `<div class="form-grid">${field('Name', inp('lt-name', t.name, 'text', 'placeholder="e.g. Maternity Leave"'))}${field('Short code', inp('lt-id', t.id, 'text', `maxlength="4" ${d.id ? 'disabled' : ''}`))}${field('Days per year', inp('lt-quota', t.quota, 'number', 'min="0"'))}${field('Applies to', sel('lt-who', ['All staff', 'Teaching', 'Non-teaching, Support'], t.who))}${field('Allocation', inp('lt-alloc', t.alloc), true)}${field('Carry forward', inp('lt-carry', t.carry), true)}</div>
    <div class="inset"><div class="row"><div class="l"><b>Paid leave</b><span>Unpaid leave reduces payable days</span></div>${sw('id="lt-paid"', t.paid)}</div></div>`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="ltSave" data-id="${d.id || ''}">Save</button>`);
};
ACT.ltSave = d => { const name = val('lt-name'); let t = d.id ? S.leaveTypes.find(x => x.id === d.id) : null; if (!name) { toast('Give the leave a name'); return; } if (!t) { const id = (val('lt-id') || name.slice(0, 2)).toUpperCase(); if (S.leaveTypes.some(x => x.id === id)) { toast(`The code ${id} is already used`); return; } t = { id }; S.leaveTypes.push(t); } Object.assign(t, { name, quota: +val('lt-quota') || 0, who: val('lt-who') || t.who, alloc: val('lt-alloc'), carry: val('lt-carry'), paid: $('#lt-paid').checked }); closeSheet(); commit('Leave type saved', `Saved leave type ${name}`); };

/* ---------- approvals ---------- */
VIEWS.approvals = () => {
  const tab = ui.tab.ap || 'pending'; const list = S.requests.filter(r => (tab === 'pending' ? r.status === 'pending' : r.status !== 'pending'));
  return `${head('Approvals', 'Leave, attendance corrections and salary advances raised from the staff app.', seg('ap', [['pending', `Waiting (${pending().length})`], ['done', 'Decided']], tab))}
  <div class="card"><div class="card-body" style="padding-top:8px">${list.length ? list.map(reqRow).join('') : `<div class="empty">${tab === 'pending' ? 'Nothing is waiting. New requests from staff appear here.' : 'No decisions yet.'}</div>`}</div></div>`;
};
