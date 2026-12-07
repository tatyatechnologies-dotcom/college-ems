'use client';
/* The animated gradient, liquid-glass card and liquid-metal logo come from /gradient.js (built from ../gradient,
   see README). It is loaded only when a screen needs it, and every caller falls back to plain CSS without it. */
import { useEffect, type RefObject } from 'react';

interface RG { supported: boolean; mount: (el: HTMLElement, o: { preset: string }) => () => void; glass?: (wrap: HTMLElement, node: HTMLElement) => () => void; logo?: (el: HTMLElement) => (() => void) | null }
declare global { interface Window { RollcallGradient?: RG } }

let loading: Promise<RG | null> | null = null;
export function loadGradient(): Promise<RG | null> {
  if (!loading) loading = new Promise(ok => {
    if (window.RollcallGradient) return ok(window.RollcallGradient);
    const s = document.createElement('script'); s.src = '/gradient.js'; s.async = true;
    s.onload = () => ok(window.RollcallGradient || null); s.onerror = () => ok(null);
    document.head.appendChild(s);
  });
  return loading;
}

/* Mounts the shader gradient into ref's element; adds grad-on once it has painted so CSS can fade it in. */
export function useGradient(ref: RefObject<HTMLElement | null>, preset: 'hero' | 'login') {
  useEffect(() => {
    const host = ref.current; if (!host) return;
    let stop: (() => void) | undefined, dead = false, t: ReturnType<typeof setTimeout> | undefined;
    host.classList.add('grad-wait');
    loadGradient().then(G => {
      if (dead || !G || !G.supported || !host.isConnected) return;
      stop = G.mount(host, { preset });
      requestAnimationFrame(() => { t = setTimeout(() => host.classList.add('grad-on'), 120); });
    });
    return () => { dead = true; clearTimeout(t); stop?.(); host.classList.remove('grad-on'); };
  }, [ref, preset]);
}
