'use client';
/* Announcements: notices go to the staff app the moment they are published. */
import { useState } from 'react';
import { useCtx, useMutate } from '@/lib/hooks';
import { depts } from '@/lib/domain';
import { nice, uid } from '@/lib/format';
import { toast } from '@/lib/store';
import type { Announcement, Tone } from '@/lib/types';
import { Button, Card, Empty, Field, Input, PageHead, Pill, Seg, Select } from '@/components/ui';
import { SheetLayout, useSheet } from '@/components/Sheet';
import { AiBox } from './ai';

type Tab = 'all' | 'Published' | 'Draft';
const TONE: Record<string, Tone> = { General: 'b', Exam: 'p', Event: 'g', Emergency: 'r' };

function NoteForm() {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const [title, setTitle] = useState(''); const [cat, setCat] = useState('General');
  const [aud, setAud] = useState('All staff'); const [body, setBody] = useState('');
  const save = (status: Announcement['status']) => {
    if (!title) { toast('Add a title'); return; }
    mutate(d => { d.announcements.unshift({ id: 'a' + uid(), title, body, cat, audience: aud, status, on: c.today }); },
      status === 'Published' ? 'Published' : 'Draft saved', `${status === 'Published' ? 'Published' : 'Drafted'} announcement “${title}”`);
    close();
  };
  return (
    <SheetLayout title="New announcement" foot={<><Button onClick={() => save('Draft')}>Save draft</Button><Button variant="primary" onClick={() => save('Published')}>Publish</Button></>}>
      <AiBox kind="notice" placeholder="What is it about? e.g. Campus closed Monday for elections, classes move online" onDraft={r => { if (r.title) setTitle(r.title); setBody(r.body); }} />
      <div className="form-grid">
        <Field label="Title" full>{id => <Input id={id} value={title} onChange={ev => setTitle(ev.target.value)} placeholder="e.g. Staff meeting on Friday" />}</Field>
        <Field label="Category">{id => <Select id={id} value={cat} onChange={ev => setCat(ev.target.value)} options={['General', 'Exam', 'Event', 'Emergency']} />}</Field>
        <Field label="Send to">{id => <Select id={id} value={aud} onChange={ev => setAud(ev.target.value)} options={['All staff', 'Teaching', 'Non-teaching', 'Support', 'Hostel', ...depts(c.S)]} />}</Field>
        <Field label="Message" full>{id => <textarea className="inp" id={id} rows={6} value={body} onChange={ev => setBody(ev.target.value)} />}</Field>
      </div>
    </SheetLayout>
  );
}

function NoteDel({ id }: { id: string }) {
  const c = useCtx(); const mutate = useMutate(); const { close } = useSheet();
  const a = c.S.announcements.find(x => x.id === id);
  if (!a) return <SheetLayout title="Delete announcement?"><Empty>This announcement has already been removed.</Empty></SheetLayout>;
  const yes = () => { mutate(d => { d.announcements = d.announcements.filter(x => x.id !== id); }, 'Deleted', `Deleted announcement “${a.title}”`); close(); };
  return (
    <SheetLayout title="Delete announcement?" foot={<><Button onClick={close}>Keep it</Button><Button variant="danger" onClick={yes}>Delete</Button></>}>
      <p>“{a.title}” will be removed from the staff app.</p>
    </SheetLayout>
  );
}

export default function View() {
  const c = useCtx(); const mutate = useMutate(); const { open } = useSheet();
  const [tab, setTab] = useState<Tab>('all');
  const list = c.S.announcements.filter(a => tab === 'all' || a.status === tab);
  const publish = (a: Announcement) => mutate(d => { const x = d.announcements.find(y => y.id === a.id); if (x) { x.status = 'Published'; x.on = c.today; } }, 'Published', `Published announcement “${a.title}”`);
  return <>
    <PageHead title="Announcements" sub="Notices go to the staff app the moment you publish them." actions={<>
      <Seg value={tab} options={[['all', 'All'], ['Published', 'Published'], ['Draft', 'Drafts']]} onChange={setTab} label="Show announcements" />
      <Button variant="primary" icon="plus" onClick={() => open(<NoteForm />)}>New announcement</Button>
    </>} />
    <div className="grid cols-eq">
      {list.length ? list.map(a => (
        <Card key={a.id} title={<><Pill tone={TONE[a.cat] || 'n'}>{a.cat}</Pill><Pill tone={a.status === 'Published' ? 'g' : 'n'}>{a.status}</Pill><span className="sub" style={{ marginLeft: 'auto' }}>{nice(a.on)}</span></>}>
          <div className="card-body"><h2 style={{ fontSize: 16, marginBottom: 6 }}>{a.title}</h2><p className="muted">{a.body}</p><p style={{ marginTop: 10, fontSize: 12.5 }}><b>To:</b> {a.audience}</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              {a.status === 'Draft' && <Button size="sm" variant="primary" onClick={() => publish(a)}>Publish</Button>}
              <Button size="sm" variant="danger" onClick={() => open(<NoteDel id={a.id} />)}>Delete</Button>
            </div>
          </div>
        </Card>
      )) : <Card><Empty>Nothing here yet.</Empty></Card>}
    </div>
  </>;
}
