'use client';
/* Sidebar, top bar and content area. Apple-style chrome: the bar gets its material once content scrolls under it,
   the page's large title moves into the bar as it scrolls away, and wide tables fade at the edge with more to show. */
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useCtx, useSession, useAllowed, useToasts, ROLE_NAMES } from '@/lib/hooks';
import { pending } from '@/lib/domain';
import { DOW, MON, t12, fromMin, parseYmd } from '@/lib/format';
import { api } from '@/lib/api';
import { Icon, Avatar, Button } from './ui';
import { useSheet } from './Sheet';
import { EmployeeProfile } from '@/views/employees';

export const NAV: [string, [string, string, string][]][] = [
  ['', [['dashboard', 'Dashboard', 'home']]],
  ['People', [['employees', 'Employees', 'people'], ['attendance', 'Attendance', 'clock'], ['shifts', 'Shifts & Roster', 'swap'], ['leave', 'Leave & Holidays', 'leaf'], ['approvals', 'Approvals', 'check']]],
  ['Pay', [['payroll', 'Payroll', 'rupee'], ['loans', 'Loans & Advances', 'bank']]],
  ['Campus', [['idcards', 'ID Cards & Devices', 'card'], ['notices', 'Announcements', 'mega'], ['letters', 'Letters', 'doc'], ['reports', 'Reports', 'chart'], ['staffapp', 'Staff App', 'phone']]],
  ['Admin', [['roles', 'Roles & Access', 'shield'], ['activity', 'Activity Log', 'list'], ['setup', 'Settings', 'gear']]],
];
export const TITLES: Record<string, string> = Object.fromEntries(NAV.flatMap(g => g[1]).map(n => [n[0], n[1]]));
export const viewHref = (v: string) => (v === 'dashboard' ? '/app' : `/app/${v}`);
export const viewOf = (path: string) => { const v = path.replace(/^\/app\/?/, '').replace(/\/$/, '').split('/')[0]; return v || 'dashboard'; };

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('rollcall-theme', root.dataset.theme); } catch {}
}

function Search() {
  const c = useCtx(); const { open } = useSheet();
  const [q, setQ] = useState(''); const [show, setShow] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const t = q.trim().toLowerCase();
  const hits = t ? c.S.employees.filter(e => (e.name + e.dept + e.desig + e.code).toLowerCase().includes(t)).slice(0, 7) : [];
  useEffect(() => {
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setShow(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setShow(false); };
    addEventListener('mousedown', down); addEventListener('keydown', key);
    return () => { removeEventListener('mousedown', down); removeEventListener('keydown', key); };
  }, []);
  const pick = (id: string) => { setQ(''); setShow(false); open(<EmployeeProfile id={id} />); };
  // Enter opens the top match; arrows walk the result buttons and back up to the field.
  const nav = (e: React.KeyboardEvent) => {
    const items = [...(box.current?.querySelectorAll<HTMLElement>('input, .search-pop button') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[Math.min(items.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus(); }
    else if (e.key === 'Enter' && e.target instanceof HTMLInputElement && hits[0]) { e.preventDefault(); pick(hits[0].id); }
  };
  return (
    <div className="search" ref={box} onKeyDown={nav}><Icon n="search" />
      <input type="search" placeholder="Search staff" autoComplete="off" aria-label="Search staff" value={q} onChange={e => { setQ(e.target.value); setShow(true); }} onFocus={() => setShow(true)} />
      <div className="search-pop" hidden={!show || !t}>
        {hits.length ? hits.map(e => <button type="button" key={e.id} onClick={() => pick(e.id)}><Avatar name={e.name} /><span><b>{e.name}</b><small>{e.desig} · {e.dept}</small></span></button>)
          : <div className="empty">No staff match “{q}”</div>}
      </div>
    </div>
  );
}

/* Keeps the bar, title handoff and table edge fades in step with whatever the content renders. */
function useChrome(main: React.RefObject<HTMLElement | null>, bar: React.RefObject<HTMLDivElement | null>, content: React.RefObject<HTMLDivElement | null>, view: string) {
  useEffect(() => {
    const m = main.current, b = bar.current, ct = content.current; if (!m || !b || !ct) return;
    const onScroll = () => b.classList.toggle('scrolled', m.scrollTop > 2);
    m.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    let obs: IntersectionObserver | null = null, watched: Element | null = null, raf = 0;
    const edges = new WeakSet<Element>();
    const sync = () => {
      const h1 = ct.querySelector('.page-head h1');
      b.classList.toggle('has-title', !!h1);
      if (h1 !== watched) {
        obs?.disconnect(); watched = h1; b.classList.remove('title-up');
        if (h1) { obs = new IntersectionObserver(([en]) => b.classList.toggle('title-up', !en.isIntersecting), { root: m, rootMargin: `-${b.offsetHeight}px 0px 0px 0px` }); obs.observe(h1); }
      }
      ct.querySelectorAll<HTMLElement>('.table-wrap').forEach(w => {
        const edge = () => { const max = w.scrollWidth - w.clientWidth; w.classList.toggle('fade-r', w.scrollLeft < max - 2); w.classList.toggle('fade-l', w.scrollLeft > 2); };
        if (!edges.has(w)) { edges.add(w); w.addEventListener('scroll', edge, { passive: true }); }
        edge();
      });
    };
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); };
    const mo = new MutationObserver(later); mo.observe(ct, { childList: true, subtree: true });
    addEventListener('resize', later); sync();
    return () => { m.removeEventListener('scroll', onScroll); mo.disconnect(); obs?.disconnect(); removeEventListener('resize', later); cancelAnimationFrame(raf); };
  }, [main, bar, content]);

  // New screen: start at the top and play the entrance once (never on re-renders after a save).
  useEffect(() => {
    const m = main.current, ct = content.current; if (!m || !ct) return;
    m.scrollTop = 0;
    ct.classList.remove('enter'); void ct.offsetWidth; ct.classList.add('enter');
    const t = setTimeout(() => ct.classList.remove('enter'), 450);
    return () => clearTimeout(t);
  }, [view, main, content]);
}

export function Shell({ children }: { children: ReactNode }) {
  const c = useCtx(); const s = useSession(); const allowed = useAllowed();
  const path = usePathname(); const router = useRouter(); const view = viewOf(path);
  const [navOpen, setNavOpen] = useState(false);
  const main = useRef<HTMLElement>(null), bar = useRef<HTMLDivElement>(null), content = useRef<HTMLDivElement>(null);
  useChrome(main, bar, content, view);
  useEffect(() => setNavOpen(false), [path]);

  // Send people away from screens their role cannot open.
  const first = NAV.flatMap(g => g[1]).map(n => n[0]).find(v => allowed(v)) || 'dashboard';
  const ok = allowed(view) && view in TITLES;
  useEffect(() => { if (!ok) router.replace(viewHref(first)); }, [ok, first, router]);

  const n = pending(c.S).length; const T = parseYmd(c.today);
  const who = s.me ? { name: s.me.name, role: ROLE_NAMES[s.me.role] || s.me.role } : { name: 'Priya Kamble', role: 'HR Administrator' };

  return (
    <div className={`app ${navOpen ? 'nav-open' : ''}`} id="app">
      <aside className="sidebar" id="sidebar">
        <div className="brand"><span className="brand-mark"><Icon n="cap" /></span><span><b>Rollcall</b><span>{c.S.college.name}</span></span></div>
        <nav className="nav" id="nav" aria-label="Sections">
          {NAV.map(([label, all]) => [label, all.filter(x => allowed(x[0]))] as const).filter(g => g[1].length).map(([label, items]) => (
            <div key={label || 'top'} style={{ display: 'contents' }}>
              {label && <div className="nav-label">{label}</div>}
              {items.map(([id, name, icon]) => (
                <Link key={id} href={viewHref(id)} className={view === id ? 'on' : ''} aria-current={view === id ? 'page' : undefined}>
                  <Icon n={icon} /><span>{name}</span>{id === 'approvals' && n ? <span className="count">{n}</span> : null}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <Avatar name={who.name} /><span className="who"><b>{who.name}</b><span>{who.role}</span></span>
          {s.mode === 'server' && <Button size="sm" iconOnly icon="x" id="logout-btn" title="Sign out" aria-label="Sign out" onClick={async () => { try { await api('POST', '/api/logout'); } catch {} location.href = '/app'; }} />}
          <Button size="sm" iconOnly icon="moon" title="Switch light or dark" aria-label="Switch light or dark" onClick={toggleTheme} />
        </div>
      </aside>
      <main className="main" id="main" ref={main}>
        <div className="topbar" ref={bar}>
          <Button iconOnly icon="menu" className="menu-btn" aria-label="Open menu" aria-expanded={navOpen} onClick={() => setNavOpen(o => !o)} />
          <span className="crumb" id="crumb">{TITLES[view] || ''}</span><span className="grow" />
          <span className="pill bg-n hide-sm num">{DOW[T.getDay()]} {T.getDate()} {MON[T.getMonth()]} · as of {t12(fromMin(c.now))}</span>
          <Search />
        </div>
        <div className="content" id="content" ref={content}>{ok ? children : null}</div>
      </main>
      <Toasts />
    </div>
  );
}

function Toasts() { const ts = useToasts(); return <div className="toasts" aria-live="polite">{ts.map(t => <div className="toast" key={t.id}>{t.msg}</div>)}</div>; }
