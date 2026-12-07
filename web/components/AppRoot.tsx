'use client';
/* Boots the app: asks /api/me whether a Rollcall server is behind this page. With a server, show sign-in or load the
   shared state and keep it in sync; without one (static preview), run offline on browser storage. */
import { useEffect, useRef, useState, type ReactNode, type FormEvent } from 'react';
import { store } from '@/lib/store';
import { useSession } from '@/lib/hooks';
import { api, probeServer, setSignedOutHandler } from '@/lib/api';
import type { User } from '@/lib/types';
import { loadGradient, useGradient } from '@/lib/gradient';
import { Icon } from './ui';
import { SheetProvider } from './Sheet';
import { Shell } from './Shell';

export function AppRoot({ children }: { children: ReactNode }) {
  const s = useSession();
  useEffect(() => {
    setSignedOutHandler(() => location.reload());
    let alive = true;
    (async () => {
      const me = await probeServer();
      if (!alive) return;
      if (!me) return store.startOffline();
      if (!me.user) return store.needSignIn(me.tz || null, !!me.ai);
      try { await store.startServer(me.user, me.tz || null, !!me.ai); } catch (e: any) { store.needSignIn(me.tz || null, !!me.ai, e.message); }
    })();
    return () => { alive = false; };
  }, []);

  // Live sync with the server, the clock, and catching up when the tab comes back.
  useEffect(() => {
    if (s.mode !== 'server' && s.mode !== 'offline') return;
    const poll = s.mode === 'server' ? setInterval(() => store.pull(false), 8000) : undefined;
    const tick = setInterval(() => store.tick(), 60000);
    const vis = () => { if (!document.hidden) store.pull(false); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(poll); clearInterval(tick); document.removeEventListener('visibilitychange', vis); };
  }, [s.mode]);

  if (s.mode === 'loading') return <div id="app" className="boot" aria-busy="true" />;
  if (s.mode === 'signin') return <Login error={s.error} />;
  return <SheetProvider><Shell>{children}</Shell></SheetProvider>;
}

function Login({ error }: { error?: string }) {
  const [err, setErr] = useState(error || ''); const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(''); const [pass, setPass] = useState('');
  const wrap = useRef<HTMLDivElement>(null), card = useRef<HTMLFormElement>(null), logo = useRef<HTMLSpanElement>(null), grad = useRef<HTMLDivElement>(null);
  useGradient(grad, 'login');

  // Liquid-glass card and liquid-metal logo; both fall back to the plain card and mark.
  useEffect(() => {
    const stops: (() => void)[] = []; let dead = false;
    loadGradient().then(G => {
      const w = wrap.current, c = card.current, l = logo.current;
      if (dead || !G || !G.supported || !w || !c) return;
      if (G.logo && l) { const stop = G.logo(l); if (stop) { l.classList.add('liquid'); stops.push(stop); } }
      if (G.glass && matchMedia('(min-height: 600px) and (min-width: 420px)').matches) { stops.push(G.glass(w, c)); w.classList.add('glassy'); }
    });
    return () => { dead = true; stops.forEach(f => { try { f(); } catch {} }); };
  }, []);

  async function submit(ev: FormEvent) {
    ev.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await api<{ user: User }>('POST', '/api/login', { email: email.trim(), password: pass });
      const s = store.session.get(); await store.startServer(r.user, s.tz, s.ai);
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }

  return (
    <div id="app">
      <div className="login" ref={wrap}>
        <div className="grad-host login-grad" ref={grad} />
        <form className="login-card" id="login-form" ref={card} noValidate onSubmit={submit}>
          <span className="login-logo" ref={logo}><span className="brand-mark" style={{ width: 56, height: 56, borderRadius: 15 }}><Icon n="cap" /></span></span>
          <h1>Sign in to Rollcall</h1><p className="muted">Staff attendance, leave and payroll for your college.</p>
          <input className="inp" id="lg-email" type="email" autoComplete="username" placeholder="Email" aria-label="Email" required autoFocus value={email} onChange={e => setEmail(e.target.value)} />
          <input className="inp" id="lg-pass" type="password" autoComplete="current-password" placeholder="Password" aria-label="Password" required value={pass} onChange={e => setPass(e.target.value)} />
          <p className="login-err" id="lg-err" role="alert" hidden={!err}>{err}</p>
          <button className="btn primary" type="submit" id="lg-go" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </div>
  );
}
