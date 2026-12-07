/* Sample data. Everything here is example content so the product opens in a working state. */
const STORE_KEY = 'rollcall-v1';
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
let TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
let TODAY_S = ymd(TODAY);
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
/* "As of" time for today's live figures: the real clock during the working day, otherwise mid-afternoon. */
let NOW_MIN = (() => { const n = new Date(); const m = n.getHours() * 60 + n.getMinutes(); return m >= 600 && m <= 1140 ? m : 15 * 60 + 10; })();

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const SEED_PEOPLE = [
  // name, department, designation, category, monthly salary (or hourly rate), shift, campus
  ['Dr. Meenakshi Iyer', 'Administration', 'Principal', 'Teaching', 185000, 'gen', 'main'],
  ['Dr. Rajan Kulkarni', 'Computer Science', 'Professor & HOD', 'Teaching', 148000, 'gen', 'main'],
  ['Anita Deshmukh', 'Computer Science', 'Associate Professor', 'Teaching', 112000, 'gen', 'main'],
  ['Farhan Shaikh', 'Computer Science', 'Assistant Professor', 'Teaching', 78000, 'gen', 'main'],
  ['Sneha Patil', 'Computer Science', 'Assistant Professor', 'Teaching', 74000, 'gen', 'main'],
  ['Vikram Joshi', 'Computer Science', 'Lab Assistant', 'Non-teaching', 32000, 'gen', 'main'],
  ['Dr. Sunita Rao', 'Mathematics', 'Professor & HOD', 'Teaching', 142000, 'gen', 'main'],
  ['Imran Qureshi', 'Mathematics', 'Assistant Professor', 'Teaching', 76000, 'gen', 'main'],
  ['Pooja Nair', 'Mathematics', 'Assistant Professor', 'Teaching', 72000, 'gen', 'main'],
  ['Dr. Arvind Menon', 'Physics', 'Professor & HOD', 'Teaching', 145000, 'gen', 'sci'],
  ['Kavita Bhosale', 'Physics', 'Associate Professor', 'Teaching', 108000, 'gen', 'sci'],
  ['Rohit Sawant', 'Physics', 'Lab Assistant', 'Non-teaching', 30000, 'gen', 'sci'],
  ['Dr. Lata Pawar', 'Chemistry', 'Professor & HOD', 'Teaching', 141000, 'gen', 'sci'],
  ['Nikhil Gokhale', 'Chemistry', 'Assistant Professor', 'Teaching', 75000, 'gen', 'sci'],
  ['Shabana Ansari', 'Chemistry', 'Lab Assistant', 'Non-teaching', 31000, 'gen', 'sci'],
  ['Dr. Prakash Shetty', 'Commerce', 'Professor & HOD', 'Teaching', 139000, 'morn', 'main'],
  ['Neha Agarwal', 'Commerce', 'Assistant Professor', 'Teaching', 73000, 'morn', 'main'],
  ['Amit Tiwari', 'Commerce', 'Assistant Professor', 'Teaching', 71000, 'morn', 'main'],
  ['Deepa Fernandes', 'English', 'Associate Professor', 'Teaching', 104000, 'morn', 'main'],
  ['Yusuf Khan', 'English', 'Assistant Professor', 'Teaching', 70000, 'morn', 'main'],
  ['Gauri Kale', 'Computer Science', 'Visiting Faculty', 'Teaching', 900, 'open', 'main'],
  ['Sameer Dixit', 'Commerce', 'Visiting Faculty', 'Teaching', 850, 'open', 'main'],
  ['Madhuri Jadhav', 'Library', 'Librarian', 'Non-teaching', 58000, 'gen', 'main'],
  ['Kiran More', 'Library', 'Library Assistant', 'Non-teaching', 27000, 'gen', 'main'],
  ['Suresh Chavan', 'Administration', 'Registrar', 'Non-teaching', 96000, 'gen', 'main'],
  ['Priya Kamble', 'Administration', 'HR Officer', 'Non-teaching', 54000, 'gen', 'main'],
  ['Mahesh Gaikwad', 'Administration', 'Office Superintendent', 'Non-teaching', 46000, 'gen', 'main'],
  ['Rekha Salunkhe', 'Administration', 'Front Desk Clerk', 'Non-teaching', 24000, 'gen', 'main'],
  ['Ganesh Thorat', 'Accounts', 'Accounts Officer', 'Non-teaching', 62000, 'gen', 'main'],
  ['Asha Bansode', 'Accounts', 'Junior Accountant', 'Non-teaching', 34000, 'gen', 'main'],
  ['Milind Wagh', 'Examination Cell', 'Controller of Examinations', 'Non-teaching', 88000, 'gen', 'main'],
  ['Tejas Shinde', 'Examination Cell', 'Exam Clerk', 'Non-teaching', 26000, 'gen', 'main'],
  ['Harish Naik', 'IT Services', 'System Administrator', 'Non-teaching', 52000, 'gen', 'main'],
  ['Zoya Mirza', 'Hostel', 'Hostel Warden', 'Support', 38000, 'night', 'hostel'],
  ['Baban Lokhande', 'Security', 'Security Supervisor', 'Support', 26000, 'night', 'hostel'],
  ['Ramesh Yadav', 'Security', 'Security Guard', 'Support', 19000, 'night', 'main'],
  ['Santosh Mane', 'Security', 'Security Guard', 'Support', 19000, 'gen', 'main'],
  ['Lakshmi Pillai', 'Housekeeping', 'Housekeeping Supervisor', 'Support', 22000, 'morn', 'main'],
  ['Sunil Kadam', 'Housekeeping', 'Attendant', 'Support', 17000, 'morn', 'sci'],
  ['Mangal Gawade', 'Housekeeping', 'Attendant', 'Support', 17000, 'morn', 'main'],
  ['Dinesh Bhagat', 'Transport', 'Bus Driver', 'Support', 23000, 'morn', 'main'],
  ['Joseph D’Souza', 'Sports', 'Physical Director', 'Teaching', 68000, 'morn', 'hostel'],
];

function seedState() {
  const r = rng(20261207);
  const pick = a => a[Math.floor(r() * a.length)];
  const s = {
    v: 1,
    college: { name: 'Your College', short: 'YC', address: 'Campus address, City, State – PIN', phone: '', email: '', year: '2026–27' },
    campuses: [
      { id: 'main', name: 'Main Campus', geo: true, radius: 150, lat: null, lng: null },
      { id: 'sci', name: 'Science Block', geo: true, radius: 100, lat: null, lng: null },
      { id: 'hostel', name: 'Hostel & Sports Complex', geo: false, radius: 200, lat: null, lng: null },
    ],
    shifts: [
      { id: 'gen', name: 'General', start: '09:30', end: '17:30', color: 'b', note: 'Default for teaching and office staff' },
      { id: 'morn', name: 'Morning', start: '07:30', end: '14:30', color: 'o', note: 'Morning college and housekeeping' },
      { id: 'night', name: 'Night', start: '20:00', end: '06:00', color: 'p', note: 'Hostel and security' },
      { id: 'open', name: 'Open', start: '', end: '', color: 't', note: 'Flexible hours, paid per lecture hour' },
    ],
    leaveTypes: [
      { id: 'CL', name: 'Casual Leave', quota: 12, alloc: 'Every month 1', carry: 'Lapses at year end', paid: true, who: 'All staff' },
      { id: 'ML', name: 'Medical Leave', quota: 10, alloc: 'Every academic year 10', carry: 'Carry forward up to 20', paid: true, who: 'All staff' },
      { id: 'EL', name: 'Earned Leave', quota: 15, alloc: 'Every month 1.25', carry: 'Carry forward up to 40', paid: true, who: 'Non-teaching, Support' },
      { id: 'DL', name: 'Duty Leave', quota: 8, alloc: 'Every academic year 8', carry: 'Lapses at year end', paid: true, who: 'Teaching (exam duty, conferences)' },
      { id: 'VL', name: 'Vacation Leave', quota: 30, alloc: 'Summer and winter breaks', carry: 'Lapses at year end', paid: true, who: 'Teaching' },
      { id: 'CO', name: 'Comp Off', quota: 0, alloc: 'Earned on holiday duty', carry: 'Use within 60 days', paid: true, who: 'All staff' },
      { id: 'LWP', name: 'Leave Without Pay', quota: 0, alloc: 'On request', carry: 'Not applicable', paid: false, who: 'All staff' },
    ],
    holidays: [], employees: [], att: {}, requests: [], loans: [], runs: [], announcements: [], log: [], devices: [],
    rules: { fullHours: 7, halfHours: 4, grace: 10, lateAllowed: 3, latePenalty: 100, autoPunchOut: true, otForSupport: true },
    statutory: { pf: true, esi: true, pt: true, lwf: false, gratuity: true, tds: true },
    payslip: { autoRelease: false, showLoan: true, showLeave: true },
    roles: [],
    nextCode: 1001,
  };

  const y = TODAY.getFullYear();
  const H = (m, d, name, yy = y) => ({ date: `${yy}-${pad(m)}-${pad(d)}`, name, on: true });
  s.holidays = [H(1, 26, 'Republic Day'), H(3, 4, 'Holi'), H(3, 19, 'Gudi Padwa'), H(4, 14, 'Dr. Ambedkar Jayanti'), H(5, 1, 'Maharashtra Day'),
    H(8, 15, 'Independence Day'), H(9, 14, 'Ganesh Chaturthi'), H(10, 2, 'Gandhi Jayanti'), H(10, 20, 'Dussehra'), H(11, 8, 'Diwali – Laxmi Pujan'),
    H(11, 9, 'Diwali – Padwa'), H(11, 24, 'Guru Nanak Jayanti'), H(12, 25, 'Christmas'), H(1, 26, 'Republic Day', y + 1)];

  SEED_PEOPLE.forEach((p, i) => {
    const [name, dept, desig, cat, pay, shift, campus] = p;
    const code = s.nextCode++;
    const hourly = desig === 'Visiting Faculty';
    const first = name.replace(/^Dr\. /, '').split(' ')[0].toLowerCase().replace(/[^a-z]/g, '');
    s.employees.push({
      id: 'e' + code, code, name, dept, desig, cat, campus, shift,
      salaryType: hourly ? 'hourly' : 'monthly', salary: pay, payGroup: hourly ? 'Visiting' : cat === 'Support' ? 'Support Staff' : cat === 'Teaching' ? 'Teaching' : 'Non-teaching',
      doj: `${2009 + Math.floor(r() * 16)}-${pad(1 + Math.floor(r() * 12))}-${pad(1 + Math.floor(r() * 27))}`,
      phone: '98' + String(Math.floor(r() * 1e8)).padStart(8, '0'), email: `${first}@college.example`, gender: '',
      weekOff: shift === 'night' ? [3] : cat === 'Support' ? [0] : [0],
      face: r() > 0.14, card: r() > 0.1 ? ('04:' + [0, 0, 0].map(() => pad(Math.floor(r() * 99))).join(':')).toUpperCase() : '',
      method: 'device', perms: { mobile: cat !== 'Support' && r() > 0.4, geo: r() > 0.6, autoOut: r() > 0.5 },
      pf: !hourly, esi: !hourly && pay <= 21000, status: 'active',
    });
    // Example salary accounts (made-up numbers) for most staff, so the bank transfer list has something to show.
    if (i % 7 !== 3) { const B = [['State Bank of India', 'SBIN'], ['Bank of Maharashtra', 'MAHB'], ['HDFC Bank', 'HDFC']][i % 3]; s.employees[s.employees.length - 1].bank = { acct: String(30000000000 + code * 7919), ifsc: `${B[1]}0${String(1000 + i * 37).padStart(6, '0')}`, bank: B[0], branch: 'Example branch' }; }
  });

  // Attendance from the 1st of two months ago up to today.
  const start = new Date(TODAY.getFullYear(), TODAY.getMonth() - 2, 1);
  const hol = new Set(s.holidays.map(h => h.date));
  for (let d = new Date(start); d <= TODAY; d = addDays(d, 1)) {
    const ds = ymd(d), isToday = ds === TODAY_S, day = {};
    s.employees.forEach(e => {
      if (e.weekOff.includes(d.getDay()) || hol.has(ds)) return;
      const sh = s.shifts.find(x => x.id === e.shift);
      const x = r();
      if (e.salaryType === 'hourly') { if (r() < 0.55) { const st = 600 + Math.floor(r() * 4) * 60; day[e.id] = { in: fromMin(st), out: isToday && st + 120 > NOW_MIN ? '' : fromMin(st + 120 + Math.floor(r() * 2) * 60), brk: 0, src: 'card' }; } return; }
      if (x < 0.045) return; // absent
      if (x < 0.085) { day[e.id] = { leave: pick(e.cat === 'Teaching' ? ['CL', 'CL', 'ML', 'DL'] : ['CL', 'CL', 'ML', 'EL']) }; return; }
      const st = toMin(sh.start), en = toMin(sh.end) + (sh.id === 'night' ? 1440 : 0);
      const late = r() < 0.13;
      const tin = st + (late ? 12 + Math.floor(r() * 35) : -14 + Math.floor(r() * 22));
      let tout = en + Math.floor(r() * 35) - 6; const half = r() < 0.04; if (half) tout = tin + 250 + Math.floor(r() * 40);
      const rec = { in: fromMin(tin), out: fromMin(tout), brk: 25 + Math.floor(r() * 30), src: r() < 0.62 ? 'face' : r() < 0.85 ? 'card' : 'mobile' };
      if (isToday) {
        if (sh.id === 'night') { rec.out = ''; rec.in = fromMin(tin); rec.prevNight = true; }
        else if (tin > NOW_MIN || r() < 0.08) return;
        else if (tout > NOW_MIN) { rec.out = ''; rec.brk = Math.min(rec.brk, Math.max(0, NOW_MIN - tin - 120)); if (r() < 0.08) rec.onBreak = true; }
      }
      day[e.id] = rec;
    });
    s.att[ds] = day;
  }

  const E = i => s.employees[i];
  const D = n => ymd(addDays(TODAY, n));
  s.requests = [
    { id: 'r1', kind: 'leave', emp: E(4).id, type: 'CL', from: D(2), to: D(3), reason: 'Family function in Nashik', status: 'pending', on: D(-1) },
    { id: 'r2', kind: 'leave', emp: E(10).id, type: 'DL', from: D(5), to: D(7), reason: 'Paper presentation at national physics conference', status: 'pending', on: D(-1) },
    { id: 'r3', kind: 'regularise', emp: E(29).id, date: D(-2), in: '09:35', out: '17:40', reason: 'Card not read at the gate reader', status: 'pending', on: D(-1) },
    { id: 'r4', kind: 'leave', emp: E(23).id, type: 'ML', from: D(1), to: D(1), reason: 'Dental appointment', status: 'pending', on: D(0) },
    { id: 'r5', kind: 'advance', emp: E(38).id, amount: 8000, reason: 'School fees', status: 'pending', on: D(0) },
    { id: 'r6', kind: 'leave', emp: E(7).id, type: 'CL', from: D(-6), to: D(-6), reason: 'Personal work', status: 'approved', on: D(-9) },
    { id: 'r7', kind: 'leave', emp: E(31).id, type: 'EL', from: D(-12), to: D(-10), reason: 'Travel to hometown', status: 'approved', on: D(-16) },
    { id: 'r8', kind: 'leave', emp: E(17).id, type: 'CL', from: D(-4), to: D(-4), reason: 'Not specified', status: 'rejected', on: D(-6) },
  ];
  s.loans = [
    { id: 'l1', emp: E(26).id, name: 'Personal loan', type: 'Loan', amount: 120000, emi: 10000, paid: 40000, date: D(-130) },
    { id: 'l2', emp: E(35).id, name: 'Festival advance', type: 'Advance', amount: 15000, emi: 5000, paid: 5000, date: D(-35) },
    { id: 'l3', emp: E(14).id, name: 'Medical loan', type: 'Loan', amount: 60000, emi: 6000, paid: 18000, date: D(-95) },
    { id: 'l4', emp: E(39).id, name: 'Salary advance', type: 'Advance', amount: 6000, emi: 3000, paid: 0, date: D(-8) },
  ];
  s.announcements = [
    { id: 'a1', title: 'Semester-end examination duty chart published', body: 'Invigilation duties for the semester-end theory examinations are now available with the Examination Cell. Please collect your duty slip by Friday.', cat: 'Exam', audience: 'Teaching', status: 'Published', on: D(-1) },
    { id: 'a2', title: 'Staff ID cards: collect new RFID cards', body: 'New RFID-enabled ID cards are ready at the administrative office. Old cards stop working at the gate readers from the 1st of next month.', cat: 'General', audience: 'All staff', status: 'Published', on: D(-3) },
    { id: 'a3', title: 'Annual sports day volunteers', body: 'Faculty volunteers are needed for track events. Share your availability with the Physical Director.', cat: 'Event', audience: 'All staff', status: 'Draft', on: D(-5) },
    { id: 'a4', title: 'Water supply shutdown on Sunday', body: 'Maintenance work on the main line. Hostel wardens please inform residents.', cat: 'Emergency', audience: 'Hostel', status: 'Published', on: D(-8) },
  ];
  s.devices = [
    { id: 'd1', name: 'Main Gate', kind: 'Face + RFID terminal', campus: 'main', online: true, sync: 2, pending: 0 },
    { id: 'd2', name: 'Staff Room, Block A', kind: 'Face + RFID terminal', campus: 'main', online: true, sync: 1, pending: 0 },
    { id: 'd3', name: 'Science Block Lobby', kind: 'Face + RFID terminal', campus: 'sci', online: true, sync: 4, pending: 0 },
    { id: 'd4', name: 'Hostel Office', kind: 'RFID card reader', campus: 'hostel', online: false, sync: 96, pending: 14 },
  ];
  const mods = ['Employees', 'Attendance', 'Shifts & roster', 'Leave & holidays', 'Approvals', 'Payroll', 'Loans & advances', 'Reports', 'ID cards & devices', 'Announcements', 'Settings'];
  const mk = fn => Object.fromEntries(mods.map(m => [m, fn(m)]));
  s.modules = mods;
  s.roles = [
    { id: 'principal', name: 'Principal', users: 1, p: mk(() => 'vcea') },
    { id: 'hr', name: 'HR Administrator', users: 2, p: mk(m => m === 'Settings' ? 've' : 'vcea') },
    { id: 'accounts', name: 'Accounts Officer', users: 2, p: mk(m => ['Payroll', 'Loans & advances', 'Reports'].includes(m) ? 'vcea' : ['Employees', 'Attendance'].includes(m) ? 'v' : '') },
    { id: 'hod', name: 'Head of Department', users: 6, p: mk(m => m === 'Approvals' ? 'va' : ['Employees', 'Attendance', 'Leave & holidays', 'Reports', 'Shifts & roster', 'Announcements'].includes(m) ? 'v' : '') },
    { id: 'staff', name: 'Staff (self-service)', users: 31, p: mk(m => ['Attendance', 'Leave & holidays', 'Announcements'].includes(m) ? 'v' : '') },
  ];
  s.log = [
    { t: Date.now() - 3600e3 * 2, who: 'Priya Kamble', what: 'Approved casual leave for Imran Qureshi' },
    { t: Date.now() - 3600e3 * 5, who: 'Ganesh Thorat', what: 'Finalized payroll for the previous month' },
    { t: Date.now() - 3600e3 * 26, who: 'Priya Kamble', what: 'Published announcement “Staff ID cards: collect new RFID cards”' },
    { t: Date.now() - 3600e3 * 30, who: 'Harish Naik', what: 'Registered RFID card for Tejas Shinde' },
    { t: Date.now() - 3600e3 * 50, who: 'System', what: 'Hostel Office reader went offline; 14 punches held on the device' },
  ];
  return s;
}
