'use client';
/* Slide-in sheet for details and forms. open(<SomeForm/>) shows a component that renders <SheetLayout>.
   Focus moves into the sheet when it opens and back to where it was when it closes; Escape closes it. */
import { createContext, useContext, useState, useRef, useEffect, useCallback, type ReactNode } from 'react';
import { Button } from './ui';
import { store } from '@/lib/store';

interface SheetApi { open: (node: ReactNode, opts?: { wide?: boolean }) => void; close: () => void }
const SheetCtx = createContext<SheetApi | null>(null);
export const useSheet = () => { const c = useContext(SheetCtx); if (!c) throw new Error('useSheet outside SheetProvider'); return c; };

export function SheetProvider({ children }: { children: ReactNode }) {
  const [node, setNode] = useState<ReactNode>(null);
  const [wide, setWide] = useState(false);
  const [on, setOn] = useState(false);
  const back = useRef<HTMLElement | null>(null);
  const el = useRef<HTMLElement>(null);
  const clearT = useRef<ReturnType<typeof setTimeout>>(undefined);

  const open = useCallback((n: ReactNode, opts?: { wide?: boolean }) => {
    clearTimeout(clearT.current);
    if (!el.current?.contains(document.activeElement)) back.current = document.activeElement as HTMLElement | null;
    setNode(n); setWide(!!opts?.wide); store.setSheetOpen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
  }, []);
  const close = useCallback(() => {
    setOn(false); store.setSheetOpen(false);
    clearT.current = setTimeout(() => setNode(null), 260); // after the exit transition
    const b = back.current; back.current = null; if (b && b.isConnected) b.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!on || !el.current) return;
    const first = el.current.querySelector<HTMLElement>('.sheet-body input:not([type=hidden]):not([disabled]), .sheet-body select, .sheet-body textarea, .sheet-body button, .sheet-foot button');
    (first || el.current).focus({ preventScroll: true });
  }, [on]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && on) close(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [on, close]);

  return (
    <SheetCtx.Provider value={{ open, close }}>
      {children}
      <div className={`scrim ${on ? 'on' : ''}`} onClick={close} aria-hidden="true" />
      <section ref={el} tabIndex={-1} className={`sheet ${wide ? 'wide' : ''} ${on ? 'on' : ''}`} role="dialog" aria-modal="true" aria-labelledby="sheet-title" inert={!on || undefined}>
        {node}
      </section>
    </SheetCtx.Provider>
  );
}

export function SheetLayout({ title, children, foot }: { title: string; children: ReactNode; foot?: ReactNode }) {
  const { close } = useSheet();
  return <>
    <div className="sheet-head"><h2 id="sheet-title">{title}</h2><Button size="sm" iconOnly icon="x" aria-label="Close" onClick={close} /></div>
    <div className="sheet-body">{children}</div>
    {foot ? <div className="sheet-foot">{foot}</div> : null}
  </>;
}
