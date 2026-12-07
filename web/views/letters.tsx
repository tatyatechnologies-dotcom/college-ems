'use client';
/* Letters: HR letters filled in from employee records, or a custom one drafted with AI. */
import { useEffect, useRef, useState } from 'react';
import { useCtx, useSession } from '@/lib/hooks';
import { active, emp, shiftOf } from '@/lib/domain';
import { inr, nice, t12 } from '@/lib/format';
import { copyText } from '@/lib/actions';
import { toast } from '@/lib/store';
import type { Employee, State } from '@/lib/types';
import { Button, Card, Empty, Field, Icon, PageHead, Select } from '@/components/ui';
import { AiBox } from './ai';

type Tpl = (e: Employee, S: State, today: string) => string;
const LETTERS: Record<string, [string, Tpl]> = {
  appointment: ['Appointment letter', (e, S, today) => { const c = S.college, sh = shiftOf(S, e); return `Date: ${nice(today)}\n\nTo,\n${e.name}\n\nSubject: Appointment as ${e.desig}\n\nDear ${e.name},\n\nWe are pleased to appoint you as ${e.desig} in the Department of ${e.dept} at ${c.name}, with effect from ${nice(e.doj)}.\n\nYour ${e.salaryType === 'hourly' ? 'remuneration will be ' + inr(e.salary) + ' per lecture hour' : 'monthly gross salary will be ' + inr(e.salary)}, subject to statutory deductions. You will be on probation for one year from the date of joining. Your working hours follow the ${sh.name} shift${sh.start ? ' (' + t12(sh.start) + ' to ' + t12(sh.end) + ')' : ''}.\n\nPlease sign and return a copy of this letter as your acceptance.\n\nFor ${c.name}\n\n\nPrincipal`; }],
  experience: ['Experience certificate', (e, S, today) => { const c = S.college; return `Date: ${nice(today)}\n\nTO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that ${e.name} (Staff code ${e.code}) has been working with ${c.name} as ${e.desig} in the Department of ${e.dept} since ${nice(e.doj)}.\n\nDuring this period we found ${e.name} sincere, punctual and dedicated to the responsibilities entrusted.\n\nWe wish ${e.name} every success.\n\nFor ${c.name}\n\n\nRegistrar`; }],
  salary: ['Salary certificate', (e, S, today) => { const c = S.college; return `Date: ${nice(today)}\n\nTO WHOMSOEVER IT MAY CONCERN\n\nThis is to certify that ${e.name} (Staff code ${e.code}) is a permanent employee of ${c.name}, working as ${e.desig} in the Department of ${e.dept} since ${nice(e.doj)}.\n\nThe present gross monthly salary is ${inr(e.salary)}.\n\nThis certificate is issued on request for submission to the bank.\n\nFor ${c.name}\n\n\nAccounts Officer`; }],
  relieving: ['Relieving letter', (e, S, today) => { const c = S.college; return `Date: ${nice(today)}\n\nTo,\n${e.name}\n\nSubject: Relieving letter\n\nWith reference to your resignation, you are relieved from your duties as ${e.desig}, Department of ${e.dept}, at the close of working hours on ${nice(today)}.\n\nAll dues have been settled and no amount is outstanding. We thank you for your service to ${c.name}.\n\nFor ${c.name}\n\n\nPrincipal`; }],
};

export default function View() {
  const c = useCtx(); const { ai } = useSession();
  const [k, setK] = useState('appointment'); const [pick, setPick] = useState('');
  /* An AI draft replaces the template text and makes the letter editable. `n` remounts the paper for each new draft,
     so React sets its text once and then leaves the user's edits alone. */
  const [draft, setDraft] = useState<{ n: number; body: string } | null>(null);
  const paper = useRef<HTMLDivElement>(null);
  const draftN = draft?.n;
  useEffect(() => { if (draftN) paper.current?.focus(); }, [draftN]);

  const list = active(c.S);
  const fallback = list[3] || list[0];
  const e = (pick && emp(c.S, pick)) || fallback;
  if (!e) return <><PageHead title="Letters" sub="HR letters filled in from employee records." /><Card><Empty>Add employees first, then their letters appear here.</Empty></Card></>;
  const [name, tpl] = LETTERS[k];
  const text = tpl(e, c.S, c.today);

  const copy = () => copyText(paper.current?.textContent ?? text, () => toast('Letter copied'), () => toast('Copy is blocked here. Select the table and copy it.'));
  const aiPrompt = (ask: string) => `Letter for ${e.name}, ${e.desig}, ${e.dept} department, staff code ${e.code}, joined ${nice(e.doj)}. Request: ${ask}`;

  return <>
    <PageHead title="Letters" sub="HR letters filled in from employee records." />
    <div className="grid cols-2 letters-grid">
      <Card title="Template" style={{ alignSelf: 'start' }}>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Object.entries(LETTERS).map(([key, [n]]) => (
            <button type="button" key={key} className={`chip ${k === key ? 'on' : ''}`} aria-pressed={k === key} style={{ justifyContent: 'flex-start', padding: '9px 14px' }} onClick={() => { setK(key); setDraft(null); }}><Icon n="doc" />{n}</button>
          ))}
          <Field label="Employee">{id => <Select id={id} value={e.id} onChange={ev => { setPick(ev.target.value); setDraft(null); }} options={list.map(x => [x.id, `${x.name} · ${x.dept}`] as [string, string])} />}</Field>
          {ai && <><div className="group-title" style={{ marginTop: 4 }}>Or write a custom letter</div>
            <AiBox kind="letter" placeholder="e.g. Appreciation for running the NAAC visit" prompt={aiPrompt} onDraft={r => setDraft(d => ({ n: (d?.n || 0) + 1, body: r.body }))} /></>}
        </div>
      </Card>
      <Card title={name} right={<Button size="sm" variant="primary" icon="copy" onClick={copy}>Copy text</Button>}>
        <div className="card-body">
          {draft
            ? <div key={draft.n} ref={paper} className="paper letter" id="letter-text" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Letter text" tabIndex={0}>{draft.body}</div>
            : <div ref={paper} className="paper letter" id="letter-text">{text}</div>}
        </div>
      </Card>
    </div>
  </>;
}
