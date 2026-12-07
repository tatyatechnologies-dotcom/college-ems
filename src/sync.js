/* Server mode: sign-in, live sync with the Rollcall server, role-based menus, users, device setup.
   When the page is opened as a plain file or published page there is no server, and the app keeps
   working on its own with browser storage. */
const VIEW_MOD = { dashboard: 'Attendance', employees: 'Employees', attendance: 'Attendance', shifts: 'Shifts & roster', leave: 'Leave & holidays', approvals: 'Approvals', payroll: 'Payroll', loans: 'Loans & advances', idcards: 'ID cards & devices', notices: 'Announcements', letters: 'Employees', reports: 'Reports', roles: 'Settings', activity: 'Settings', setup: 'Settings' };
const ROLE_NAMES = { principal: 'Principal', hr: 'HR Administrator', accounts: 'Accounts Officer', hod: 'Head of Department', staff: 'Staff (self-service)' };
const SYNC_COLL = { employees: 'id', requests: 'id', loans: 'id', announcements: 'id', shifts: 'id', roles: 'id', devices: 'id', campuses: 'id', holidays: 'date', leaveTypes: 'id', runs: 'month' };
const SKIP = new Set(['att', 'log', 'touched', 'seedDay', 'v', 'nextCode']);
const clone = x => JSON.parse(JSON.stringify(x));

async function api(method, url, body) {
  const r = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Rollcall': '1' }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (r.status === 401 && url !== '/api/login') { location.reload(); throw new Error('Signed out'); }
  if (!r.ok) { const err = new Error(j.error || `The server answered ${r.status}.`); err.status = r.status; throw err; }
  return j;
}

function diffState(a, b) {
  const p = { set: {}, coll: {}, att: [], log: [] }; let n = 0;
  for (const k of Object.keys(b)) {
    if (SKIP.has(k)) continue;
    const idk = SYNC_COLL[k];
    if (idk) {
      const old = new Map((a[k] || []).map(x => [x[idk], JSON.stringify(x)]));
      const up = (b[k] || []).filter(x => old.get(x[idk]) !== JSON.stringify(x));
      const keep = new Set((b[k] || []).map(x => x[idk]));
      const rm = [...old.keys()].filter(id => !keep.has(id));
      if (up.length || rm.length) { p.coll[k] = { up, rm }; n++; }
    } else if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) { p.set[k] = b[k]; n++; }
  }
  const days = new Set([...Object.keys(a.att || {}), ...Object.keys(b.att || {})]);
  for (const d of days) {
    const x = (a.att || {})[d] || {}, y = (b.att || {})[d] || {};
    for (const e of new Set([...Object.keys(x), ...Object.keys(y)])) if (JSON.stringify(x[e]) !== JSON.stringify(y[e])) { p.att.push([d, e, y[e] || null]); n++; }
  }
  const first = (a.log || [])[0], cut = first ? (b.log || []).findIndex(l => l.t === first.t && l.what === first.what) : (b.log || []).length;
  p.log = (b.log || []).slice(0, cut < 0 ? 0 : cut); n += p.log.length;
  return n ? p : null;
}

function makeServer(user, state, version) {
  const srv = { me: user, version, synced: clone(state), timer: 0, busy: false, users: null, devStatus: null };
  srv.schedule = () => { clearTimeout(srv.timer); srv.timer = setTimeout(srv.flush, 350); };
  srv.flush = async () => {
    if (srv.busy) { srv.schedule(); return; }
    const p = diffState(srv.synced, S); if (!p) return;
    srv.busy = true; const snap = clone(S);
    try {
      const r = await api('POST', '/api/patch', p);
      srv.synced = snap; const expected = srv.version + 1; srv.version = r.version;
      if (r.version !== expected) await srv.pull(true);
    } catch (e) { if (e.message !== 'Signed out') { toast(e.message); srv.busy = false; await srv.pull(true, true); } }
    srv.busy = false;
  };
  srv.pull = async (force, revert) => {
    if (!revert && (srv.busy || srv.timer && diffState(srv.synced, S))) return;
    if (!force && $('#sheet').classList.contains('on')) return;
    try {
      const r = await api('GET', '/api/state?v=' + (revert ? -1 : srv.version));
      if (r.same) return;
      S = r.state; srv.synced = clone(r.state); srv.version = r.version; render(true);
    } catch (e) {}
  };
  srv.punch = () => {
    const go = async (lat, lng) => {
      try { const r = await api('POST', '/api/punch', { lat, lng }); toast(r.action === 'duplicate' ? 'Already punched a moment ago' : `Punched ${r.action} at ${t12(r.time)}`); await srv.pull(true); }
      catch (e) { toast(e.message); }
    };
    const e = emp(srv.me.emp);
    if (e && e.perms.geo && navigator.geolocation) navigator.geolocation.getCurrentPosition(pos => go(pos.coords.latitude, pos.coords.longitude), () => go(null, null), { enableHighAccuracy: true, timeout: 10000 });
    else go(null, null);
  };
  return srv;
}

/* ---------- sign-in ---------- */
function loginScreen(msg) {
  document.getElementById('app').className = '';
  document.getElementById('app').innerHTML = `<div class="login"><div class="grad-host login-grad" id="login-grad"></div><form class="login-card" id="login-form" novalidate>
    <span class="login-logo" id="login-logo"><span class="brand-mark" style="width:56px;height:56px;border-radius:15px">${ic('cap')}</span></span>
    <h1>Sign in to Rollcall</h1><p class="muted">Staff attendance, leave and payroll for your college.</p>
    <input class="inp" id="lg-email" type="email" autocomplete="username" placeholder="Email" required>
    <input class="inp" id="lg-pass" type="password" autocomplete="current-password" placeholder="Password" required>
    <p class="login-err" id="lg-err" ${msg ? '' : 'hidden'}>${esc(msg || '')}</p>
    <button class="btn primary" type="submit" id="lg-go">Sign in</button></form></div>`;
  $('#lg-email').focus(); mountGradient($('#login-grad'), 'login'); loginExtras();
  $('#login-form').addEventListener('submit', async ev => {
    ev.preventDefault(); const btn = $('#lg-go'); btn.disabled = true; btn.textContent = 'Signing in…';
    try { const r = await api('POST', '/api/login', { email: val('lg-email'), password: $('#lg-pass').value }); await startServer(r.user); }
    catch (e) { const el = $('#lg-err'); el.hidden = false; el.textContent = e.message; btn.disabled = false; btn.textContent = 'Sign in'; }
  });
}
/* Liquid-glass card and liquid-metal logo, once the gradient script is in. Both fall back to the plain card and mark. */
let loginStops = [];
function loginExtras() {
  loadGradient().then(G => {
    const wrap = $('.login'), card = $('#login-form'), logo = $('#login-logo');
    if (!G || !G.supported || !wrap || !card || !card.isConnected) return;
    if (G.logo && logo) { const stop = G.logo(logo); if (stop) { logo.classList.add('liquid'); loginStops.push(stop); } }
    if (G.glass && matchMedia('(min-height: 600px) and (min-width: 420px)').matches) {
      loginStops.push(G.glass(wrap, card)); wrap.classList.add('glassy');
    }
  });
}
function stopLoginExtras() { loginStops.forEach(f => { try { f(); } catch (e) {} }); loginStops = []; }
ACT.logout = async () => { try { await api('POST', '/api/logout'); } catch (e) {} location.hash = ''; location.reload(); };

let listening = false;
/* Use the college's clock (the server's time zone), whatever zone this browser is in. */
let SERVER_TZ = null;
function collegeNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: SERVER_TZ || undefined, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, min: +parts.hour * 60 + +parts.minute };
}
async function startServer(user) {
  const st = await api('GET', '/api/state');
  const lg = $('#login-grad'); if (lg && lg._stop) lg._stop(); stopLoginExtras();
  document.getElementById('app').className = 'app';
  S = st.state; SRV = makeServer(user, st.state, st.version);
  const c0 = collegeNow(); TODAY = parseYmd(c0.day); TODAY_S = c0.day; NOW_MIN = c0.min;
  const tick = () => { const c = collegeNow(); NOW_MIN = c.min; if (c.day !== TODAY_S) location.reload(); };
  navAllowed = v => {
    if (user.role === 'staff') return v === 'staffapp';
    if (v === 'staffapp') return true;
    const r = S.roles.find(x => x.id === user.role);
    return !!(r && (r.p[VIEW_MOD[v]] || '').includes('v'));
  };
  shell();
  $('#who-name').textContent = user.name; $('#who-role').textContent = ROLE_NAMES[user.role] || user.role; $('#who-av').textContent = initials(user.name); $('#who-av').style.background = `hsl(${hue(user.name)} 45% 32%)`; $('#logout-btn').hidden = false;
  if (!listening) { window.addEventListener('hashchange', go); listening = true; }
  go();
  setInterval(() => SRV.pull(false), 8000);
  setInterval(() => { tick(); if (ui.view === 'dashboard' && !$('#sheet').classList.contains('on') && !document.activeElement.closest('#content')) render(true); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) SRV.pull(false); });
}

/* ---------- users (Roles & Access) ---------- */
const baseRoles = VIEWS.roles;
VIEWS.roles = () => {
  if (!SRV) return baseRoles();
  if (!SRV.users) { api('GET', '/api/users').then(r => { SRV.users = r.users; if (ui.view === 'roles') render(true); }).catch(e => toast(e.message)); }
  const list = SRV.users || [];
  return baseRoles() + `<div class="card"><div class="card-head"><h2>Users</h2><span class="sub">Who can sign in, and with which role</span><div class="right"><button class="btn sm primary" data-act="userForm">${ic('plus')}Add user</button></div></div>
    ${SRV.users ? `<div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Linked staff record</th><th>Status</th><th></th></tr></thead><tbody>
    ${list.map(u => `<tr><td><b>${esc(u.name)}</b>${u.id === SRV.me.id ? ' <span class="pill bg-b">You</span>' : ''}</td><td>${esc(u.email)}</td><td>${esc(ROLE_NAMES[u.role] || u.role)}</td><td>${u.emp && emp(u.emp) ? esc(emp(u.emp).name) : '<span class="muted">–</span>'}</td><td>${u.active ? pill('Active', 'g') : pill('Disabled', 'r')}</td><td><button class="btn sm" data-act="userForm" data-id="${u.id}">Edit</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Loading users…</div>'}</div>`;
};
ACT.userForm = d => {
  const u = d.id ? SRV.users.find(x => x.id === +d.id) : { name: '', email: '', role: 'staff', emp: '', active: true };
  openSheet(d.id ? 'Edit user' : 'Add user', `<div class="form-grid">${field('Name', inp('us-name', u.name), true)}${field('Email', inp('us-email', u.email, 'email', d.id ? 'disabled' : ''), true)}
    ${field('Role', sel('us-role', S.roles.map(r => [r.id, r.name]), u.role))}${field('Linked staff record', sel('us-emp', [['', 'None'], ...S.employees.map(e => [e.id, `${e.name} · ${e.code}`])], u.emp || ''))}
    ${field(d.id ? 'New password (leave empty to keep)' : 'Password', inp('us-pass', '', 'password', 'autocomplete="new-password" placeholder="At least 8 characters"'), true)}</div>
    <p class="muted">Staff with the self-service role see only their own attendance, leave and payslips. Link them to their staff record.</p>
    ${d.id ? `<div class="inset"><div class="row"><div class="l"><b>Can sign in</b><span>Switch off to block this login</span></div>${sw('id="us-active"', u.active)}</div></div>` : ''}`,
    `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="userSave" data-id="${d.id || ''}">${d.id ? 'Save' : 'Create login'}</button>`);
};
ACT.userSave = async d => {
  const body = { name: val('us-name'), role: val('us-role'), emp: val('us-emp') || null };
  const pw = $('#us-pass').value;
  try {
    if (d.id) { if (pw) body.password = pw; body.active = $('#us-active').checked; await api('PATCH', '/api/users?id=' + d.id, body); }
    else await api('POST', '/api/users', { ...body, email: val('us-email'), password: pw });
    closeSheet(); SRV.users = null; toast(d.id ? 'User saved' : 'Login created'); await SRV.pull(true); render(true);
  } catch (e) { toast(e.message); }
};

/* ---------- devices (ID Cards & Devices) ---------- */
const baseId = VIEWS.idcards;
VIEWS.idcards = () => {
  const html = baseId();
  if (!SRV || (ui.tab.id || 'enrol') !== 'devices') return html;
  if (!SRV.devStatus) api('GET', '/api/device-status').then(r => { SRV.devStatus = r; if (ui.view === 'idcards') render(true); }).catch(() => {});
  const st = SRV.devStatus || { keys: {}, recent: [] }, host = location.origin;
  return html + `<div class="card"><div class="card-head"><h2>Connect terminals</h2><div class="right"><button class="btn sm primary" data-act="devForm">${ic('plus')}Add device</button></div></div><div class="card-body" style="display:flex;flex-direction:column;gap:14px">
    <div class="table-wrap" style="border:1px solid var(--line-2);border-radius:var(--r-md)"><table class="t"><thead><tr><th>Device</th><th>Serial number (ADMS)</th><th>API key</th><th></th></tr></thead><tbody>
    ${S.devices.map(dv => `<tr><td><b>${esc(dv.name)}</b><br><small class="muted">${esc(dv.kind)}</small></td><td class="num">${dv.sn ? esc(dv.sn) : '<span class="muted">Not set</span>'}</td><td>${st.keys[dv.id] ? pill('Issued', 'g') : pill('None', 'n')}</td><td style="display:flex;gap:6px"><button class="btn sm" data-act="devForm" data-id="${dv.id}">Edit</button><button class="btn sm tint" data-act="devKey" data-id="${dv.id}">${st.keys[dv.id] ? 'New key' : 'Create key'}</button></td></tr>`).join('') || '<tr><td colspan="4" class="muted">No devices yet.</td></tr>'}</tbody></table></div>
    <div class="inset"><div class="row"><div class="l"><b>ZKTeco, eSSL and other ADMS terminals</b><span>On the device: Comm → Cloud Server Setting. Server address <code>${esc(location.hostname)}</code>, port <code>${esc(location.port || (location.protocol === 'https:' ? '443' : '80'))}</code>. Then type the device’s serial number on its record here. The staff code on the terminal must match the staff code in Rollcall.</span></div></div>
    <div class="row"><div class="l"><b>Other terminals and integrations</b><span>POST <code>${esc(host)}/api/device/punch</code> with header <code>X-Device-Key</code> and a body like <code>{"card":"04:A1:B2:C3","time":"2026-12-07T09:31:00"}</code> or <code>{"code":1004}</code>. Send <code>{"punches":[…]}</code> to upload punches held offline.</span></div></div></div>
    ${st.recent.length ? `<div><div class="group-title" style="margin-bottom:6px">Latest punches received</div><div class="table-wrap"><table class="t"><thead><tr><th>Time</th><th>Employee</th><th>From</th><th>Result</th></tr></thead><tbody>${st.recent.slice(0, 12).map(p => `<tr><td class="num">${new Date(p.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</td><td>${p.emp && emp(p.emp) ? esc(emp(p.emp).name) : '<span class="muted">Unknown card or code</span>'}</td><td>${esc(p.device || p.src)}</td><td>${pill(p.result, p.result === 'in' ? 'g' : p.result === 'out' ? 'b' : 'o')}</td></tr>`).join('')}</tbody></table></div></div>` : ''}</div></div>`;
};
ACT.devForm = d => {
  const dv = d.id ? S.devices.find(x => x.id === d.id) : { name: '', kind: 'Face + RFID terminal', campus: S.campuses[0].id, sn: '' };
  openSheet(d.id ? 'Edit device' : 'Add device', `<div class="form-grid">${field('Name', inp('dv-name', dv.name, 'text', 'placeholder="e.g. Main Gate"'), true)}${field('Type', sel('dv-kind', ['Face + RFID terminal', 'RFID card reader', 'Face terminal', 'Fingerprint + RFID'], dv.kind))}${field('Campus', sel('dv-campus', S.campuses.map(c => [c.id, c.name]), dv.campus))}${field('Serial number (for ADMS push)', inp('dv-sn', dv.sn || '', 'text', 'placeholder="Printed on the device, e.g. CQZ7231260012"'), true)}</div>`,
    `${d.id ? `<button class="btn danger" data-act="devDel" data-id="${d.id}">Remove</button>` : ''}<button class="btn primary" data-act="devSave" data-id="${d.id || ''}">Save</button>`);
};
ACT.devSave = d => { const name = val('dv-name'); if (!name) { toast('Give the device a name'); return; } let dv = d.id ? S.devices.find(x => x.id === d.id) : null; if (!dv) { dv = { id: 'd' + uid(), online: false, sync: 0, pending: 0 }; S.devices.push(dv); } Object.assign(dv, { name, kind: val('dv-kind'), campus: val('dv-campus'), sn: val('dv-sn') }); SRV.devStatus = null; closeSheet(); commit('Device saved', `Saved device ${name}`); };
ACT.devDel = d => { const dv = S.devices.find(x => x.id === d.id); S.devices = S.devices.filter(x => x.id !== d.id); closeSheet(); commit('Device removed', `Removed device ${dv.name}`); };
ACT.devKey = async d => {
  await SRV.flush();
  try { const r = await api('POST', '/api/device-key?id=' + encodeURIComponent(d.id)); SRV.devStatus = null;
    openSheet('Device key', `<p>Enter this key in the terminal or integration. It is shown only once; creating a new key stops the old one working.</p><div class="paper num" style="word-break:break-all;font-size:14px" id="dev-key">${esc(r.key)}</div>`, `<button class="btn primary" data-act="copyKey">${ic('copy')}Copy key</button>`); render(true);
  } catch (e) { toast(e.message); }
};
ACT.copyKey = () => copyText($('#dev-key').textContent, 'Key copied');

/* ---------- campus location for geofenced mobile punching ---------- */
ACT.campusLoc = d => {
  const c = S.campuses.find(x => x.id === d.id);
  openSheet(`${c.name} location`, `<p class="muted">Staff with “only inside campus” on can punch from the app within ${c.radius} m of this point.</p><div class="form-grid">${field('Latitude', inp('cl-lat', c.lat ?? '', 'number', 'step="any"'))}${field('Longitude', inp('cl-lng', c.lng ?? '', 'number', 'step="any"'))}</div><button class="btn tint" data-act="campusHere">${ic('pin')}Use my current location</button>`,
    `<button class="btn primary" data-act="campusLocSave" data-id="${c.id}">Save</button>`);
};
ACT.campusHere = () => { if (!navigator.geolocation) { toast('This browser cannot share location'); return; } navigator.geolocation.getCurrentPosition(p => { $('#cl-lat').value = p.coords.latitude.toFixed(6); $('#cl-lng').value = p.coords.longitude.toFixed(6); }, () => toast('Location was not shared')); };
ACT.campusLocSave = d => { const c = S.campuses.find(x => x.id === d.id), lat = parseFloat(val('cl-lat')), lng = parseFloat(val('cl-lng')); if (isNaN(lat) || isNaN(lng)) { toast('Enter both latitude and longitude'); return; } c.lat = lat; c.lng = lng; closeSheet(); commit('Location saved', `Set location of ${c.name}`); };

/* ---------- boot ---------- */
(async () => {
  try { const t = localStorage.getItem('rollcall-theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
  let me = null;
  if (location.protocol.startsWith('http')) { try { const r = await fetch('/api/me', { cache: 'no-store', credentials: 'same-origin' }); if (r.ok) { const j = await r.json(); if (j && j.server === 'rollcall') me = j; } } catch (e) {} }
  if (!me) { shell(); window.addEventListener('hashchange', go); go(); return; }
  SERVER_TZ = me.tz || null; AI_READY = !!me.ai;
  if (!me.user) return loginScreen();
  try { await startServer(me.user); } catch (e) { loginScreen(e.message); }
})();
