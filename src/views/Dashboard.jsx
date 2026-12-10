import { useState } from 'react';
import { TODAY_LABEL, computeStats, loadAlerts, loadAbsentAlerts, loadHomeworkLog, loadScans, loadStudents, seedDemo } from '../lib/engine.js';
import { Card, Empty, Pill, Stat } from '../components/ui.jsx';

export default function Dashboard({ go }) {
  const [nonce, setNonce] = useState(0);
  if (nonce === 0) { seedDemo(); setNonce(1); }
  const stats = computeStats();
  const students = loadStudents();
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const scans = loadScans().slice(0, 5);
  const alerts = loadAlerts().slice(0, 3);
  const absent = loadAbsentAlerts().filter((a) => !a.reply);
  const homework = loadHomeworkLog().slice(0, 3);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard — {TODAY_LABEL}</h1>
        <p className="text-slate-500">Gate scan, parent alerts and homework — everything a school day needs, in one place.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Students" value={stats.students} sub={`${stats.consented} with signed consent (${stats.consentPct}%)`} />
        <Stat label="Scanned today" value={stats.scannedToday} sub={`${stats.presentPct}% present`} />
        <Stat label="Absent alerts" value={stats.absentToday} sub={`${stats.pendingReplies} awaiting parent reply`} />
        <Stat label="Homework sent" value={stats.homeworkSent} sub={`${stats.alertsSent} alerts sent today`} />
      </div>

      {stats.pendingCalls > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <b>{stats.pendingCalls} admin call{stats.pendingCalls > 1 ? 's' : ''} pending</b> — a parent said their child DID go to school but no gate scan was found.
          <button className="btn-secondary ml-3" onClick={() => go('absent')}>Open Absent Alerts</button>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Today's flow" action={<button className="btn-secondary" onClick={() => go('scan')}>Open Gate Scan</button>}>
          <ol className="space-y-3 text-sm">
            <li className="flex gap-3"><span className="font-bold text-emerald-700 w-14 shrink-0">08:02</span><span><b>SCAN</b> — Ali (4-B) scanned at the gate, QR OK. Ammi got the WhatsApp alert instantly.</span></li>
            <li className="flex gap-3"><span className="font-bold text-emerald-700 w-14 shrink-0">09:00</span><span><b>ABSENT CHECK</b> — {stats.absentToday} student{stats.absentToday === 1 ? '' : 's'} with no scan got an absent alert. {stats.pendingReplies} still awaiting a reply.</span></li>
            <li className="flex gap-3"><span className="font-bold text-emerald-700 w-14 shrink-0">18:00</span><span><b>HOMEWORK</b> — {stats.homeworkSent} class broadcast{stats.homeworkSent === 1 ? '' : 's'} sent on WhatsApp.</span></li>
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => go('scan')}>Scan a student</button>
            <button className="btn-secondary" onClick={() => go('absent')}>Run 9:00 AM check</button>
            <button className="btn-secondary" onClick={() => go('homework')}>Send homework</button>
          </div>
        </Card>

        <Card title="Latest gate scans" action={<button className="btn-secondary" onClick={() => go('scan')}>View all</button>}>
          {scans.length === 0 ? <Empty text="No scans yet today — scan a student at the gate." /> : (
            <ul className="space-y-2 text-sm">
              {scans.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <Pill tone="green">SCAN OK</Pill>
                  <span><b>{byId[s.studentId]?.name || '?'}</b> · {byId[s.studentId]?.className || ''} · {s.time}</span>
                  <span className="text-slate-400">QR</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Latest parent alerts" action={<button className="btn-secondary" onClick={() => go('alerts')}>View all</button>}>
          {alerts.length === 0 ? <Empty text="No arrival alerts yet today." /> : (
            <ul className="space-y-2 text-sm">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-center gap-2">
                  <Pill tone="blue">WhatsApp</Pill>
                  <span><b>{byId[a.studentId]?.name || '?'}</b> arrived {a.time} — alert sent to {a.to}</span>
                </li>
              ))}
            </ul>
          )}
          {absent.length > 0 && (
            <p className="mt-3 text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
              {absent.length} absent alert{absent.length > 1 ? 's' : ''} waiting for a parent reply.
              <button className="underline ml-1" onClick={() => go('absent')}>Reply now</button>
            </p>
          )}
        </Card>

        <Card title="Homework broadcasts" action={<button className="btn-secondary" onClick={() => go('homework')}>Compose</button>}>
          {homework.length === 0 ? <Empty text="No homework sent yet today." /> : (
            <ul className="space-y-2 text-sm">
              {homework.map((h) => (
                <li key={h.id} className="flex items-center gap-2">
                  <Pill tone="slate">{h.className}</Pill>
                  <span>Sent {h.sentAt} to {h.recipients} parent{h.recipients === 1 ? '' : 's'}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
