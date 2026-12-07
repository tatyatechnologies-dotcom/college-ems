import type { CSSProperties, ReactNode } from 'react';

/*
  type: software (site-kind software, page type software)
  deal: hero centred, nav nav-mega (nav-cards re-dealt: Rollcall is one product), close close-type,
        footer footer-statement, rhythm surface-pairs (#hosting), buttons arrow, mark initial,
        palette mint-pink-accounts, type instrument, radius soft, lit ground sage,
        effect gradient-mesh (the hero frame), card grounds painterly-landscape (#punches),
        CSS grounds bg-mist (#dashboard), bg-band (#punches)
  moments: counter-rolls in #payroll (the four statutory figures roll once), iris-opens in #hosting (the
           surface band opens through a disc: the page turns from the product to where it runs)
*/

const css = (v: Record<string, string | number>) => v as CSSProperties;

const Arrow = () => (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path className="m-arrow__stem" d="M1 6h8" /><path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" /></svg>
);
const Chev = () => (
  <svg className="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Tick = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg>
);

/* the product's own glyphs, drawn as its sidebar draws them */
const ICONS: Record<string, string> = {
  home: 'M3 7.5 8 3.5l5 4V13H3z M6.5 13V9.5h3V13',
  people: 'M6 7.5a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z M1.8 13.2c.5-2.2 2.2-3.4 4.2-3.4s3.7 1.2 4.2 3.4 M11 3.2a2.2 2.2 0 0 1 0 4.2 M12.2 9.9c1 .5 1.7 1.6 2 3.1',
  clock: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z M8 5v3.2l2.2 1.4',
  swap: 'M3 5.5h9.5l-2.5-2.5 M13 10.5H3.5L6 13',
  leaf: 'M3 13c0-6 4-9.5 10-10-.3 6-3.6 10-10 10z M3 13l5-5',
  check: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z M5.4 8.2l1.8 1.8 3.4-3.6',
  rupee: 'M4.5 3h7 M4.5 5.8h7 M4.5 3h2.2a2.8 2.8 0 0 1 0 5.6H4.5l5.2 4.9',
  bank: 'M2.5 6 8 3l5.5 3 M3.5 6.5v5 M6.5 6.5v5 M9.5 6.5v5 M12.5 6.5v5 M2.5 13h11',
  card: 'M2.5 4h11v8h-11z M5.5 7.3a1.2 1.2 0 1 0 0-.1 M4 10.3c.4-.9 1-1.3 1.5-1.3s1.1.4 1.5 1.3 M9 7h3 M9 9.5h2.5',
  warn: 'M8 2.5 14 13H2z M8 6.5v3 M8 11.3v.2',
  pause: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z M6.5 6v4 M9.5 6v4',
  cap: 'M1.8 6.5 8 3.5l6.2 3L8 9.5z M4.5 7.8v3c1 1 2.2 1.5 3.5 1.5s2.5-.5 3.5-1.5v-3 M14.2 6.5V10',
  search: 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z m3.2-1.3 3.3 3.3',
};
const Ico = ({ n, className = 'rc-ico' }: { n: string; className?: string }) => (
  <svg className={className} viewBox="0 0 16 16" aria-hidden="true"><path d={ICONS[n]} /></svg>
);

/* ---------------------------------------------------------------- the muster roll (hero window) */
const DAYS = Array.from({ length: 30 }, (_, i) => i + 1);           // November 2026; the 1st is a Sunday
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const HOLIDAYS = new Set([9, 24]);                                    // Diwali Padwa, Guru Nanak Jayanti
const MUSTER: [string, Record<number, string>][] = [
  ['Dr. Meenakshi Iyer', {}],
  ['Dr. Rajan Kulkarni', { 16: 'L', 17: 'L' }],
  ['Anita Deshmukh', { 20: 'HD' }],
  ['Farhan Shaikh', { 3: 'L' }],
  ['Sneha Patil', { 11: 'L', 26: 'A' }],
  ['Vikram Joshi', { 27: 'L' }],
  ['Madhuri Jadhav', { 4: 'L', 5: 'L', 6: 'L' }],
  ['Ganesh Thorat', { 12: 'HD', 19: 'A' }],
  ['Zoya Mirza', { 13: 'L' }],
  ['Lakshmi Pillai', { 18: 'L' }],
];
const dayCls = (d: number) => [d >= 8 ? 'rc-d8' : '', d >= 15 ? 'rc-d15' : ''].join(' ').trim() || undefined;
const codeOf = (d: number, ex: Record<number, string>) => ((d - 1) % 7 === 0 ? 'WO' : HOLIDAYS.has(d) ? 'H' : ex[d] || 'P');

function MusterRoll() {
  return (
    <div className="ly-piece rc-win rc-ui" data-visual="" aria-hidden="true">
      <div className="rc-win__bar">
        <span className="rc-dots"><i /><i /><i /></span>
        <span>Attendance <span className="rc-hide-s">/</span> <b>Muster roll</b></span>
        <span className="rc-sp" />
        <span className="rc-hide-s">Teaching, non-teaching and support</span>
        <span className="rc-sel">November 2026</span>
      </div>
      <div className="rc-mr__legend">
        <span><i className="rc-c-P" />Present</span><span><i className="rc-c-L" />Leave</span><span><i className="rc-c-HD" />Half day</span>
        <span><i className="rc-c-A" />Absent</span><span className="rc-hide-s"><i className="rc-c-H" />Holiday</span><span className="rc-hide-s"><i className="rc-c-WO" />Week off</span>
      </div>
      <div className="rc-mr">
        <div className="rc-mr__head">
          <span className="rc-mr__name">Staff</span>
          {DAYS.map(d => <span key={d} className={dayCls(d)}>{d}<small>{DOW[(d - 1) % 7]}</small></span>)}
          <span className="rc-mr__tot">P</span>
        </div>
        {MUSTER.map(([name, ex]) => {
          const codes = DAYS.map(d => codeOf(d, ex));
          return (
            <div key={name}>
              <span className="rc-mr__name">{name}</span>
              {codes.map((c, i) => <span key={i} className={dayCls(i + 1)}><i className={`rc-c-${c}`}>{c}</i></span>)}
              <span className="rc-mr__tot">{codes.filter(c => c === 'P').length}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- the dashboard (app-frame) */
const TILES: [string, string, string, string, string][] = [
  ['Total staff', '42', '20 teaching', 'people', 'b'],
  ['Working now', '27', '29 checked in today', 'check', 'g'],
  ['On break', '2', 'Stepped out', 'pause', 'o'],
  ['On leave', '3', 'Approved for today', 'leaf', 't'],
  ['Not in yet', '10', '4 came in late', 'warn', 'r'],
];
const TODAY: [string, string, string, string, string, string, string][] = [
  ['RK', '2', 'Dr. Rajan Kulkarni', 'Professor & HOD', '9:18 AM', '', 'Present'],
  ['LP', '4', 'Lakshmi Pillai', 'Housekeeping Supervisor', '7:24 AM', '2:31 PM', 'Present'],
  ['AD', '1', 'Anita Deshmukh', 'Associate Professor', '9:24 AM', '', 'Present'],
  ['FS', '3', 'Farhan Shaikh', 'Assistant Professor', '9:31 AM', '', 'Present'],
  ['KB', '6', 'Kavita Bhosale', 'Associate Professor', '9:47 AM', '', 'Late'],
  ['GT', '5', 'Ganesh Thorat', 'Accounts Officer', '9:52 AM', '', 'Late'],
  ['DF', '4', 'Deepa Fernandes', 'Associate Professor', '', '', 'On leave'],
  ['RS', '2', 'Rekha Salunkhe', 'Front Desk Clerk', '', '', 'Not in yet'],
];
const PILL: Record<string, string> = { Present: 'g', Late: 'o', 'On leave': 't', 'Not in yet': 'n' };
const WAITING: [string, string, string, string, string][] = [
  ['SP', '1', 'Sneha Patil', 'Casual Leave · 9 Dec to 10 Dec (2d)', '“Family function in Nashik”'],
  ['KB', '6', 'Kavita Bhosale', 'Duty Leave · 12 Dec to 14 Dec (3d)', '“Paper presentation at national physics conference”'],
  ['AB', '3', 'Asha Bansode', 'Fix attendance · 5 Dec · 9:35 AM to 5:40 PM', '“Card not read at the gate reader”'],
  ['SK', '5', 'Sunil Kadam', 'Salary advance · ₹8,000', '“School fees”'],
];

function Dashboard() {
  return (
    <div className="ui app fill rc-dash rc-ui" data-visual="" role="img"
      aria-label="The Rollcall dashboard on Monday 7 December: 42 staff, 27 working now, 2 on a break, 3 on leave and 10 not in yet, today’s punches with Present and Late marks, and four requests waiting for approval">
      <aside className="rc-pane rc-pane--side" aria-hidden="true"><div className="ui ui-rcside rc-side rc-ui">
        <div className="rc-brand"><span className="rc-brand__mark"><svg viewBox="0 0 16 16"><path d={ICONS.cap} /></svg></span><b>Rollcall</b><small>Your College</small></div>
        <span className="rc-nav is-on"><Ico n="home" />Dashboard</span>
        <span className="rc-side__label">People</span>
        <span className="rc-nav"><Ico n="people" />Employees</span>
        <span className="rc-nav"><Ico n="clock" />Attendance</span>
        <span className="rc-nav"><Ico n="swap" />Shifts &amp; Roster</span>
        <span className="rc-nav"><Ico n="leaf" />Leave &amp; Holidays</span>
        <span className="rc-nav"><Ico n="check" />Approvals<em>5</em></span>
        <span className="rc-side__label">Pay</span>
        <span className="rc-nav"><Ico n="rupee" />Payroll</span>
        <span className="rc-nav"><Ico n="bank" />Loans &amp; Advances</span>
        <span className="rc-side__label">Campus</span>
        <span className="rc-nav"><Ico n="card" />ID Cards &amp; Devices</span>
      </div></aside>
      <div className="rc-pane" aria-hidden="true"><div className="ui ui-rcmain rc-main rc-ui">
        <div className="rc-top"><span className="rc-chipd">Mon 7 Dec · as of 3:10 PM</span><span className="rc-search"><Ico n="search" />Search staff</span></div>
        <div className="rc-hello">
          <div><b>Good afternoon</b><span className="rc-hello__date">Your College · Monday, 7 December 2026</span><span className="rc-hello__line">29 of 42 staff have punched in · 5 requests waiting</span></div>
          <div className="rc-acts"><span className="rc-btn">Staff app</span><span className="rc-btn is-primary">Add employee</span></div>
        </div>
        <div className="rc-tiles">
          {TILES.map(([k, v, s, ic, tone]) => (
            <div className="rc-tile" key={k}>
              <span className="rc-tile__k"><span className={`rc-badge rc-badge--${tone}`}><Ico n={ic} /></span>{k}</span>
              <span className="rc-tile__v">{v}</span>
              <span className="rc-tile__s">{s}</span>
            </div>
          ))}
        </div>
        <div className="rc-cols">
          <div className="rc-card">
            <div className="rc-card__head"><b>Today’s attendance</b><span className="rc-seg"><span className="is-on">All</span><span>Teaching</span><span>Non-teaching</span><span>Support</span></span></div>
            <table className="rc-t">
              <thead><tr><th>Employee</th><th className="rc-hide-s">In</th><th className="rc-hide-s">Out</th><th>Status</th></tr></thead>
              <tbody>
                {TODAY.map(([ini, c, name, desig, tin, tout, st]) => (
                  <tr key={name}>
                    <td><span className="rc-person"><span className="rc-av" data-c={c}>{ini}</span><span><b>{name}</b><small>{desig}</small></span></span></td>
                    <td className="rc-hide-s">{tin || '–'}</td><td className="rc-hide-s">{tout || '–'}</td>
                    <td><span className={`rc-pill rc-pill--${PILL[st]}`}>{st}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rc-card rc-card--req">
            <div className="rc-card__head"><b>Waiting for you</b><span className="rc-sp" /><span>All 5</span></div>
            {WAITING.map(([ini, c, name, what, why]) => (
              <div className="rc-req" key={name}>
                <span className="rc-av" data-c={c}>{ini}</span>
                <span className="rc-req__mid"><b>{name}</b><span>{what}</span><span>{why}</span></span>
                <span className="rc-sbtn rc-sbtn--no">Decline</span><span className="rc-sbtn rc-sbtn--ok">Approve</span>
              </div>
            ))}
          </div>
        </div>
      </div></div>
    </div>
  );
}

/* ---------------------------------------------------------------- kit fragments, rewritten to Rollcall */
const RollcallMark = () => (
  <svg className="ui-brand" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS.cap} /></svg>
);
type Row = [string, number, string, string, string, string, string?];
function WinRows({ rows }: { rows: Row[] }) {
  return (
    <ul className="ui-win__rows">
      {rows.map(([ini, tone, who, sub, st, age, cls]) => (
        <li className="ui-win__row" data-row="" key={who}>
          <span className="ui-avatar" data-tone={tone}>{ini}</span><span className="ui-win__who">{who}</span><span className="ui-win__sub">{sub}</span>
          <span className={`ui-win__st${cls ? ` ${cls}` : ''}`} data-st="">{st}</span><span className="ui-win__age">{age}</span>
        </li>
      ))}
    </ul>
  );
}

const DIAGRAM_PUNCHES = JSON.stringify({
  layout: 'fanin',
  alt: 'Punches from the main gate, the science block, the hostel office and any other reader with a device key flow into Rollcall and onto the daily log.',
  sources: [
    { label: 'Main Gate', icon: 'ui:scan-face', sub: 'Face + RFID' },
    { label: 'Science Block', icon: 'ui:scan-face', sub: 'Face + RFID' },
    { label: 'Hostel Office', icon: 'ui:credit-card', sub: 'RFID card' },
    { label: 'Other reader', icon: 'ui:key-round', sub: 'Device key' },
  ],
  target: { label: 'Rollcall', icon: 'ui:server' },
  then: { label: 'Daily log', icon: 'ui:list-checks', meta: '29 in' },
  motion: { pulse: 'none' },
});
const DIAGRAM_HOSTING = JSON.stringify({
  layout: 'hub',
  alt: 'The Rollcall server runs on Node.js and connects its SQLite file, the face and RFID terminals, the staff phone app, the browsers of the office, the IFSC lookup and an optional AI endpoint.',
  center: { label: 'Rollcall', icon: 'nodejs' },
  spokes: [
    { label: 'SQLite', icon: 'sqlite' },
    { label: 'Terminals', icon: 'ui:scan-face' },
    { label: 'Staff app', icon: 'ui:smartphone' },
    { label: 'Browsers', icon: 'ui:monitor' },
    { label: 'IFSC lookup', icon: 'ui:landmark' },
    { label: 'AI endpoint', icon: 'openai' },
  ],
});
const Diagram = ({ spec, still }: { spec: string; still?: boolean }) => (
  <div className="dg" data-diagram="" {...(still ? { 'data-dg-still': '' } : {})}>
    <script type="application/json" dangerouslySetInnerHTML={{ __html: spec }} />
  </div>
);

/* the lit card grounds of #punches: one painted panel, the rest on the sage palette (cards.md, Grounds) */
const PAINT = { palette: '{"bg":"#a3b0b6","accent":"#c49a6c"}', params: '{"blur":1,"brush":0.35,"slope":0,"hillY":0.3,"horizon":0.62,"calm":0.2,"calmX":0.5,"calmY":0.9,"drift":0}' };
const SAGE = { palette: '{"bg":"#cdd6c6","surface":"#dce3d6","ink":"#262d24","accent":"#6c8e63"}', params: '{"blur":1,"brush":0.3,"slope":0,"hillY":0.3,"horizon":0.6,"calm":0.2,"calmX":0.5,"calmY":0.9,"drift":0}' };

function Section({ id, className = '', style, label, children, moment, momentOpts }: { id: string; className?: string; style?: CSSProperties; label: string; children: ReactNode; moment?: string; momentOpts?: string }) {
  return <section className={className || undefined} id={id} style={style} aria-labelledby={label} data-moment={moment} data-moment-opts={momentOpts}>{children}</section>;
}

export default function Home() {
  return (
    <>
      {/* NAV: nav-mega */}
      <header className="nav">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">Skip to content</a>
          <a className="nav__logo" href="#top"><span className="mark mark--initial" aria-hidden="true">R</span>Rollcall</a>
          <nav className="nav__links" aria-label="Main">
            <div className="nav__item">
              <a className="nav__link" href="#dashboard">Product <Chev /></a>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-3">
                    <p className="t-label">Attendance</p>
                    <a href="#dashboard">Dashboard<span>Today’s staff on one screen</span></a>
                    <a href="#punches">Punches<span>Face, RFID and the phone app</span></a>
                    <a href="#leave">Leave<span>Quotas and approvals</span></a>
                  </div>
                  <div className="menu-col span-3">
                    <p className="t-label">Pay and office</p>
                    <a href="#payroll">Payroll<span>PF, ESI, PT and TDS</span></a>
                    <a href="#office">Roles<span>Principal, HR, HOD and staff</span></a>
                    <a href="#hosting">Self-hosting<span>One Node server and SQLite</span></a>
                  </div>
                  <a className="menu-card span-3 start-10" href="#office">
                    <div className="panel">
                      <div className="stage stage--fade-br">
                        <div className="at-corner" style={css({ '--ax': '24px', '--ay': '24px' })} data-ui-still="">
                          <div className="ui ui-doc" data-ui="doc">
                            <article className="ui-doc__page">
                              <div className="ui-doc__label">Announcement · Write with AI</div>
                              <div className="ui-doc__title">College closed on 25 December</div>
                              <div className="ui-doc__text">The college is closed on Friday, 25 December for <mark className="ui-doc__mark is-on">Christmas</mark>. Hostel and security staff keep their night shift.</div>
                            </article>
                            <aside className="ui-doc__note ui-panel is-on" aria-live="polite">
                              <div className="ui-doc__kind"><span className="ui-doc__dot" /><span data-doc-kind="">Holiday</span></div>
                              <div className="ui-doc__msg" data-doc-msg="">From the holiday calendar.</div>
                              <div className="ui-doc__where" data-doc-where="">Leave &amp; Holidays</div>
                            </aside>
                          </div>
                        </div>
                      </div>
                    </div>
                    <span className="t-card">Write with AI</span>
                    <span className="t-small muted">Drafts letters and announcements</span>
                  </a>
                </div>
              </div>
            </div>
            <div className="nav__item"><a className="nav__link" href="#payroll">Payroll</a></div>
            <div className="nav__item"><a className="nav__link" href="#hosting">Hosting</a></div>
            <div className="nav__item"><a className="nav__link" href="#leave">Leave</a></div>
          </nav>
          <div className="nav__actions">
            <a className="btn btn--primary" href="/app">Open the app<Arrow /></a>
          </div>
          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* HERO: centred, the muster roll in the lit frame (the page's one effect: gradient-mesh) */}
        <section className="hero hero--centred" data-enter="" aria-labelledby="hero-h">
          <div className="wrap"><div className="hero-text">
            <div className="hero__c">
              <a className="pill" href="#hosting"><span>Self-hosted</span><span className="muted">See what it needs</span></a>
              <h1 id="hero-h">College staff attendance and payroll</h1>
              <p className="hero__lead">Face and RFID punches become the muster roll, leave balances and payslips with PF at 12%, ESI, PT and TDS.</p>
              <div className="btn-row"><a className="btn btn--primary" href="/app">Open the app<Arrow /></a><a className="btn btn--secondary" href="#dashboard">See the dashboard</a></div>
            </div>
            <div className="hero__window" data-fx="gradient-mesh" data-fx-seed="11"
              data-fx-palette='{"bg":"#cdd6c6","surface":"#dce3d6","ink":"#262d24","accent":"#6c8e63"}'
              role="img" aria-label="The muster roll for November 2026: a row for each member of staff and a mark for every day, Present, Leave, Half day, Absent, Holiday or Week off">
              <MusterRoll />
            </div>
          </div></div>
        </section>

        {/* APP-FRAME: the dashboard, as the real app draws it */}
        <Section id="dashboard" className="bg-mist" label="dashboard-h">
          <div className="wrap">
            <div className="grid">
              <h2 id="dashboard-h" className="span-5">Today’s staff on one screen</h2>
              <div className="span-6 start-7 stack-4">
                <p className="t-lead">The dashboard counts who is working, on a break, on leave or not in yet, lists the day’s punches and holds the requests waiting for you.</p>
                <p><a className="link" href="#punches">See where punches come from</a></p>
              </div>
            </div>
            <Dashboard />
          </div>
        </Section>

        {/* FEATURES-2X2: punches, two screens */}
        <Section id="punches" className="g2 bg-band" label="punches-h">
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <h2 id="punches-h">Attendance from every terminal and phone. <span className="muted">First punch in, last punch out.</span></h2>
              </div>
              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>Takes punches from face terminals</h3>
                  <p>ZKTeco and eSSL terminals push each punch over ADMS, matched by staff code.</p>
                  <div className="panel" data-fx="painterly-landscape" data-fx-seed="21" data-fx-palette={PAINT.palette} data-fx-params={PAINT.params} style={css({ '--calm-k': '0%' })}>
                    <div className="stage">
                      <div className="at-rise fit" style={css({ '--ax': '32px', '--ay': 'calc(100% - 248px)', '--ay-sm': 'calc(100% - 224px)', '--fit-max': '380px' })} data-ui-loop="">
                        <div className="ui ui-notify" data-ui="notify">
                          <ul className="ui-notify__list" data-notify-list="">
                            <li className="ui-note"><span className="ui-avatar ui-note__av" data-tone="1">AD</span><span className="ui-note__text"><span className="ui-note__title">Anita Deshmukh punched in<time>now</time></span><span className="ui-note__body">Main Gate · Face · 9:24 AM</span></span></li>
                            <li className="ui-note"><span className="ui-avatar ui-note__av" data-tone="4">KB</span><span className="ui-note__text"><span className="ui-note__title">Kavita Bhosale punched in<time>2m</time></span><span className="ui-note__body">Science Block Lobby · Face · late</span></span></li>
                            <li className="ui-note"><span className="ui-note__ico"><svg className="ui-icon" viewBox="0 0 16 16"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" /></svg></span><span className="ui-note__text"><span className="ui-note__title">29 of 42 checked in<time>5m</time></span><span className="ui-note__body">27 working now, 2 on a break</span></span></li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
                <article className="card card--row card--open span-6">
                  <h3>Checks staff phones against the geofence</h3>
                  <p>Staff punch from the phone app inside each campus radius.</p>
                  <div className="panel" data-fx="painterly-landscape" data-fx-seed="22" data-fx-palette={SAGE.palette} data-fx-params={SAGE.params} style={css({ '--calm-k': '0%' })}>
                    <div className="stage stage--fade-b">
                      <div className="at-right to-edge" style={css({ '--ax': '32px', '--ay': '56px' })}>
                        <div className="ui ui-panel ui-toggles" data-ui="toggles">
                          <div className="ui-head">
                            <svg className="ui-icon ui-toggles__ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s-4.5-4-4.5-7.5a4.5 4.5 0 0 1 9 0C12.5 10 8 14 8 14z" /><circle cx="8" cy="6.5" r="1.6" /></svg>
                            <div className="ui-title">Phone punching</div>
                            <span className="ui-spacer" />
                            <div className="ui-meta" data-tg-count="">4 of 5 on</div>
                          </div>
                          <ul className="ui-toggles__list">
                            <li className="ui-tg"><span className="ui-tg__text"><span className="ui-tg__label">Main Campus</span><span className="ui-tg__sub">Geofence 150 m</span></span><button className="ui-switch is-on" type="button" role="switch" aria-checked="true" aria-label="Main Campus geofence" tabIndex={-1}><i /></button></li>
                            <li className="ui-tg"><span className="ui-tg__text"><span className="ui-tg__label">Science Block</span><span className="ui-tg__sub">Geofence 100 m</span></span><button className="ui-switch is-on" type="button" role="switch" aria-checked="true" aria-label="Science Block geofence" tabIndex={-1}><i /></button></li>
                            <li className="ui-tg"><span className="ui-tg__text"><span className="ui-tg__label">Hostel &amp; Sports Complex</span><span className="ui-tg__sub">No geofence</span></span><button className="ui-switch" type="button" role="switch" aria-checked="false" aria-label="Hostel and Sports Complex geofence" tabIndex={-1}><i /></button></li>
                            <li className="ui-tg"><span className="ui-tg__text"><span className="ui-tg__label">Auto punch-out</span><span className="ui-tg__sub">At the end of each shift</span></span><button className="ui-switch is-on" type="button" role="switch" aria-checked="true" aria-label="Auto punch-out" tabIndex={-1}><i /></button></li>
                            <li className="ui-tg"><span className="ui-tg__text"><span className="ui-tg__label">Punch from the phone</span><span className="ui-tg__sub">Staff with the app switched on</span></span><button className="ui-switch is-on" type="button" role="switch" aria-checked="true" aria-label="Punch from the phone" tabIndex={-1}><i /></button></li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
            <div className="grid">
              <article className="card card--row card--open span-6 rc-nophone">
                <h3>Runs day and night staff shifts</h3>
                <p>Day, morning and night shifts, week offs and the holiday calendar decide who is due in each day.</p>
                <div className="panel" data-fx="painterly-landscape" data-fx-seed="23" data-fx-palette={SAGE.palette} data-fx-params={SAGE.params} style={css({ '--calm-k': '0%' })}>
                    <div className="stage">
                      <div className="at-corner fit" style={css({ '--ax': '24px', '--ay': '28px', '--fit-max': '456px' })}>
                        <div className="ui ui-panel ui-win" data-ui="window" data-ui-opts='{"compact":true}' data-open="Not in yet" data-work="Punching in" data-done="Present">
                          <div className="ui-win__bar">
                            <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
                            <span className="ui-win__crumb"><RollcallMark />Attendance <i>/</i> <b>Daily log</b></span>
                            <span className="ui-spacer" />
                            <span className="ui-win__search" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg><span className="ui-win__ph">Search</span><span className="ui-kbd">/</span></span>
                          </div>
                          <div className="ui-win__body">
                            <nav className="ui-win__side" aria-hidden="true">
                              <span className="ui-win__nav is-on">Everyone<em>42</em></span>
                              <span className="ui-win__nav">Checked in<em>29</em></span>
                              <span className="ui-win__nav">Not in yet<em>10</em></span>
                              <span className="ui-win__nav">On leave<em>3</em></span>
                              <span className="ui-win__label">Shifts</span>
                              <span className="ui-win__nav"><span className="ui-win__hash">#</span>General</span>
                              <span className="ui-win__nav"><span className="ui-win__hash">#</span>Night</span>
                            </nav>
                            <div className="ui-win__main">
                              <div className="ui-win__cols" aria-hidden="true"><span>Staff</span><span>Shift</span><span>Status</span><span>In</span></div>
                              <WinRows rows={[
                                ['RS', 2, 'Rekha Salunkhe', 'General · 9:30 to 17:30', 'Not in yet', '–'],
                                ['LP', 4, 'Lakshmi Pillai', 'Morning · 7:30 to 14:30', 'Present', '7:24', 'is-done'],
                                ['ZM', 3, 'Zoya Mirza', 'Night · 20:00 to 06:00', 'Not in yet', '–'],
                                ['RK', 1, 'Dr. Rajan Kulkarni', 'General · 9:30 to 17:30', 'Present', '9:18', 'is-done'],
                                ['KB', 5, 'Kavita Bhosale', 'General · 9:30 to 17:30', 'Late', '9:47', 'is-you'],
                                ['DB', 2, 'Dinesh Bhagat', 'Morning · 7:30 to 14:30', 'Present', '7:12', 'is-done'],
                              ]} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                
              </article>
              <article className="card card--row card--open span-6 rc-nophone">
                <h3>Accepts any attendance reader with a key</h3>
                <p>Other devices post punches to one address with a device key. Punches held offline upload once the line is back.</p>
                <div className="panel" data-fx="painterly-landscape" data-fx-seed="24" data-fx-palette={SAGE.palette} data-fx-params={SAGE.params} style={css({ '--calm-k': '0%' })}>
                  <Diagram spec={DIAGRAM_PUNCHES} still />
                </div>
              </article>
            </div>
          </div>
        </Section>

        {/* SPLIT-TEXT-LEFT: leave and approvals */}
        <Section id="leave" label="leave-h">
          <div className="wrap">
            <div className="grid fill">
              <div className="span-5 stack-5">
                <h2 id="leave-h">Leave and approvals in one queue</h2>
                <p className="t-lead">Each leave type keeps its own quota, such as 12 days of casual leave a year. Leave, attendance fixes and salary advances wait here for an HOD or HR.</p>
                <ul className="stack-2">
                  <li>Casual, medical, earned, duty and vacation leave</li>
                  <li>Approved leave goes straight onto the muster roll</li>
                  <li>Manual corrections go into the activity log</li>
                </ul>
                <p><a className="link" href="#payroll">See how leave reaches payroll</a></p>
              </div>
              <div className="frame frame--split frame--fill span-6 start-7" data-ui-pause-host="">
                <div className="stage stage--fade-br">
                  <div className="at-corner to-edge" style={css({ '--ax': 'max(56px, 100% - 560px)', '--ay': '56px' })}>
                    <div className="ui ui-panel ui-win" data-ui="window" data-open="Pending" data-work="With HOD" data-done="Approved">
                      <div className="ui-win__bar">
                        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
                        <span className="ui-win__crumb"><RollcallMark />Approvals <i>/</i> <b>Pending</b></span>
                        <span className="ui-spacer" />
                        <span className="ui-win__search" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg><span className="ui-win__ph">Search</span><span className="ui-kbd">/</span></span>
                      </div>
                      <div className="ui-win__body">
                        <nav className="ui-win__side" aria-hidden="true">
                          <span className="ui-win__nav is-on">Pending<em>5</em></span>
                          <span className="ui-win__nav">Approved</span>
                          <span className="ui-win__nav">Declined</span>
                          <span className="ui-win__label">Kinds</span>
                          <span className="ui-win__nav"><span className="ui-win__hash">#</span>Leave</span>
                          <span className="ui-win__nav"><span className="ui-win__hash">#</span>Fixes</span>
                          <span className="ui-win__nav"><span className="ui-win__hash">#</span>Advances</span>
                        </nav>
                        <div className="ui-win__main">
                          <div className="ui-win__cols" aria-hidden="true"><span>Staff</span><span>Request</span><span>Status</span><span>Sent</span></div>
                          <WinRows rows={[
                            ['SP', 1, 'Sneha Patil', 'Casual leave, 2 days', 'Pending', '1d', 'is-you'],
                            ['KB', 4, 'Kavita Bhosale', 'Duty leave, 3 days', 'Pending', '1d'],
                            ['AB', 3, 'Asha Bansode', 'Fix attendance, 5 Dec', 'Pending', '1d'],
                            ['KM', 2, 'Kiran More', 'Medical leave, 1 day', 'Pending', '2h'],
                            ['SK', 5, 'Sunil Kadam', 'Salary advance, ₹8,000', 'Pending', '40m'],
                            ['IQ', 3, 'Imran Qureshi', 'Casual leave, 1 day', 'Approved', '9d', 'is-done'],
                            ['MW', 1, 'Milind Wagh', 'Earned leave, 3 days', 'Approved', '16d', 'is-done'],
                          ]} />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="at-over" style={css({ '--bx': '24px', '--by': '24px' })} data-ui-loop="">
                    <div className="ui ui-panel ui-cursor" data-ui="cursor">
                      <div className="ui-head">
                        <span className="ui-avatar" data-tone="1">SP</span>
                        <div className="ui-title">Casual leave · Sneha Patil</div>
                        <span className="ui-spacer" />
                        <span className="ui-chip ui-cursor__state" data-cur-state="" data-done="Approved">Pending</span>
                      </div>
                      <div className="ui-cursor__body">
                        <div className="ui-cursor__text">Casual leave on 9 and 10 December. Family function in Nashik.</div>
                        <div className="ui-cursor__row">
                          <span className="ui-cursor__ico" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></svg></span>
                          <span className="ui-cursor__what"><span className="ui-cursor__name">Casual Leave · 2 days</span><span className="ui-cursor__sub" data-cur-sub="" data-done="Approved just now">8 of 12 days left this year</span></span>
                          <span className="ui-cursor__amt">2 days</span>
                        </div>
                      </div>
                      <div className="ui-cursor__foot">
                        <span className="ui-spacer" />
                        <button className="ui-btn ui-btn--ghost" type="button" tabIndex={-1}>Decline</button>
                        <button className="ui-btn ui-cursor__go" type="button" tabIndex={-1} data-cur-btn="" data-busy="Approving" data-done="Approved"><span className="ui-spin ui-cursor__spin" aria-hidden="true" /><svg className="ui-cursor__ok" viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 8.2 2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg><span data-cur-label="">Approve leave</span></button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* PAYROLL: the payslip on the lit ground, then the counter-rolls row (moment 1) */}
        <Section id="payroll" label="payroll-h">
          <div className="wrap">
            <div className="grid">
              <h2 id="payroll-h" className="span-5">Payroll from the muster roll. <span className="muted">PF, ESI, professional tax and TDS worked out.</span></h2>
              <p className="t-lead span-6 start-7">Pay splits into basic, HRA and DA. Late fines and loan EMIs come off, payslips go out, and the bank transfer list fills each branch from its IFSC.</p>
            </div>
            <div className="frame frame--lit fill" role="img" aria-label="A November 2026 payslip for Sunil Kadam, attendant: gross ₹17,000, PF ₹1,020, ESI ₹128, professional tax ₹200, net pay ₹15,652" style={css({ marginTop: 'var(--s-7)' })}>
              <div className="stage stage--fade-b">
                <div className="ui ui-rcslip rc-slip rc-ui" aria-hidden="true">
                  <div className="rc-slip__head">
                    <span className="rc-person"><span className="rc-av" data-c="4">SK</span><span><b>Sunil Kadam</b><small>Attendant · Housekeeping · Science Block</small></span></span>
                    <span className="rc-slip__meta"><b>Payslip · November 2026</b><span>Paid days 30 of 30 · TDS on the new regime</span></span>
                  </div>
                  <div className="rc-slip__cols">
                    <div className="rc-slip__col">
                      <h4>Earnings</h4>
                      <div className="rc-slip__row"><span>Basic</span><span>₹8,500</span></div>
                      <div className="rc-slip__row"><span>HRA</span><span>₹3,400</span></div>
                      <div className="rc-slip__row"><span>DA</span><span>₹2,040</span></div>
                      <div className="rc-slip__row"><span>Special allowance</span><span>₹3,060</span></div>
                      <div className="rc-slip__row rc-slip__row--sum"><span>Gross</span><span>₹17,000</span></div>
                    </div>
                    <div className="rc-slip__col">
                      <h4>Deductions</h4>
                      <div className="rc-slip__row"><span>PF<small>12% of basic</small></span><span>₹1,020</span></div>
                      <div className="rc-slip__row"><span>ESI<small>0.75% of gross</small></span><span>₹128</span></div>
                      <div className="rc-slip__row"><span>Professional tax</span><span>₹200</span></div>
                      <div className="rc-slip__row"><span>TDS</span><span>₹0</span></div>
                      <div className="rc-slip__row rc-slip__row--sum"><span>Total</span><span>₹1,348</span></div>
                    </div>
                  </div>
                  <div className="rc-slip__net"><span>Net pay, to the bank transfer list</span><b>₹15,652</b></div>
                </div>
              </div>
            </div>
            <div className="grid" data-moment="counter-rolls" style={css({ marginTop: 'var(--s-7)' })}>
              <div className="span-3"><p className="t-stat">12%</p><p className="t-small muted">PF on basic pay</p></div>
              <div className="span-3"><p className="t-stat">₹15,000</p><p className="t-small muted">Basic pay counted for PF, at most</p></div>
              <div className="span-3"><p className="t-stat">₹21,000</p><p className="t-small muted">Gross pay up to which ESI applies</p></div>
              <div className="span-3"><p className="t-stat">₹200</p><p className="t-small muted">Professional tax a month</p></div>
            </div>
          </div>
        </Section>

        {/* BENTO: the office work, two screens */}
        <Section id="office" className="g2" label="office-h">
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <h2 id="office-h">Staff letters, ID cards and reports. <span className="muted">Each office sees only its own part.</span></h2>
              </div>
              <div className="grid">
                <article className="card card--row span-8 m-nolift">
                  <h3>Drafts letters with AI</h3>
                  <p>Write with AI drafts letters and announcements through any OpenAI-compatible endpoint.</p>
                  <div className="panel">
                    <div className="stage stage--fade-br">
                      <div className="at-corner to-edge" style={css({ '--ax': '40px', '--ay': '40px' })} data-ui-loop="">
                        <div className="ui ui-doc" data-ui="doc">
                          <article className="ui-doc__page">
                            <div className="ui-doc__label">Letter · Write with AI</div>
                            <div className="ui-doc__title">Experience certificate</div>
                            <div className="ui-doc__text">This is to certify that Farhan Shaikh is working as <mark className="ui-doc__mark is-on">Assistant Professor</mark> in the Department of Computer Science.</div>
                            <div className="ui-doc__text">He is a permanent member of the teaching staff on the <mark className="ui-doc__mark" data-kind="Check" data-msg="Shift taken from Shifts & Roster." data-where="Shifts & Roster · General">General shift</mark>, 9:30 to 17:30.</div>
                            <div className="ui-doc__text">This certificate is issued at his request.</div>
                          </article>
                          <aside className="ui-doc__note ui-panel is-on" aria-live="polite">
                            <div className="ui-doc__kind"><span className="ui-doc__dot" /><span data-doc-kind="">Filled in</span></div>
                            <div className="ui-doc__msg" data-doc-msg="">Post and department come from the staff record.</div>
                            <div className="ui-doc__where" data-doc-where="">Employees · Farhan Shaikh</div>
                          </aside>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
                <article className="card card--row span-4 m-nolift rc-desk">
                  <h3>Prints staff ID cards</h3>
                  <p>Card designs carry each person’s name, post and staff code.</p>
                  <div className="panel">
                    <div className="rc-id rc-ui" role="img" aria-label="A staff ID card for Vikram Joshi, lab assistant in Computer Science">
                      <div className="rc-id__top">Your College · Staff</div>
                      <div className="rc-av rc-id__photo" data-c="2">VJ</div>
                      <b>Vikram Joshi</b>
                      <small>Lab Assistant · Computer Science</small>
                      <div className="rc-id__code">Staff code 1006</div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
            <div className="grid">
              <article className="card card--row span-6 m-nolift">
                <h3>Copies six reports</h3>
                <p>Late arrivals, hours, leave, departments, missing punches and the salary register.</p>
                <div className="panel">
                  <div className="stage stage--fade-b">
                    <div className="at-corner" style={css({ '--ax': '24px', '--ay': '40px' })}>
                      <div className="ui ui-panel ui-stat" data-ui="stat" data-from="91" data-to="93" data-suffix="%">
                        <div className="ui-stat__head">
                          <div className="ui-stat__top">
                            <span className="ui-stat__label">Department summary</span>
                          </div>
                          <div className="ui-stat__line">
                            <span className="ui-stat__num" data-stat-num="">93%</span>
                            <span className="ui-chip ui-chip--plain ui-stat__delta"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 9.5v-7M3 5.5l3-3 3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>2 pts</span>
                            <span className="ui-stat__sub">attendance, all departments</span>
                          </div>
                        </div>
                        <div className="ui-stat__chart">
                          <svg className="ui-stat__svg" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
                            <path className="ui-stat__grid" d="M0 30.5H400M0 60.5H400M0 90.5H400" />
                            <path className="ui-stat__cover" fillRule="evenodd" d="" />
                            <g className="ui-stat__bars"><rect rx="3" x="0.00" y="49.04" width="21.14" height="70.96" /><rect rx="3" x="29.14" y="40.86" width="21.14" height="79.14" /><rect rx="3" x="58.29" y="44.95" width="21.14" height="75.05" /><rect rx="3" x="87.43" y="36.76" width="21.14" height="83.24" /><rect rx="3" x="116.57" y="42.22" width="21.14" height="77.78" /><rect rx="3" x="145.71" y="34.04" width="21.14" height="85.96" /><rect rx="3" x="174.86" y="38.13" width="21.14" height="81.87" /><rect rx="3" x="204.00" y="29.94" width="21.14" height="90.06" /><rect rx="3" x="233.14" y="35.40" width="21.14" height="84.60" /><rect rx="3" x="262.29" y="25.85" width="21.14" height="94.15" /><rect rx="3" x="291.43" y="31.31" width="21.14" height="88.69" /><rect rx="3" x="320.57" y="23.12" width="21.14" height="96.88" /><rect rx="3" x="349.71" y="27.21" width="21.14" height="92.79" /><rect rx="3" x="378.86" y="16.30" width="21.14" height="103.70" /></g>
                          </svg>
                          <div className="ui-stat__axis" aria-hidden="true"><span>Nov 2</span><span>Nov 16</span><span>Nov 30</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
              <article className="card card--row span-6 m-nolift rc-nophone">
                <h3>Gives each role its rights</h3>
                <p>Principal, HR, Accounts, HOD and Staff. Staff see only their own records.</p>
                <div className="panel">
                  <div className="stage stage--fade-b">
                    <div className="at-rise fit" style={css({ '--fit-max': '340px', '--ax': 'max(24px, 50% - 170px)', '--ay': '40px' })}>
                      <div className="ui ui-panel ui-checks" data-ui="checklist">
                        <div className="ui-checks__head">
                          <div className="ui-title">Head of Department</div>
                          <span className="ui-spacer" />
                          <div className="ui-meta" data-checks-count="">3 of 5</div>
                        </div>
                        <div className="ui-checks__bar"><i data-checks-bar="" style={css({ '--k': 0.6 })} /></div>
                        <ul className="ui-checks__list">
                          <li className="ui-check is-done"><span className="ui-check__box"><Tick /></span><span className="ui-check__label">See the department’s attendance</span></li>
                          <li className="ui-check is-done"><span className="ui-check__box"><Tick /></span><span className="ui-check__label">Approve leave and fixes</span></li>
                          <li className="ui-check is-done"><span className="ui-check__box"><Tick /></span><span className="ui-check__label">Read the reports</span></li>
                          <li className="ui-check"><span className="ui-check__box"><Tick /></span><span className="ui-check__label">Run payroll</span></li>
                          <li className="ui-check"><span className="ui-check__box"><Tick /></span><span className="ui-check__label">Change settings</span></li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </Section>

        {/* SPLIT-TEXT-LEFT on the surface band: where it runs (moment 2: iris-opens) */}
        <Section id="hosting" className="ground-surface" label="hosting-h" moment="iris-opens" momentOpts='{"from":"base"}'>
          <div className="wrap">
            <div className="grid fill">
              <div className="span-5 stack-5">
                <h2 id="hosting-h">Rollcall runs on your own server. <span className="muted">One Node process and one SQLite file.</span></h2>
                <p className="t-lead">Rollcall needs Node 22.5 or newer and nothing else to install. Put it behind HTTPS, point the terminals at it and back up the data folder.</p>
                <ul className="stack-2">
                  <li>Node 22.5 or newer, built-in modules only</li>
                  <li>One SQLite database in the data folder</li>
                  <li>Any OpenAI-compatible endpoint, for Write with AI</li>
                </ul>
              </div>
              <div className="frame frame--lit frame--fill span-6 start-7">
                <Diagram spec={DIAGRAM_HOSTING} still />
              </div>
            </div>
          </div>
        </Section>

      </main>

      {/* FOOTER.CLOSING: close-type on footer-statement */}
      <footer className="footer closing footer--statement" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Start with today’s attendance</h2>
              <p>The app opens on the dashboard, in the browser, with nothing to install.</p>
            </div>
            <a className="btn btn--primary btn--xl btn--wide" href="/app">Open the app<Arrow /></a>
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
                <a className="nav__logo" href="#top">Rollcall</a>
                <p className="footer__lede">Staff attendance, leave and payroll for colleges.</p>
              </div>
              <div className="span-2 start-9 footer__col"><h3>Product</h3><ul><li><a href="#dashboard">Dashboard</a></li><li><a href="#punches">Punches</a></li><li><a href="#leave">Leave</a></li></ul></div>
              <div className="span-2 footer__col"><h3>Payroll</h3><ul><li><a href="#payroll">Payslips</a></li><li><a href="#office">Letters</a></li><li><a href="#hosting">Self-hosting</a></li></ul></div>
            </div>
            <div className="footer__legal">
              <span>&copy; 2026 Rollcall</span>
              <div className="socials" />
              <span>Product names and logos are trademarks of their owners</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
