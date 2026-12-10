import { useState } from 'react';
import { HOMEWORK_SEND_TIME, SEED_HOMEWORK_LINES, computeStats, generateMessage, homeworkMessage, loadHomeworkLog, loadSettings, loadStudents, sendHomework, seedDemo } from '../lib/engine.js';
import { Card, Empty, Pill } from '../components/ui.jsx';

export default function Homework() {
  const [students] = useState(() => { seedDemo(); return loadStudents(); });
  const [log, setLog] = useState(() => loadHomeworkLog());
  const [settings] = useState(() => loadSettings());
  const stats = computeStats();
  const [className, setClassName] = useState('4-B');
  const [lines, setLines] = useState(SEED_HOMEWORK_LINES.map((l) => ({ ...l })));
  const [message, setMessage] = useState(homeworkMessage('4-B', SEED_HOMEWORK_LINES));
  const [draftInfo, setDraftInfo] = useState(null);
  const [drafting, setDrafting] = useState(false);
  const [sentMsg, setSentMsg] = useState(null);

  const updateLine = (i, key, value) => {
    const next = lines.map((l, j) => (j === i ? { ...l, [key]: value } : l));
    setLines(next);
    setMessage(homeworkMessage(className, next));
  };
  const addLine = () => {
    const next = [...lines, { subject: '', detail: '' }];
    setLines(next);
    setMessage(homeworkMessage(className, next));
  };
  const removeLine = (i) => {
    const next = lines.filter((_, j) => j !== i);
    setLines(next);
    setMessage(homeworkMessage(className, next));
  };
  const changeClass = (c) => {
    setClassName(c);
    setMessage(homeworkMessage(c, lines));
  };

  const draftWithAi = async () => {
    if (drafting) return;
    setDrafting(true);
    setDraftInfo(null);
    const clean = lines.filter((l) => l.subject.trim() && l.detail.trim());
    const r = await generateMessage({ apiKey: settings.groqKey, kind: 'homework', context: { className, lines: clean } });
    setMessage(r.message);
    setDraftInfo({ source: r.source, error: r.error });
    setDrafting(false);
  };

  const send = () => {
    const clean = lines.filter((l) => l.subject.trim() && l.detail.trim());
    const r = sendHomework(className, message.trim(), clean);
    if (r.error) { setSentMsg({ ok: false, text: r.error }); return; }
    setLog(loadHomeworkLog());
    setSentMsg({ ok: true, text: `Homework sent for ${className} at ${HOMEWORK_SEND_TIME} — ${r.entry.recipients} parent${r.entry.recipients === 1 ? '' : 's'} on WhatsApp.` });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Homework</h1>
        <p className="text-slate-500">Compose the day's homework per class and send it on WhatsApp at {HOMEWORK_SEND_TIME}. Groq can draft the message; without a key the template below is used.</p>
      </div>

      <Card title="Compose today's homework">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-sm text-slate-600 block mb-1">Class</label>
            <select className="input" value={className} onChange={(e) => changeClass(e.target.value)}>
              {stats.classes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm text-slate-600 block mb-1">Send time</label>
            <input className="input" value={HOMEWORK_SEND_TIME} disabled />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {lines.map((l, i) => (
            <div key={i} className="flex gap-2">
              <input className="input" placeholder="Subject (e.g. Maths)" value={l.subject} onChange={(e) => updateLine(i, 'subject', e.target.value)} />
              <input className="input" placeholder="Detail (e.g. page 32, Q1–5)" value={l.detail} onChange={(e) => updateLine(i, 'detail', e.target.value)} />
              <button className="btn-secondary shrink-0" onClick={() => removeLine(i)}>Remove</button>
            </div>
          ))}
          <button className="btn-secondary" onClick={addLine}>+ Add a subject</button>
        </div>

        <label className="text-sm text-slate-600 block mt-4 mb-1">WhatsApp message preview (edit freely)</label>
        <textarea className="input" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={draftWithAi} disabled={drafting}>{drafting ? 'Drafting…' : 'Draft with Groq AI'}</button>
          <button className="btn-primary" onClick={send}>Send homework broadcast</button>
        </div>
        {draftInfo && (
          <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${draftInfo.source === 'groq' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
            {draftInfo.source === 'groq' ? 'Drafted live by Groq (openai/gpt-oss-120b).' : 'Offline template used.'} {draftInfo.error || ''}
          </p>
        )}
        {sentMsg && <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${sentMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{sentMsg.text}</p>}
        <div className="mt-3">
          <p className="text-xs text-slate-500 mb-1">What parents see:</p>
          <div className="wa-bubble text-sm text-slate-800 whitespace-pre-line">{message}</div>
        </div>
      </Card>

      <Card title={`Sent broadcasts (${log.length})`}>
        {log.length === 0 ? <Empty text="No homework sent yet today." /> : (
          <div className="space-y-4">
            {log.map((h) => (
              <div key={h.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Pill tone="slate">{h.className}</Pill>
                  <span className="text-slate-500">sent {h.sentAt} · {h.recipients} parent{h.recipients === 1 ? '' : 's'}</span>
                </div>
                <div className="wa-bubble mt-2 text-sm text-slate-800 whitespace-pre-line">{h.message}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="print-area rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Homework — {className} — {new Date().toLocaleDateString('en-GB')}</h2>
        <ul className="mt-2 list-disc ml-5 text-sm">
          {lines.filter((l) => l.subject.trim()).map((l, i) => <li key={i}><b>{l.subject}:</b> {l.detail}</li>)}
        </ul>
        <p className="text-xs text-slate-500 mt-3">Printed from SchoolGate Alert — homework broadcast log.</p>
      </div>
      <button className="btn-secondary no-print" onClick={() => window.print()}>Print today's homework</button>
    </div>
  );
}
