'use client';
/* Activity log: every change made in Rollcall, newest first. */
import { useCtx } from '@/lib/hooks';
import { hue, initials } from '@/lib/format';
import { PageHead } from '@/components/ui';

const when = (t: number) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

export default function Activity() {
  const c = useCtx();
  return <>
    <PageHead title="Activity Log" sub="Every change made in Rollcall, newest first." />
    <div className="card"><div className="card-body" style={{ paddingTop: 8 }}>
      {c.S.log.map((l, i) => <div key={`${l.t}-${i}`} className="list-row">
        <span className="avatar" style={{ background: `hsl(${hue(l.who)} 40% 50%)` }}>{initials(l.who)}</span>
        <div className="mid"><b>{l.what}</b><span>{l.who}</span></div>
        <span className="muted num" style={{ whiteSpace: 'nowrap' }}>{when(l.t)}</span>
      </div>)}
    </div></div>
  </>;
}
