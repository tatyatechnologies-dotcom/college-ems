'use client';
/* ID cards & devices: face and RFID enrolment, the attendance terminals, ID card designs.
   With a server, the Devices tab also connects terminals (serial numbers, API keys, latest punches). */
import { useState } from 'react';
import { useCtx, useMutate, useSession } from '@/lib/hooks';
import { active, campusOf, emp as empOf } from '@/lib/domain';
import { MON, pad, parseYmd, uid } from '@/lib/format';
import { toast, store } from '@/lib/store';
import { api } from '@/lib/api';
import { useApi, refresh } from '@/lib/useApi';
import { copyText } from '@/lib/actions';
import type { Employee, State } from '@/lib/types';
import { Avatar, Button, Card, Empty, Field, Icon, Input, Inset, PageHead, Person, Pill, Row, Seg, Select, Tile } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';

type Tab = 'enrol' | 'devices' | 'cards';
type Fil = 'all' | 'pending';
interface DevStatus { keys: Record<string, unknown>; recent: { at: string | number; emp: string | null; device?: string; src?: string; result: string }[] }
const DEV_URL = '/api/device-status';

function IdCard({ e, S, today }: { e: Employee; S: State; today: string }) {
  const c = S.college;
  return (
    <div style={{ width: 220, borderRadius: 16, overflow: 'hidden', background: 'var(--surface)', boxShadow: 'var(--shadow)', border: '1px solid var(--line)', flex: 'none' }}>
      <div style={{ background: 'linear-gradient(160deg,#3f9a5f,#1a5c33)', color: '#fff', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 26, height: 26, borderRadius: 7, background: 'rgba(255,255,255,.2)', display: 'grid', placeItems: 'center' }}><Icon n="cap" /></span>
        <span style={{ minWidth: 0 }}><b style={{ display: 'block', fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</b><small style={{ opacity: 0.85, fontSize: 10.5 }}>Staff identity card</small></span>
      </div>
      <div style={{ padding: '14px 12px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
        <Avatar name={e.name} size="lg" /><b style={{ fontSize: 14 }}>{e.name}</b><small className="muted">{e.desig}<br />{e.dept}</small>
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 11, marginTop: 6 }}><span className="muted">Code</span><b className="num">{e.code}</b></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 11 }}><span className="muted">Valid till</span><b>{MON[5]} {parseYmd(today).getFullYear() + 1}</b></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 10.5, color: 'var(--fg-3)' }}><Icon n="wifi" /><span className="num">{e.card ? 'RFID ' + e.card : 'No RFID chip linked'}</span></div>
      </div>
    </div>
  );
}

function IdPreview({ id }: { id: string }) {
  const c = useCtx(); const e = empOf(c.S, id);
  return <SheetLayout title="ID card">{e ? <div style={{ display: 'flex', justifyContent: 'center', padding: 10 }}><IdCard e={e} S={c.S} today={c.today} /></div> : <Empty>This person is no longer on the staff list.</Empty>}</SheetLayout>;
}

function CardLink({ id }: { id: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const [num, setNum] = useState(() => '04:' + [0, 0, 0].map(() => pad(Math.floor(Math.random() * 99))).join(':'));
  const e = empOf(c.S, id);
  const save = () => {
    if (!e) return;
    const u = num.trim().toUpperCase();
    if (!u) { toast('Enter the card number'); return; }
    if (c.S.employees.some(x => x.card === u && x.id !== e.id)) { toast('That card is already linked to someone else'); return; }
    close(); mutate(d => { const x = d.employees.find(y => y.id === id); if (x) x.card = u; }, 'Card linked', `Linked RFID card ${u} to ${e.name}`);
  };
  return (
    <SheetLayout title="Link RFID card" foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>Link card</Button></>}>
      <p>Tap the new card on any reader, or type the number printed on it.</p>
      <Field label="Card number">{fid => <Input id={fid} type="text" value={num} onChange={ev => setNum(ev.target.value)} />}</Field>
    </SheetLayout>
  );
}

function Enrol({ list }: { list: Employee[] }) {
  const c = useCtx(); const mutate = useMutate(); const { open } = useSheet();
  const [q, setQ] = useState(''); const [f, setF] = useState<Fil>('all');
  const ql = q.toLowerCase();
  const shown = list.filter(e => (!ql || (e.name + e.dept).toLowerCase().includes(ql)) && (f === 'all' || (f === 'pending' && (!e.face || !e.card))));
  const enrolFace = (e: Employee) => mutate(d => { const x = d.employees.find(y => y.id === e.id); if (x) x.face = true; }, `${e.name.split(' ')[0]}’s face enrolled`, `Enrolled face for ${e.name}`);
  return <>
    <div className="tiles">
      <Tile label="Face enrolled" value={`${list.filter(e => e.face).length} / ${list.length}`} sub="Can punch by face" icon="face" tone="g" />
      <Tile label="RFID cards issued" value={`${list.filter(e => e.card).length} / ${list.length}`} sub="Tap to punch" icon="card" tone="b" />
      <Tile label="Not enrolled at all" value={list.filter(e => !e.face && !e.card).length} sub="Cannot punch on terminals" icon="warn" tone="r" />
    </div>
    <Card title="Enrolment" right={<><input className="inp" value={q} onChange={ev => setQ(ev.target.value)} placeholder="Search" aria-label="Search staff" /><Seg value={f} options={[['all', 'Everyone'], ['pending', 'Incomplete']]} onChange={setF} label="Enrolment filter" /></>}>
      <div className="table-wrap"><table className="t"><thead><tr><th>Employee</th><th>Campus</th><th>Face</th><th>RFID card</th><th></th></tr></thead><tbody>
        {shown.map(e => <tr key={e.id}>
          <td><Person e={e} sub={e.dept} /></td><td>{campusOf(c.S, e).name}</td>
          <td>{e.face ? <Pill tone="g">Enrolled</Pill> : <Button size="sm" variant="tint" icon="face" onClick={() => enrolFace(e)}>Enrol face</Button>}</td>
          <td className="num">{e.card ? <Pill tone="b">{e.card}</Pill> : <Button size="sm" variant="tint" icon="card" onClick={() => open(<CardLink id={e.id} />)}>Link card</Button>}</td>
          <td><Button size="sm" onClick={() => open(<IdPreview id={e.id} />)}>ID card</Button></td>
        </tr>)}
      </tbody></table></div>
    </Card>
  </>;
}

const FEATURES: [string, string][] = [['Face recognition with liveness check', 'Rejects photos and videos held up to the camera'], ['RFID / NFC card tap', 'Works with the staff ID card'], ['Voice greeting with name', 'Confirms the punch out loud'], ['Offline storage', 'Keeps punches during network cuts and uploads them later']];

function Devices() {
  const c = useCtx(); const mutate = useMutate();
  const sync = (id: string) => {
    const dv = c.S.devices.find(x => x.id === id); if (!dv) return; const n = dv.pending;
    mutate(d => { const x = d.devices.find(y => y.id === id); if (x) { x.online = true; x.sync = 0; x.pending = 0; } }, n ? `${n} punches uploaded` : 'Up to date', `Synced ${dv.name}${n ? `, ${n} offline punches uploaded` : ''}`);
  };
  return (
    <div className="grid cols-eq">
      {c.S.devices.map(dv => <div className="card" key={dv.id}>
        <div className="card-head"><span className={`pill bg-${dv.online ? 'g' : 'r'}`}>{dv.online ? 'Online' : 'Offline'}</span><h2>{dv.name}</h2></div>
        <div className="card-body">
          <Inset>
            <Row label="Type"><div className="v">{dv.kind}</div></Row>
            <Row label="Campus"><div className="v">{c.S.campuses.find(x => x.id === dv.campus)?.name || ''}</div></Row>
            <Row label="Last sync"><div className="v">{dv.sync < 60 ? dv.sync + ' min ago' : Math.round(dv.sync / 60) + ' h ago'}</div></Row>
            <Row label="Punches held on device" sub="Stored offline, uploaded when the network returns"><div className="v">{dv.pending}</div></Row>
          </Inset>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><Button size="sm" variant={dv.online ? undefined : 'primary'} onClick={() => sync(dv.id)}>Sync now</Button></div>
        </div>
      </div>)}
      <Card title="What the terminals do"><div className="card-body"><Inset>{FEATURES.map(([a, b]) => <Row key={a} label={a} sub={b} />)}</Inset></div></Card>
    </div>
  );
}

/* ---------- server mode: connect terminals ---------- */
const KINDS = ['Face + RFID terminal', 'RFID card reader', 'Face terminal', 'Fingerprint + RFID'];
function DeviceForm({ id }: { id?: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const dv0 = id ? c.S.devices.find(x => x.id === id) : undefined;
  const [name, setName] = useState(dv0?.name || ''); const [kind, setKind] = useState(dv0?.kind || KINDS[0]);
  const [campus, setCampus] = useState(dv0?.campus || c.S.campuses[0]?.id || ''); const [sn, setSn] = useState(dv0?.sn || '');
  const save = () => {
    const nm = name.trim(); if (!nm) { toast('Give the device a name'); return; }
    refresh(DEV_URL); close();
    mutate(d => {
      let dv = id ? d.devices.find(x => x.id === id) : undefined;
      if (!dv) { dv = { id: 'd' + uid(), name: '', kind: '', campus: '', online: false, sync: 0, pending: 0 }; d.devices.push(dv); }
      Object.assign(dv, { name: nm, kind, campus, sn: sn.trim() });
    }, 'Device saved', `Saved device ${nm}`);
  };
  const del = () => { if (!dv0) return; close(); mutate(d => { d.devices = d.devices.filter(x => x.id !== id); }, 'Device removed', `Removed device ${dv0.name}`); };
  return (
    <SheetLayout title={id ? 'Edit device' : 'Add device'} foot={<>{id && <Button variant="danger" onClick={del}>Remove</Button>}<Button variant="primary" onClick={save}>Save</Button></>}>
      <div className="form-grid">
        <Field label="Name" full>{fid => <Input id={fid} type="text" value={name} onChange={ev => setName(ev.target.value)} placeholder="e.g. Main Gate" />}</Field>
        <Field label="Type">{fid => <Select id={fid} value={kind} onChange={ev => setKind(ev.target.value)} options={KINDS} />}</Field>
        <Field label="Campus">{fid => <Select id={fid} value={campus} onChange={ev => setCampus(ev.target.value)} options={c.S.campuses.map(x => [x.id, x.name] as [string, string])} />}</Field>
        <Field label="Serial number (for ADMS push)" full>{fid => <Input id={fid} type="text" value={sn} onChange={ev => setSn(ev.target.value)} placeholder="Printed on the device, e.g. CQZ7231260012" />}</Field>
      </div>
    </SheetLayout>
  );
}

function DeviceKey({ k }: { k: string }) {
  const copy = () => copyText(k, () => toast('Key copied'), () => toast('Copy is blocked here. Select the table and copy it.'));
  return (
    <SheetLayout title="Device key" foot={<Button variant="primary" icon="copy" onClick={copy}>Copy key</Button>}>
      <p>Enter this key in the terminal or integration. It is shown only once; creating a new key stops the old one working.</p>
      <div className="paper num" style={{ wordBreak: 'break-all', fontSize: 14 }}>{k}</div>
    </SheetLayout>
  );
}

function ConnectTerminals() {
  const c = useCtx(); const { open } = useSheet();
  const { data } = useApi<DevStatus>(DEV_URL);
  const st: DevStatus = data || { keys: {}, recent: [] };
  const loc = typeof window !== 'undefined' ? window.location : null;
  const host = loc?.origin || '', hostname = loc?.hostname || '', port = loc ? loc.port || (loc.protocol === 'https:' ? '443' : '80') : '';
  const makeKey = async (id: string) => {
    await store.flushNow();
    try { const r = await api<{ key: string }>('POST', '/api/device-key?id=' + encodeURIComponent(id)); refresh(DEV_URL); open(<DeviceKey k={r.key} />); }
    catch (e) { toast((e as Error).message); }
  };
  return (
    <Card title="Connect terminals" right={<Button size="sm" variant="primary" icon="plus" onClick={() => open(<DeviceForm />)}>Add device</Button>}>
      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="table-wrap" style={{ border: '1px solid var(--line-2)', borderRadius: 'var(--r-md)' }}><table className="t"><thead><tr><th>Device</th><th>Serial number (ADMS)</th><th>API key</th><th></th></tr></thead><tbody>
          {c.S.devices.length ? c.S.devices.map(dv => <tr key={dv.id}>
            <td><b>{dv.name}</b><br /><small className="muted">{dv.kind}</small></td>
            <td className="num">{dv.sn ? dv.sn : <span className="muted">Not set</span>}</td>
            <td>{st.keys[dv.id] ? <Pill tone="g">Issued</Pill> : <Pill tone="n">None</Pill>}</td>
            <td style={{ display: 'flex', gap: 6 }}><Button size="sm" onClick={() => open(<DeviceForm id={dv.id} />)}>Edit</Button><Button size="sm" variant="tint" onClick={() => makeKey(dv.id)}>{st.keys[dv.id] ? 'New key' : 'Create key'}</Button></td>
          </tr>) : <tr><td colSpan={4} className="muted">No devices yet.</td></tr>}
        </tbody></table></div>
        <Inset>
          <Row label="ZKTeco, eSSL and other ADMS terminals" sub={<>On the device: Comm → Cloud Server Setting. Server address <code>{hostname}</code>, port <code>{port}</code>. Then type the device’s serial number on its record here. The staff code on the terminal must match the staff code in Rollcall.</>} />
          <Row label="Other terminals and integrations" sub={<>POST <code>{host}/api/device/punch</code> with header <code>X-Device-Key</code> and a body like <code>{'{"card":"04:A1:B2:C3","time":"2026-12-07T09:31:00"}'}</code> or <code>{'{"code":1004}'}</code>. Send <code>{'{"punches":[…]}'}</code> to upload punches held offline.</>} />
        </Inset>
        {st.recent.length ? <div><div className="group-title" style={{ marginBottom: 6 }}>Latest punches received</div><div className="table-wrap"><table className="t"><thead><tr><th>Time</th><th>Employee</th><th>From</th><th>Result</th></tr></thead><tbody>
          {st.recent.slice(0, 12).map((p, i) => { const e = p.emp ? empOf(c.S, p.emp) : undefined; return <tr key={`${p.at}-${i}`}>
            <td className="num">{new Date(p.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</td>
            <td>{e ? e.name : <span className="muted">Unknown card or code</span>}</td><td>{p.device || p.src}</td>
            <td><Pill tone={p.result === 'in' ? 'g' : p.result === 'out' ? 'b' : 'o'}>{p.result}</Pill></td>
          </tr>; })}
        </tbody></table></div></div> : null}
      </div>
    </Card>
  );
}

export default function IdCards() {
  const c = useCtx(); const { mode } = useSession();
  const [tab, setTab] = useState<Tab>('enrol');
  const list = active(c.S);
  return <>
    <PageHead title="ID Cards & Devices" sub="Enrol faces, link RFID cards and watch the attendance terminals." actions={<Seg value={tab} options={[['enrol', 'Face & card enrolment'], ['devices', 'Devices'], ['cards', 'ID card designs']]} onChange={setTab} label="ID cards and devices" />} />
    {tab === 'enrol' ? <Enrol list={list} />
      : tab === 'devices' ? <Devices />
      : <Card title="Staff ID cards" sub="The RFID chip in each card is what staff tap at the terminals"><div className="card-body"><div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>{list.slice(0, 8).map(e => <IdCard key={e.id} e={e} S={c.S} today={c.today} />)}</div></div></Card>}
    {mode === 'server' && tab === 'devices' && <ConnectTerminals />}
  </>;
}
