/* Core: state, helpers, domain logic (attendance status, payroll maths), shell, sheets, router. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const nice = s => { if (!s) return '–'; const d = parseYmd(s); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const niceShort = s => { const d = parseYmd(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const t12 = t => { if (!t) return '–'; const m = toMin(t); const h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}:${pad(m % 60)} ${h < 12 ? 'AM' : 'PM'}`; };
const dur = m => (m <= 0 ? '–' : `${Math.floor(m / 60)}h ${pad(Math.round(m) % 60)}m`);
const uid = () => Math.random().toString(36).slice(2, 9);

let S;
function load() { try { const raw = localStorage.getItem(STORE_KEY); if (raw) { const p = JSON.parse(raw); if (p && p.v === 1 && p.seedDay === TODAY_S) return p; if (p && p.v === 1 && p.touched) { p.seedDay = TODAY_S; return topUp(p); } } } catch (e) {} const s = seedState(); s.seedDay = TODAY_S; return s; }
/* Saved data from an earlier day: keep everything, just make sure today exists in the attendance book. */
function topUp(p) { if (!p.att[TODAY_S]) p.att[TODAY_S] = {}; return p; }
let SRV = null, AI_READY = false; // set when the page is served by the Rollcall server
let navAllowed = () => true;
function save() { if (SRV) { SRV.schedule(); return; } S.touched = true; try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {} }
function logIt(what) { S.log.unshift({ t: Date.now(), who: 'You', what }); S.log = S.log.slice(0, 200); }
S = load();
const ui = { view: 'dashboard', tab: {}, q: {}, sheet: null };

const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.9c1.7.8 2.7 2.4 3 5.1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  cal: '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19c2-5 5-8 9-10"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
  rupee: '<path d="M7 5h10M7 9h10M7 5c6 0 6 8 0 8l7 7"/>',
  bank: '<path d="M3 9.5 12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14.5 10h4M14.5 13.5h3"/>',
  mega: '<path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1zM17 9a4 4 0 0 1 0 6"/>',
  doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3 7.5 7.5 9 4.5-1.5 7.5-4.5 7.5-9V6z"/><path d="m9 12 2 2 4-4.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.3-1.3L14 3h-4l-.3 2.5a7 7 0 0 0-2.3 1.3l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.3 1.3L10 21h4l.3-2.5a7 7 0 0 0 2.3-1.3l2.3 1 2-3.4-2-1.5c.1-.4.1-.9.1-1.3z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', left: '<path d="m14.5 6-6 6 6 6"/>', right: '<path d="m9.5 6 6 6-6 6"/>', moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  face: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 10v1M15 10v1M9.5 15c1.5 1.2 3.5 1.2 5 0M12 10v3h-1"/>',
  wifi: '<path d="M3 9.5a13 13 0 0 1 18 0M6 13a9 9 0 0 1 12 0M9 16.5a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r=".8"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  cap: '<path d="M2 9.5 12 5l10 4.5-10 4.5z"/><path d="M6 11.5V16c1.5 1.5 3.5 2.2 6 2.2s4.5-.7 6-2.2v-4.5M22 9.5V15"/>',
  swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z"/>', warn: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ''}</svg>`;

/* ---------- lookups ---------- */
const emp = id => S.employees.find(e => e.id === id);
const shiftOf = e => S.shifts.find(s => s.id === e.shift) || S.shifts[0];
const campusOf = e => S.campuses.find(c => c.id === e.campus) || S.campuses[0];
const active = () => S.employees.filter(e => e.status === 'active');
const depts = () => [...new Set(S.employees.map(e => e.dept))].sort();
const isHoliday = ds => S.holidays.find(h => h.on && h.date === ds);
const hue = name => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = name => name.replace(/^Dr\. /, '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
const avatar = (e, cls = '') => `<span class="avatar ${cls}" style="background:hsl(${hue(e.name)} 45% 32%)">${esc(initials(e.name))}</span>`;
const person = (e, sub) => `<span class="person">${avatar(e)}<span><b>${esc(e.name)}</b><small>${esc(sub ?? `${e.code} · ${e.desig}`)}</small></span></span>`;
const pill = (txt, tone = 'n') => `<span class="pill bg-${tone}">${esc(txt)}</span>`;

/* ---------- attendance ---------- */
function worked(rec, ds) {
  if (!rec || !rec.in) return 0;
  let a = toMin(rec.in), b;
  if (rec.out) { b = toMin(rec.out); if (b < a) b += 1440; }
  else if (ds === TODAY_S) { b = rec.prevNight ? a : Math.max(a, NOW_MIN); }
  else return 0;
  return Math.max(0, b - a - (rec.brk || 0));
}
/* One letter code per person per day. P present, HD half day, A absent, L leave, WO week off, H holiday, NI not in yet, MP missing punch. */
function dayStatus(e, ds) {
  const rec = (S.att[ds] || {})[e.id];
  const d = parseYmd(ds);
  if (rec && rec.leave) return { code: 'L', label: rec.leave, tone: 'p' };
  if (rec && rec.in) {
    if (!rec.out) return ds === TODAY_S ? { code: 'P', label: rec.onBreak ? 'On break' : 'Working', tone: rec.onBreak ? 'o' : 'g', live: true } : { code: 'MP', label: 'Missing punch', tone: 'o' };
    if (e.salaryType === 'hourly') return { code: 'P', label: 'Present', tone: 'g' };
    const w = worked(rec, ds) / 60;
    if (w >= S.rules.fullHours) return { code: 'P', label: 'Present', tone: 'g' };
    if (w >= S.rules.halfHours) return { code: 'HD', label: 'Half day', tone: 'o' };
    return { code: 'A', label: 'Short hours', tone: 'r' };
  }
  if (isHoliday(ds)) return { code: 'H', label: 'Holiday', tone: 't' };
  if (e.weekOff.includes(d.getDay())) return { code: 'WO', label: 'Week off', tone: 'n' };
  if (e.salaryType === 'hourly') return { code: '–', label: 'No lecture', tone: 'n' };
  if (ds === TODAY_S) return { code: 'NI', label: 'Not in yet', tone: 'n' };
  if (ds > TODAY_S) return { code: '', label: '', tone: 'n' };
  return { code: 'A', label: 'Absent', tone: 'r' };
}
function isLate(e, rec) { const sh = shiftOf(e); return !!(rec && rec.in && sh.start && toMin(rec.in) > toMin(sh.start) + S.rules.grace); }
function todayStats() {
  const list = active(); const day = S.att[TODAY_S] || {};
  let inNow = 0, brk = 0, leave = 0, notIn = 0, left = 0, late = 0;
  list.forEach(e => { const r = day[e.id], st = dayStatus(e, TODAY_S); if (st.code === 'L') leave++; else if (r && r.in) { if (r.out) left++; else if (r.onBreak) brk++; else inNow++; if (isLate(e, r)) late++; } else if (st.code === 'NI') notIn++; });
  return { total: list.length, inNow, brk, leave, notIn, left, late, pendingBio: list.filter(e => !e.face && !e.card).length, checkedIn: inNow + brk + left };
}

/* ---------- payroll ---------- */
const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const monthLabel = k => { const [y, m] = k.split('-').map(Number); return `${MON[m - 1]} ${y}`; };
function monthDays(k) { const [y, m] = k.split('-').map(Number); const n = new Date(y, m, 0).getDate(); const out = []; for (let d = 1; d <= n; d++) { const ds = `${k}-${pad(d)}`; if (ds <= TODAY_S) out.push(ds); } return { all: n, days: out }; }
function payMonths() { return [0, 1, 2].map(i => monthKey(new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1))).filter(k => Object.keys(S.att).some(d => d.startsWith(k))); }
function payrollRow(e, k) {
  const { all, days } = monthDays(k);
  const c = { P: 0, HD: 0, A: 0, L: 0, LWP: 0, WO: 0, H: 0, late: 0, mins: 0, ot: 0 };
  const sh = shiftOf(e);
  days.forEach(ds => {
    const rec = (S.att[ds] || {})[e.id], st = dayStatus(e, ds);
    if (st.code === 'L') { const lt = S.leaveTypes.find(t => t.id === st.label); if (lt && !lt.paid) c.LWP++; else c.L++; }
    else if (st.code === 'P' || st.code === 'MP') c.P++; else if (st.code === 'HD') c.HD++; else if (st.code === 'WO') c.WO++; else if (st.code === 'H') c.H++; else if (st.code === 'A' || st.code === 'NI') c.A++;
    if (rec && rec.in) { const w = worked(rec, ds); c.mins += w; if (isLate(e, rec)) c.late++; if (sh.start && rec.out) { let len = toMin(sh.end) - toMin(sh.start); if (len < 0) len += 1440; const extra = w + (rec.brk || 0) - len; if (extra > 30) c.ot += extra; } }
  });
  const r = { e, c, days: days.length, all };
  if (e.salaryType === 'hourly') {
    r.hours = Math.round(c.mins / 6) / 10; r.paidDays = c.P; r.perDay = 0; r.basic = 0; r.hra = 0; r.da = 0; r.special = 0;
    r.earned = Math.round(r.hours * e.salary); r.ot = 0; r.pf = 0; r.esi = 0; r.pt = 0; r.penalty = 0;
    r.tds = S.statutory.tds ? Math.round(r.earned * 0.1) : 0;
  } else {
    r.paidDays = c.P + c.HD * 0.5 + c.L + c.WO + c.H; r.unpaid = c.A + c.LWP + c.HD * 0.5;
    r.perDay = e.salary / all; const f = r.paidDays / all;
    r.basic = Math.round(e.salary * 0.5 * f); r.hra = Math.round(e.salary * 0.2 * f); r.da = Math.round(e.salary * 0.12 * f); r.special = Math.round(e.salary * f) - r.basic - r.hra - r.da;
    r.earned = r.basic + r.hra + r.da + r.special;
    r.ot = S.rules.otForSupport && e.cat === 'Support' ? Math.round((c.ot / 60) * (e.salary / all / 8)) : 0;
    r.pf = S.statutory.pf && e.pf ? Math.round(Math.min(r.basic, 15000) * 0.12) : 0;
    r.esi = S.statutory.esi && e.esi ? Math.ceil((r.earned + r.ot) * 0.0075) : 0;
    r.pt = S.statutory.pt && r.earned > 10000 ? 200 : 0;
    const annual = e.salary * 12 - 75000; let tax = 0;
    [[400000, 0], [800000, 0.05], [1200000, 0.1], [1600000, 0.15], [2000000, 0.2], [2400000, 0.25], [Infinity, 0.3]].reduce((lo, [hi, rate]) => { if (annual > lo) tax += (Math.min(annual, hi) - lo) * rate; return hi; }, 0);
    r.tds = S.statutory.tds && annual > 1200000 ? Math.round((tax * 1.04) / 12 * f) : 0;
    r.penalty = Math.max(0, c.late - S.rules.lateAllowed) * S.rules.latePenalty;
  }
  r.grossEarn = r.earned + r.ot;
  const loans = S.loans.filter(l => l.emp === e.id && l.amount - l.paid > 0);
  r.loan = loans.reduce((a, l) => a + Math.min(l.emi, l.amount - l.paid), 0);
  r.deduct = r.pf + r.esi + r.pt + r.tds + r.penalty + r.loan;
  r.net = Math.max(0, r.grossEarn - r.deduct);
  return r;
}
const runFor = k => S.runs.find(r => r.month === k);

/* ---------- leave ---------- */
function leaveUsed(e, typeId) { const yr = String(TODAY.getFullYear()); let n = 0; for (const ds in S.att) { if (ds.startsWith(yr) && (S.att[ds][e.id] || {}).leave === typeId) n++; } return n; }
function eligible(e, lt) { return /All/.test(lt.who) || lt.who.includes(e.cat); }
function applyLeave(req) { for (let d = parseYmd(req.from); d <= parseYmd(req.to); d = addDays(d, 1)) { const ds = ymd(d); const e = emp(req.emp); if (!e || e.weekOff.includes(d.getDay()) || isHoliday(ds)) continue; (S.att[ds] = S.att[ds] || {})[req.emp] = { leave: req.type }; } }
const reqDays = r => Math.round((parseYmd(r.to) - parseYmd(r.from)) / 864e5) + 1;
const pending = () => S.requests.filter(r => r.status === 'pending');

/* ---------- shell ---------- */
const NAV = [
  ['', [['dashboard', 'Dashboard', 'home']]],
  ['People', [['employees', 'Employees', 'people'], ['attendance', 'Attendance', 'clock'], ['shifts', 'Shifts & Roster', 'swap'], ['leave', 'Leave & Holidays', 'leaf'], ['approvals', 'Approvals', 'check']]],
  ['Pay', [['payroll', 'Payroll', 'rupee'], ['loans', 'Loans & Advances', 'bank']]],
  ['Campus', [['idcards', 'ID Cards & Devices', 'card'], ['notices', 'Announcements', 'mega'], ['letters', 'Letters', 'doc'], ['reports', 'Reports', 'chart'], ['staffapp', 'Staff App', 'phone']]],
  ['Admin', [['roles', 'Roles & Access', 'shield'], ['activity', 'Activity Log', 'list'], ['setup', 'Settings', 'gear']]],
];
const TITLES = Object.fromEntries(NAV.flatMap(g => g[1]).map(n => [n[0], n[1]]));
function shell() {
  document.getElementById('app').innerHTML = `
  <aside class="sidebar" id="sidebar">
    <div class="brand"><span class="brand-mark">${ic('cap')}</span><span><b>Rollcall</b><span id="brand-sub"></span></span></div>
    <nav class="nav" id="nav" aria-label="Sections"></nav>
    <div class="side-foot"><span class="avatar" id="who-av" style="background:hsl(212 60% 36%)">PK</span><span class="who"><b id="who-name">Priya Kamble</b><span id="who-role">HR Administrator</span></span><button class="btn icon sm" data-act="logout" id="logout-btn" title="Sign out" aria-label="Sign out" hidden>${ic('x')}</button>
      <button class="btn icon sm" data-act="theme" title="Switch light or dark" aria-label="Switch light or dark">${ic('moon')}</button></div>
  </aside>
  <main class="main" id="main">
    <div class="topbar"><button class="btn icon menu-btn" data-act="nav" aria-label="Open menu">${ic('menu')}</button><span class="crumb" id="crumb"></span><span class="grow"></span>
      <span class="pill bg-n hide-sm num" id="asof"></span>
      <div class="search">${ic('search')}<input id="global-search" type="search" placeholder="Search staff" autocomplete="off" aria-label="Search staff"><div class="search-pop" id="search-pop" hidden></div></div>
    </div>
    <div class="content" id="content"></div>
  </main>
  <div class="scrim" id="scrim" data-act="close"></div>
  <section class="sheet" id="sheet" role="dialog" aria-modal="true" aria-label="Details"></section>
  <div class="toasts" id="toasts" aria-live="polite"></div>`;
}
function renderNav() {
  const n = pending().length;
  $('#nav').innerHTML = NAV.map(([label, all]) => [label, all.filter(n => navAllowed(n[0]))]).filter(g => g[1].length).map(([label, items]) => (label ? `<div class="nav-label">${label}</div>` : '') + items.map(([id, name, icon]) =>
    `<a href="#${id}" class="${ui.view === id ? 'on' : ''}" ${ui.view === id ? 'aria-current="page"' : ''}>${ic(icon)}<span>${name}</span>${id === 'approvals' && n ? `<span class="count">${n}</span>` : ''}</a>`).join('')).join('');
  $('#brand-sub').textContent = S.college.name;
  $('#crumb').textContent = TITLES[ui.view] || '';
  $('#asof').textContent = `${DOW[TODAY.getDay()]} ${TODAY.getDate()} ${MON[TODAY.getMonth()]} · as of ${t12(fromMin(NOW_MIN))}`;
}
const VIEWS = {};
/* Animated background from ShaderGradient (dist/gradient.js), loaded only when a screen needs it. */
let gradLoad = null, heroGrad = null;
function loadGradient() {
  if (!gradLoad) gradLoad = new Promise(ok => { const s = document.createElement('script'); s.src = 'gradient.js'; s.onload = () => ok(window.RollcallGradient); s.onerror = () => ok(null); document.head.appendChild(s); });
  return gradLoad;
}
function mountGradient(host, preset) { host.classList.add('grad-wait'); loadGradient().then(G => { if (!G || !G.supported || !host.isConnected) return; const stop = G.mount(host, { preset }); host._stop = stop; requestAnimationFrame(() => setTimeout(() => host.classList.add('grad-on'), 120)); }); }
/* Apple-style chrome: the bar gets its material only once content scrolls under it, the page's large title
   moves into the bar as it scrolls away, and wide tables fade at the edge that has more to show. */
let lastView = null, titleObs = null;
function chrome() {
  const main = $('#main'), bar = $('.topbar'); if (!main || !bar) return;
  if (!main._chrome) { main._chrome = true; main.addEventListener('scroll', () => bar.classList.toggle('scrolled', main.scrollTop > 2), { passive: true }); }
  bar.classList.toggle('scrolled', main.scrollTop > 2);
  if (titleObs) titleObs.disconnect();
  const h1 = $('#content .page-head h1');
  bar.classList.toggle('has-title', !!h1);
  if (h1 && 'IntersectionObserver' in window) {
    titleObs = new IntersectionObserver(([en]) => bar.classList.toggle('title-up', !en.isIntersecting), { root: main, rootMargin: `-${bar.offsetHeight}px 0px 0px 0px` });
    titleObs.observe(h1);
  } else bar.classList.remove('title-up');
  $$('#content .table-wrap').forEach(w => {
    const edge = () => { const max = w.scrollWidth - w.clientWidth; w.classList.toggle('fade-r', w.scrollLeft < max - 2); w.classList.toggle('fade-l', w.scrollLeft > 2); };
    if (!w._edge) { w._edge = true; w.addEventListener('scroll', edge, { passive: true }); }
    edge();
  });
}
addEventListener('resize', () => chrome());
function render(keepScroll) {
  const main = $('#main'); const y = main.scrollTop;
  renderNav();
  const oldHero = $('#hero-grad'); if (oldHero) oldHero.remove();
  const content = $('#content');
  content.innerHTML = (VIEWS[ui.view] || VIEWS.dashboard)();
  // Animate in only when the screen changes, never on the re-render after a save.
  if (ui.view !== lastView) { content.classList.remove('enter'); void content.offsetWidth; content.classList.add('enter'); lastView = ui.view; clearTimeout(content._enterT); content._enterT = setTimeout(() => content.classList.remove('enter'), 450); }
  const slot = $('#hero-slot');
  if (slot) { if (oldHero) slot.replaceWith(oldHero); else { slot.id = 'hero-grad'; mountGradient(slot, 'hero'); } }
  else if (oldHero && oldHero._stop) oldHero._stop();
  main.scrollTop = keepScroll ? y : 0;
  chrome();
}
function go() { const h = location.hash.replace('#', ''); const first = NAV.flatMap(g => g[1]).map(n => n[0]).find(v => navAllowed(v)) || 'dashboard'; ui.view = VIEWS[h] && navAllowed(h) ? h : first; $('#app').classList.remove('nav-open'); closeSheet(); render(); }
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 2600); }
function commit(msg, logMsg) { if (logMsg) logIt(logMsg); save(); render(true); if (msg) toast(msg); }

/* ---------- sheets ---------- */
function openSheet(title, body, foot = '', wide = false) {
  const el = $('#sheet'); el.className = 'sheet' + (wide ? ' wide' : '');
  el.innerHTML = `<div class="sheet-head"><h2>${esc(title)}</h2><button class="btn icon sm" data-act="close" aria-label="Close">${ic('x')}</button></div><div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}`;
  requestAnimationFrame(() => { el.classList.add('on'); $('#scrim').classList.add('on'); });
}
function closeSheet() { const el = $('#sheet'); if (el) { el.classList.remove('on'); $('#scrim').classList.remove('on'); } }
const field = (label, html, full) => `<div class="field ${full ? 'full' : ''}"><label>${label}</label>${html}</div>`;
const inp = (id, val = '', type = 'text', extra = '') => `<input class="inp" id="${id}" type="${type}" value="${esc(val)}" ${extra}>`;
const sel = (id, opts, val, extra = '') => `<select class="inp" id="${id}" ${extra}>${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
const sw = (attrs, on) => `<label class="switch"><input type="checkbox" ${on ? 'checked' : ''} ${attrs}><i></i></label>`;
const seg = (key, opts, cur) => `<div class="seg" role="tablist">${opts.map(([v, l]) => `<button role="tab" aria-selected="${cur === v}" class="${cur === v ? 'on' : ''}" data-act="tab" data-key="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
const empOptions = () => active().map(e => [e.id, `${e.name} · ${e.dept}`]);
const head = (title, sub, actions = '') => `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
const tile = (label, v, sub, icon, tone, act = '') => `<${act ? 'button' : 'div'} class="tile${String(v) === '0' ? ' zero' : ''}" ${act}><span class="k"><span class="badge bg-${tone}">${ic(icon)}</span>${label}</span><span class="v">${v}</span><span class="s">${sub}</span></${act ? 'button' : 'div'}>`;
function copyText(text, okMsg) { const done = () => toast(okMsg); try { navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done)); } catch (e) { fallbackCopy(text, done); } }
function fallbackCopy(text, done) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Copy is blocked here. Select the table and copy it.'); } ta.remove(); }

const ACT = {};
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]'); if (!el) { if (!ev.target.closest('.search')) ($('#search-pop') || {}).hidden = true; return; }
  if (el.tagName === 'INPUT' && el.type === 'checkbox') return; // handled on change
  const fn = ACT[el.dataset.act]; if (fn) { fn(el.dataset, el, ev); }
});
document.addEventListener('change', ev => { const el = ev.target.closest('[data-chg]'); if (el && ACT[el.dataset.chg]) ACT[el.dataset.chg](el.dataset, el, ev); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { closeSheet(); ($('#search-pop') || {}).hidden = true; } });
ACT.close = () => closeSheet();
ACT.nav = () => $('#app').classList.toggle('nav-open');
ACT.tab = d => { ui.tab[d.key] = d.v; render(true); };
ACT.theme = () => { const root = document.documentElement; const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; root.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('rollcall-theme', root.dataset.theme); } catch (e) {} };
ACT.setq = (d, el) => { ui.q[d.key] = el.value; render(true); };
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'global-search') { const q = el.value.trim().toLowerCase(); const pop = $('#search-pop'); if (!q) { pop.hidden = true; return; } const hits = S.employees.filter(e => (e.name + e.dept + e.desig + e.code).toLowerCase().includes(q)).slice(0, 7); pop.hidden = false; pop.innerHTML = hits.length ? hits.map(e => `<button data-act="profile" data-id="${e.id}">${avatar(e)}<span><b>${esc(e.name)}</b><small>${esc(e.desig)} · ${esc(e.dept)}</small></span></button>`).join('') : `<div class="empty">No staff match “${esc(el.value)}”</div>`; }
  if (el.dataset.live) { ui.q[el.dataset.live] = el.value; clearTimeout(ui._t); ui._t = setTimeout(() => { const pos = el.selectionStart; render(true); const again = document.getElementById(el.id); if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} } }, 140); }
});
