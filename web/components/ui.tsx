/* Small building blocks shared by every screen. Class names match styles/app.css (see DESIGN.md). */
import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes } from 'react';
import { useId } from 'react';
import type { Employee, Tone } from '@/lib/types';
import { hue, initials } from '@/lib/format';

const I: Record<string, string> = {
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
export type IconName = keyof typeof I;
/* Static, trusted SVG paths only — never pass user text here. */
export const Icon = ({ n }: { n: string }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: I[n] || '' }} />;

export const Pill = ({ tone = 'n', children, title }: { tone?: Tone | string; children: ReactNode; title?: string }) => <span className={`pill bg-${tone}`} title={title}>{children}</span>;

export const Avatar = ({ name, size }: { name: string; size?: 'lg' }) => <span className={`avatar ${size || ''}`} style={{ background: `hsl(${hue(name)} 45% 32%)` }}>{initials(name)}</span>;
export const Person = ({ e, sub }: { e: Employee; sub?: string }) => (
  <span className="person"><Avatar name={e.name} /><span><b>{e.name}</b><small>{sub ?? `${e.code} · ${e.desig}`}</small></span></span>
);

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'tint' | 'danger' | 'good' | 'ghost'; size?: 'sm'; icon?: string; iconOnly?: boolean };
export function Button({ variant, size, icon, iconOnly, className, children, type = 'button', ...rest }: BtnProps) {
  return <button type={type} className={['btn', variant, size, iconOnly ? 'icon' : '', className].filter(Boolean).join(' ')} {...rest}>{icon && <Icon n={icon} />}{children}</button>;
}

export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return <div className="page-head"><div><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div>{actions ? <div className="actions">{actions}</div> : null}</div>;
}
export function Card({ title, sub, right, children, className, style }: { title?: ReactNode; sub?: ReactNode; right?: ReactNode; children?: ReactNode; className?: string; style?: React.CSSProperties }) {
  return <div className={`card ${className || ''}`} style={style}>{title !== undefined && <div className="card-head">{typeof title === 'string' ? <h2>{title}</h2> : title}{sub ? <span className="sub">{sub}</span> : null}{right ? <div className="right">{right}</div> : null}</div>}{children}</div>;
}
export function Tile({ label, value, sub, icon, tone, onClick }: { label: string; value: number | string; sub: string; icon: string; tone: Tone; onClick?: () => void }) {
  const inner = <><span className="k"><span className={`badge bg-${tone}`}><Icon n={icon} /></span>{label}</span><span className="v">{value}</span><span className="s">{sub}</span></>;
  const cls = `tile${String(value) === '0' ? ' zero' : ''}`;
  return onClick ? <button type="button" className={cls} onClick={onClick}>{inner}</button> : <div className={cls}>{inner}</div>;
}

/* Segmented control (a set of tabs). */
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label?: string }) {
  return <div className="seg" role="tablist" aria-label={label}>{options.map(([v, l]) => <button type="button" key={v} role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export function Switch({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string }) {
  return <label className="switch"><input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} aria-label={label} /><i /></label>;
}

/* A labelled form field. The label is tied to the control through useId. */
export function Field({ label, full, hint, hintBad, children }: { label: string; full?: boolean; hint?: ReactNode; hintBad?: boolean; children: (id: string) => ReactNode }) {
  const id = useId();
  return <div className={`field ${full ? 'full' : ''}`}><label htmlFor={id}>{label}</label>{children(id)}{hint !== undefined && <small className={`hint ${hintBad ? 'bad' : ''}`} aria-live="polite">{hint}</small>}</div>;
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input className="inp" {...p} />;
export function Select({ options, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { options: (string | [string | number, string])[] }) {
  return <select className="inp" {...p}>{options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={String(v)} value={v}>{l}</option>; })}</select>;
}
/* iOS-style grouped rows: label on the left, value or control on the right. */
export const Inset = ({ children }: { children: ReactNode }) => <div className="inset">{children}</div>;
export function Row({ label, sub, children, className }: { label: ReactNode; sub?: ReactNode; children?: ReactNode; className?: string }) {
  return <div className={`row ${className || ''}`}><div className="l"><b>{label}</b>{sub ? <span>{sub}</span> : null}</div>{children}</div>;
}
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
export const BarTrack = ({ pct, style }: { pct: number; style?: React.CSSProperties }) => <span className="bar-track" style={style}><i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></span>;
