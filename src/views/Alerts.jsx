import { useState } from 'react';
import { loadAlerts, loadStudents, seedDemo } from '../lib/engine.js';
import { Card, Empty, Pill } from '../components/ui.jsx';

export default function Alerts() {
  const [alerts] = useState(() => { seedDemo(); return loadAlerts(); });
  const [students] = useState(() => loadStudents());
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Parent Alerts</h1>
        <p className="text-slate-500">Every arrival alert sent to a parent on WhatsApp, with the exact message the parent received.</p>
      </div>

      <Card title={`Arrival alerts (${alerts.length})`}>
        {alerts.length === 0 ? <Empty text="No arrival alerts yet — scan a student at the gate first." /> : (
          <div className="space-y-4">
            {alerts.map((a) => {
              const st = byId[a.studentId];
              return (
                <div key={a.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Pill tone="blue">WhatsApp</Pill>
                    <b>{st?.name || '?'}</b><span className="text-slate-500">· {st?.className || ''} · arrived {a.time} · to {a.to}</span>
                  </div>
                  <div className="wa-bubble mt-2 text-sm text-slate-800">{a.message}</div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card title="How arrival alerts work">
        <ol className="list-decimal ml-5 space-y-1 text-sm text-slate-600">
          <li>A gate scan is recorded with the student's QR ID and the time.</li>
          <li>The system builds the alert from the student's name, class and scan time.</li>
          <li>The message goes to the parent's WhatsApp number on file — instantly, no calls needed.</li>
          <li>Parents never have to wonder whether their child reached school: 0 fikr, 0 calls.</li>
        </ol>
      </Card>
    </div>
  );
}
