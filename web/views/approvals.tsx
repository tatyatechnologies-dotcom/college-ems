'use client';
/* Approvals: leave, attendance corrections and salary advances raised from the staff app. */
import { useState } from 'react';
import { useCtx } from '@/lib/hooks';
import { pending } from '@/lib/domain';
import { Empty, PageHead, Seg } from '@/components/ui';
import { ReqRow } from './shared';

type Tab = 'pending' | 'done';

export default function Approvals() {
  const c = useCtx();
  const [tab, setTab] = useState<Tab>('pending');
  const list = c.S.requests.filter(r => (tab === 'pending' ? r.status === 'pending' : r.status !== 'pending'));
  return <>
    <PageHead title="Approvals" sub="Leave, attendance corrections and salary advances raised from the staff app."
      actions={<Seg value={tab} options={[['pending', `Waiting (${pending(c.S).length})`], ['done', 'Decided']]} onChange={setTab} label="Requests" />} />
    <div className="card"><div className="card-body" style={{ paddingTop: 8 }}>
      {list.length ? list.map(r => <ReqRow key={r.id} r={r} />) : <Empty>{tab === 'pending' ? 'Nothing is waiting. New requests from staff appear here.' : 'No decisions yet.'}</Empty>}
    </div></div>
  </>;
}
