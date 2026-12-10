import { useState } from 'react';
import { TODAY_LABEL, loadAlerts, loadScans, loadStudents, recordScan, seedDemo } from '../lib/engine.js';
import { Card, Empty, Pill } from '../components/ui.jsx';

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function GateScan() {
  const [students] = useState(() => { seedDemo(); return loadStudents(); });
  const [scans, setScans] = useState(() => loadScans());
  const [selected, setSelected] = useState('');
  const [time, setTime] = useState(nowTime);
  const [result, setResult] = useState(null);

  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const unscanned = students.filter((s) => !scans.some((x) => x.studentId === s.id));

  const scan = () => {
    if (!selected) { setResult({ ok: false, text: 'Pick a student first.' }); return; }
    const r = recordScan(selected, time || nowTime());
    if (r.error) { setResult({ ok: false, text: r.error }); return; }
    setScans(loadScans());
    setResult({ ok: true, scan: r.scan, alert: r.alert, student: byId[selected] });
    setSelected('');
  };

  const scanByQr = (qr) => {
    const st = students.find((s) => s.qrId.toLowerCase() === qr.trim().toLowerCase());
    if (!st) { setResult({ ok: false, text: `No student with QR ID "${qr}".` }); return; }
    const r = recordScan(st.id, time || nowTime());
    if (r.error) { setResult({ ok: false, text: r.error }); return; }
    setScans(loadScans());
    setResult({ ok: true, scan: r.scan, alert: r.alert, student: st });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Gate Scan</h1>
        <p className="text-slate-500">{TODAY_LABEL} — scan a student's ID card QR at the gate. The parent gets the WhatsApp arrival alert instantly.</p>
      </div>

      <Card title="Scan at the gate">
        <div className="grid sm:grid-cols-3 gap-3">
          <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="">— Pick a student —</option>
            {unscanned.map((s) => (
              <option key={s.id} value={s.id}>{s.name} · {s.className}{s.consentSigned ? '' : ' (no consent!)'}</option>
            ))}
          </select>
          <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <button className="btn-primary" onClick={scan}>Scan — SCAN OK</button>
        </div>
        <p className="text-xs text-slate-400 mt-2">Or type a QR ID and press Enter — the scanner reads the card the same way.</p>
        <form
          onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.target).get('qr'); if (v) scanByQr(String(v)); e.target.reset(); }}
          className="mt-2 flex gap-2"
        >
          <input name="qr" className="input font-mono" placeholder="QR ID, e.g. QR-ALI-4B" />
          <button className="btn-secondary" type="submit">Scan by QR</button>
        </form>

        {result && result.ok && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2">
              <Pill tone="green">SCAN OK</Pill>
              <b className="text-slate-800">{result.student.name} · {result.student.className} · {result.scan.time}</b>
            </div>
            <p className="text-sm text-slate-600 mt-2">Arrival alert sent to {result.student.parentName} on WhatsApp ({result.alert.to}):</p>
            <div className="wa-bubble mt-2 text-sm text-slate-800">{result.alert.message}</div>
          </div>
        )}
        {result && !result.ok && (
          <p className="mt-4 text-sm rounded-lg px-3 py-2 bg-amber-50 text-amber-800">{result.text}</p>
        )}
      </Card>

      <Card title={`Today's scans (${scans.length})`}>
        {scans.length === 0 ? <Empty text="No scans yet today." /> : (
          <ul className="space-y-2 text-sm">
            {scans.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <Pill tone="green">SCAN OK</Pill>
                <span><b>{byId[s.studentId]?.name || '?'}</b> · {byId[s.studentId]?.className || ''} · {s.time} · {s.method}</span>
                <span className="text-slate-400">— alert sent to parent</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-slate-400 mt-3">Students still to scan: {unscanned.length ? unscanned.map((s) => `${s.name} (${s.className})`).join(', ') : 'none — everyone is in.'}</p>
      </Card>

      <Card title="How the gate flow works">
        <ol className="list-decimal ml-5 space-y-1 text-sm text-slate-600">
          <li>Student shows their ID card QR at the gate.</li>
          <li>The scan is logged with the exact time.</li>
          <li>The parent gets an instant WhatsApp alert: name, class and arrival time.</li>
          <li>Students with no scan by 9:00 AM get the absent alert instead (see Absent Alerts).</li>
          <li>Students without a signed parent consent form cannot be scanned — data lock.</li>
        </ol>
      </Card>
    </div>
  );
}
