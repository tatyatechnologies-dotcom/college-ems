'use client';
/* Roles & access: the permission matrix (view / create / edit / approve per module and role).
   With a server, the users who can sign in are listed and managed below it. */
import { useState } from 'react';
import { useCtx, useMutate, useSession, ROLE_NAMES } from '@/lib/hooks';
import { emp as empOf } from '@/lib/domain';
import { toast, store } from '@/lib/store';
import { api } from '@/lib/api';
import { useApi, refresh } from '@/lib/useApi';
import type { User } from '@/lib/types';
import { Button, Card, Empty, Field, Input, Inset, PageHead, Pill, Row, Select, Switch } from '@/components/ui';
import { useSheet, SheetLayout } from '@/components/Sheet';

const L: [string, string][] = [['v', 'View'], ['c', 'Create'], ['e', 'Edit'], ['a', 'Approve']];
const USERS_URL = '/api/users';

function UserForm({ u }: { u?: User }) {
  const c = useCtx(); const { close } = useSheet();
  const [name, setName] = useState(u?.name || ''); const [email, setEmail] = useState(u?.email || '');
  const [role, setRole] = useState(u?.role || 'staff'); const [empId, setEmp] = useState(u?.emp || '');
  const [pw, setPw] = useState(''); const [on, setOn] = useState(u ? !!u.active : true);
  const save = async () => {
    const body: Record<string, unknown> = { name: name.trim(), role, emp: empId || null };
    try {
      if (u) { if (pw) body.password = pw; body.active = on; await api('PATCH', '/api/users?id=' + u.id, body); }
      else await api('POST', '/api/users', { ...body, email: email.trim(), password: pw });
      close(); refresh(USERS_URL); toast(u ? 'User saved' : 'Login created'); await store.pull(true);
    } catch (e) { toast((e as Error).message); }
  };
  return (
    <SheetLayout title={u ? 'Edit user' : 'Add user'} foot={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>{u ? 'Save' : 'Create login'}</Button></>}>
      <div className="form-grid">
        <Field label="Name" full>{fid => <Input id={fid} type="text" value={name} onChange={ev => setName(ev.target.value)} />}</Field>
        <Field label="Email" full>{fid => <Input id={fid} type="email" value={email} onChange={ev => setEmail(ev.target.value)} disabled={!!u} />}</Field>
        <Field label="Role">{fid => <Select id={fid} value={role} onChange={ev => setRole(ev.target.value)} options={c.S.roles.map(r => [r.id, r.name] as [string, string])} />}</Field>
        <Field label="Linked staff record">{fid => <Select id={fid} value={empId} onChange={ev => setEmp(ev.target.value)} options={[['', 'None'], ...c.S.employees.map(e => [e.id, `${e.name} · ${e.code}`] as [string, string])]} />}</Field>
        <Field label={u ? 'New password (leave empty to keep)' : 'Password'} full>{fid => <Input id={fid} type="password" value={pw} onChange={ev => setPw(ev.target.value)} autoComplete="new-password" placeholder="At least 8 characters" />}</Field>
      </div>
      <p className="muted">Staff with the self-service role see only their own attendance, leave and payslips. Link them to their staff record.</p>
      {u && <Inset><Row label="Can sign in" sub="Switch off to block this login"><Switch checked={on} onChange={setOn} label="Can sign in" /></Row></Inset>}
    </SheetLayout>
  );
}

function Users() {
  const c = useCtx(); const { me } = useSession(); const { open } = useSheet();
  const { data, error } = useApi<{ users: User[] }>(USERS_URL);
  return (
    <Card title="Users" sub="Who can sign in, and with which role" right={<Button size="sm" variant="primary" icon="plus" onClick={() => open(<UserForm />)}>Add user</Button>}>
      {data ? <div className="table-wrap"><table className="t"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Linked staff record</th><th>Status</th><th></th></tr></thead><tbody>
        {data.users.map(u => { const e = u.emp ? empOf(c.S, u.emp) : undefined; return <tr key={u.id}>
          <td><b>{u.name}</b>{u.id === me?.id && <> <Pill tone="b">You</Pill></>}</td><td>{u.email}</td><td>{ROLE_NAMES[u.role] || u.role}</td>
          <td>{e ? e.name : <span className="muted">–</span>}</td>
          <td>{u.active ? <Pill tone="g">Active</Pill> : <Pill tone="r">Disabled</Pill>}</td>
          <td><Button size="sm" onClick={() => open(<UserForm u={u} />)}>Edit</Button></td>
        </tr>; })}
      </tbody></table></div> : <Empty>{error || 'Loading users…'}</Empty>}
    </Card>
  );
}

export default function Roles() {
  const c = useCtx(); const mutate = useMutate(); const { mode } = useSession();
  const toggle = (rid: string, m: string, k: string) => mutate(d => {
    const r = d.roles.find(x => x.id === rid); if (!r) return;
    let p = r.p[m] || ''; p = p.includes(k) ? p.replace(k, '') : p + k;
    if (k !== 'v' && p && !p.includes('v')) p += 'v'; if (k === 'v' && !p.includes('v')) p = '';
    r.p[m] = p;
  });
  return <>
    <PageHead title="Roles & Access" sub="Decide what each role can see and change. Tap a letter to switch it." />
    <div className="toolbar">{L.map(([k, l]) => <Pill key={k} tone="b">{k.toUpperCase()} · {l}</Pill>)}</div>
    <div className="card"><div className="table-wrap" style={{ borderRadius: 'var(--r-lg)' }}><table className="t">
      <thead><tr><th className="stick">Module</th>{c.S.roles.map(r => <th key={r.id} className="c">{r.name}<span className="th-sub">{r.users} {r.users === 1 ? 'user' : 'users'}</span></th>)}</tr></thead>
      <tbody>{(c.S.modules || []).map(m => <tr key={m}><td className="stick"><b>{m}</b></td>{c.S.roles.map(r => <td key={r.id} className="c"><span className="wk">{L.map(([k, l]) => { const on = (r.p[m] || '').includes(k); return (
        <button type="button" key={k} className={on ? 'on' : ''} title={l} aria-pressed={on} aria-label={`${l}: ${m}, ${r.name}`} onClick={() => toggle(r.id, m, k)}>{k.toUpperCase()}</button>
      ); })}</span></td>)}</tr>)}</tbody>
    </table></div></div>
    {mode === 'server' && <Users />}
  </>;
}
