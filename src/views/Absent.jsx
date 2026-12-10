import { useState } from 'react';
import { ABSENT_CHECK_TIME, loadAbsentAlerts, loadCallTasks, loadStudents, loadSettings, replyAbsent, resolveCallTask, runAbsentCheck, seedDemo } from '../lib/engine.js';
import { Card, Empty, Pill } from '../components/ui.jsx';

export default function Absent() {
  const [students] = useState(() => { seedDemo(); return loadStudents(); });
  const [absent, setAbsent] = useState(() => loadAbsentAlerts());
  const [calls, setCalls] = useState(() => loadCallTasks());
  const [msg, setMsg] = useState(null);
  const settings = loadSettings();

  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const pending = absent.filter((a) => !a.reply);
  const done = absent.filter((a) => a.reply);

  const runCheck = () => {
    const created = runAbsentCheck();
    setAbsent(loadAbsentAlerts());
    setMsg(created.length === 0
      ? { ok: true, text: 'Check complete — no new absent alerts. Everyone with consent either scanned in or was already alerted.' }
      : { ok: true, text: `${ABSENT_CHECK_TIME} AM check done — ${created.length} absent alert${created.length > 1 ? 's' : ''} sent: ${created.map((c) => byId[c.studentId]?.name).join(', ')}.` });
  };

  const reply = (alertId, r) => {
    const res = replyAbsent(alertId, r);
    if (res.error) { setMsg({ ok: false, text: res.error }); return; }
    setAbsent(loadAbsentAlerts());
    setCalls(loadCallTasks());
    setMsg({ ok: true, text: r === 'sick'
      ? `${byId[res.alert.studentId]?.name} is sick — alert resolved, no call needed.`
      : `${byId[res.alert.studentId]?.name} DID go to school but has no scan — admin call task created for ${settings.adminName} (${settings.adminPhone}).` });
  };

  const resolve = (taskId) => {
    resolveCallTask(taskId);
    setCalls(loadCallTasks());
    setMsg({ ok: true, text: 'Admin call marked done.' });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Absent Alerts</h1>
        <p className="text-slate-500">The {ABSENT_CHECK_TIME} AM check: any consenting student with no gate scan gets an absent alert. The parent replies, and a "Nahi! Gaya tha" reply becomes an admin call.</p>
      </div>

      <Card title="Run the 9:00 AM check" action={<button className="btn-primary" onClick={runCheck}>Run absent check</button>}>
        <p className="text-sm text-slate-600">
          The check looks at every student with signed consent. Anyone with no scan today gets one absent alert on WhatsApp.
          Running it twice sends nothing twice — it only alerts students who have not been alerted yet.
        </p>
        {msg && <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{msg.text}</p>}
      </Card>

      {calls.filter((t) => t.status === 'pending').length > 0 && (
        <Card title="Admin call tasks — act now">
          {calls.filter((t) => t.status === 'pending').map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm">
              <Pill tone="red">CALL NOW</Pill>
              <span><b>{byId[t.studentId]?.name}</b> ({byId[t.studentId]?.className}) — parent said the child DID go to school, but there is no gate scan. {settings.adminName} calls {byId[t.studentId]?.parentPhone} straight away.</span>
              <button className="btn-secondary ml-auto" onClick={() => resolve(t.id)}>Mark call done</button>
            </div>
          ))}
        </Card>
      )}

      <Card title={`Awaiting parent reply (${pending.length})`}>
        {pending.length === 0 ? <Empty text="No absent alerts waiting for a reply." /> : (
          <div className="space-y-4">
            {pending.map((a) => {
              const st = byId[a.studentId];
              return (
                <div key={a.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Pill tone="amber">Absent alert</Pill>
                    <b>{st?.name || '?'}</b><span className="text-slate-500">· {st?.className || ''} · sent {a.sentAt} · to {a.to}</span>
                  </div>
                  <div className="wa-bubble mt-2 text-sm text-slate-800">{a.message}</div>
                  <p className="text-xs text-slate-500 mt-2">Parent reply (demo — tap to record what the parent answered):</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <button className="btn-secondary" onClick={() => reply(a.id, 'sick')}>“Haan bimaar hai” — sick</button>
                    <button className="btn-secondary" onClick={() => reply(a.id, 'went')}>“Nahi! Gaya tha” — went, call admin</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card title={`Resolved (${done.length})`}>
        {done.length === 0 ? <Empty text="Nothing resolved yet today." /> : (
          <ul className="space-y-2 text-sm">
            {done.map((a) => (
              <li key={a.id} className="flex items-center gap-2">
                {a.reply === 'sick' ? <Pill tone="green">Sick — resolved</Pill> : <Pill tone="red">Went — admin called</Pill>}
                <span><b>{byId[a.studentId]?.name}</b> · {byId[a.studentId]?.className} · alert {a.sentAt}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
