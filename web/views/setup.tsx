'use client';
/* Settings: college details, attendance rules, campuses (geofence) and payslip options.
   Offline, the example data can be reset; with a server, each campus can be given a location. */
import { useState } from 'react';
import { useCtx, useMutate, useSession } from '@/lib/hooks';
import { toast, store } from '@/lib/store';
import type { Campus, State } from '@/lib/types';
import { Button, Card, Field, Icon, Input, Inset, PageHead, Row, Switch } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';

type NumRule = 'fullHours' | 'halfHours' | 'grace' | 'lateAllowed' | 'latePenalty';
type BoolRule = 'autoPunchOut' | 'otForSupport';
type SlipKey = keyof State['payslip'];
const RULES: [NumRule, string, string, number, number][] = [['fullHours', 'Full day after', 'hours worked', 1, 12], ['halfHours', 'Half day after', 'hours worked', 1, 8], ['grace', 'Grace time', 'minutes after shift start', 0, 60], ['lateAllowed', 'Late marks allowed', 'per month before a fine', 0, 10], ['latePenalty', 'Fine per extra late mark', 'rupees', 0, 2000]];

/* A number box that saves when it loses focus or Enter is pressed (the original saved on 'change'), not on every keystroke.
   Keyed on the stored value by the caller, so a change made elsewhere resets the draft. */
function NumBox({ value, onSave, ...p }: { value: number; onSave: (raw: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [draft, setDraft] = useState(String(value));
  const commit = () => { if (draft !== String(value)) onSave(draft); };
  return <input className="inp num" type="number" {...p} value={draft} onChange={ev => setDraft(ev.target.value)} onBlur={commit} onKeyDown={ev => { if (ev.key === 'Enter') commit(); }} />;
}

function CollegeCard() {
  const c = useCtx(); const mutate = useMutate(); const col = c.S.college;
  const [f, setF] = useState({ name: col.name, address: col.address, phone: col.phone, email: col.email, year: col.year });
  const set = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value });
  const save = () => {
    const next = { name: f.name.trim() || 'Your College', address: f.address.trim(), phone: f.phone.trim(), email: f.email.trim(), year: f.year.trim() };
    mutate(d => { Object.assign(d.college, next); }, 'Saved', 'Updated college details');
    setF(next);
  };
  return (
    <Card title="College"><div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Field label="College name">{fid => <Input id={fid} type="text" value={f.name} onChange={set('name')} />}</Field>
      <Field label="Address">{fid => <Input id={fid} type="text" value={f.address} onChange={set('address')} />}</Field>
      <div className="form-grid">
        <Field label="Phone">{fid => <Input id={fid} type="tel" value={f.phone} onChange={set('phone')} />}</Field>
        <Field label="Email">{fid => <Input id={fid} type="email" value={f.email} onChange={set('email')} />}</Field>
      </div>
      <Field label="Academic year">{fid => <Input id={fid} type="text" value={f.year} onChange={set('year')} />}</Field>
      <Button variant="primary" onClick={save} style={{ alignSelf: 'flex-start' }}>Save</Button>
    </div></Card>
  );
}

function CampusLoc({ id }: { id: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const cp = c.S.campuses.find(x => x.id === id);
  const [lat, setLat] = useState(cp?.lat != null ? String(cp.lat) : ''); const [lng, setLng] = useState(cp?.lng != null ? String(cp.lng) : '');
  if (!cp) return <SheetLayout title="Campus location">{null}</SheetLayout>;
  const here = () => {
    if (!navigator.geolocation) { toast('This browser cannot share location'); return; }
    navigator.geolocation.getCurrentPosition(p => { setLat(p.coords.latitude.toFixed(6)); setLng(p.coords.longitude.toFixed(6)); }, () => toast('Location was not shared'));
  };
  const save = () => {
    const la = parseFloat(lat), ln = parseFloat(lng);
    if (isNaN(la) || isNaN(ln)) { toast('Enter both latitude and longitude'); return; }
    close(); mutate(d => { const x = d.campuses.find(y => y.id === id); if (x) { x.lat = la; x.lng = ln; } }, 'Location saved', `Set location of ${cp.name}`);
  };
  return (
    <SheetLayout title={`${cp.name} location`} foot={<Button variant="primary" onClick={save}>Save</Button>}>
      <p className="muted">Staff with “only inside campus” on can punch from the app within {cp.radius} m of this point.</p>
      <div className="form-grid">
        <Field label="Latitude">{fid => <Input id={fid} type="number" step="any" value={lat} onChange={ev => setLat(ev.target.value)} />}</Field>
        <Field label="Longitude">{fid => <Input id={fid} type="number" step="any" value={lng} onChange={ev => setLng(ev.target.value)} />}</Field>
      </div>
      <Button variant="tint" icon="pin" onClick={here}>Use my current location</Button>
    </SheetLayout>
  );
}

function ResetAsk() {
  const { close } = useSheet();
  const yes = () => { store.resetOffline(); close(); toast('Example data restored'); };
  return (
    <SheetLayout title="Reset everything?" foot={<><Button onClick={close}>Cancel</Button><Button variant="danger" onClick={yes}>Reset</Button></>}>
      <p>All your changes will be replaced with the example data.</p>
    </SheetLayout>
  );
}

export default function Setup() {
  const c = useCtx(); const mutate = useMutate(); const { mode } = useSession(); const { open } = useSheet();
  const r = c.S.rules, server = mode === 'server';
  const ruleSet = (k: NumRule, raw: string) => { mutate(d => { d.rules[k] = Math.max(0, +raw || 0); }); toast('Rule saved'); };
  const ruleBool = (k: BoolRule, v: boolean) => mutate(d => { d.rules[k] = v; });
  const campus = (id: string, fn: (x: Campus) => void) => mutate(d => { const x = d.campuses.find(y => y.id === id); if (x) fn(x); });
  const slipSet = (k: SlipKey, v: boolean) => mutate(d => { d.payslip[k] = v; });
  return <>
    <PageHead title="Settings" sub="College details, attendance rules and payslip options." />
    <div className="grid cols-eq">
      <CollegeCard />
      <Card title="Attendance rules"><div className="card-body"><Inset>
        {RULES.map(([k, t, s, mn, mx]) => <Row key={k} label={t} sub={s}><NumBox key={r[k]} value={r[k]} onSave={raw => ruleSet(k, raw)} style={{ width: 84 }} min={mn} max={mx} aria-label={t} /></Row>)}
        <Row label="Auto punch-out" sub="Close open punches at shift end"><Switch checked={r.autoPunchOut} onChange={v => ruleBool('autoPunchOut', v)} label="Auto punch-out" /></Row>
        <Row label="Overtime for support staff" sub="Paid at the hourly rate past shift end"><Switch checked={r.otForSupport} onChange={v => ruleBool('otForSupport', v)} label="Overtime for support staff" /></Row>
      </Inset></div></Card>
      <Card title="Campuses" sub="Geofence radius for mobile punching"><div className="card-body"><Inset>
        {c.S.campuses.map(cp => <div key={cp.id} className="row campus-row">
          <span className="pill bg-b"><Icon n="pin" /></span>
          <div className="l"><b>{cp.name}</b><span>{cp.geo ? 'Geofence on' : 'Geofence off'}</span></div>
          <span className="ctl">
            <NumBox key={cp.radius} value={cp.radius} onSave={raw => campus(cp.id, x => { x.radius = +raw || 100; })} style={{ width: 78 }} min={25} max={2000} aria-label="Radius in metres" />
            <span className="muted">m</span>
            <Switch checked={cp.geo} onChange={v => campus(cp.id, x => { x.geo = v; })} label={`Geofence for ${cp.name}`} />
            {server && <Button size="sm" onClick={() => open(<CampusLoc id={cp.id} />)}>{cp.lat != null ? 'Location set' : 'Set location'}</Button>}
          </span>
        </div>)}
      </Inset></div></Card>
      <Card title="Payslips"><div className="card-body">
        <Inset>
          <Row label="Release payslips automatically" sub="Staff see them as soon as payroll is marked paid"><Switch checked={c.S.payslip.autoRelease} onChange={v => slipSet('autoRelease', v)} label="Release payslips automatically" /></Row>
          <Row label="Show loan details" sub="Print active loans on the payslip"><Switch checked={c.S.payslip.showLoan} onChange={v => slipSet('showLoan', v)} label="Show loan details" /></Row>
          <Row label="Show leave balance"><Switch checked={c.S.payslip.showLeave} onChange={v => slipSet('showLeave', v)} label="Show leave balance" /></Row>
        </Inset>
        {mode === 'offline' && <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}><b>Example data</b><p className="muted">The staff, punches and payroll shown are examples. Changes are kept in this browser only.</p><Button variant="danger" onClick={() => open(<ResetAsk />)} style={{ alignSelf: 'flex-start' }}>Reset to example data</Button></div>}
      </div></Card>
    </div>
  </>;
}
