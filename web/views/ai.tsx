'use client';
/* "Write with AI": shown only when the server has an OpenAI-compatible gateway set up (AI_BASE_URL, e.g. OmniRoute).
   The parent decides what to do with the draft; `prompt` can wrap the user's request with extra context. */
import { useRef, useState } from 'react';
import { useSession } from '@/lib/hooks';
import { api } from '@/lib/api';
import { toast } from '@/lib/store';
import { Button, Icon } from '@/components/ui';

export interface AiDraft { title?: string; body: string }
type Kind = 'notice' | 'letter';

export function AiBox({ kind, placeholder, prompt, onDraft }: { kind: Kind; placeholder: string; prompt?: (ask: string) => string; onDraft: (r: AiDraft) => void }) {
  const { ai } = useSession();
  const [ask, setAsk] = useState(''); const [busy, setBusy] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  if (!ai) return null;
  const go = async () => {
    const q = ask;
    if (q.length < 4) { toast('Say what the draft should be about'); inp.current?.focus(); return; }
    setBusy(true);
    try {
      const r = await api<AiDraft>('POST', '/api/ai', { kind, prompt: prompt ? prompt(q) : q });
      onDraft(r);
      toast('Draft ready. Read it through before you use it.');
    } catch (e) { toast((e instanceof Error && e.message) || 'The AI service did not answer'); }
    setBusy(false);
  };
  return (
    <div className="ai-box"><span className="badge bg-p"><Icon n="spark" /></span>
      <input ref={inp} className="inp" value={ask} onChange={ev => setAsk(ev.target.value)} placeholder={placeholder} aria-label="Describe the draft" />
      <Button onClick={go} disabled={busy} aria-busy={busy}>{busy ? 'Writing…' : 'Write with AI'}</Button>
    </div>
  );
}
