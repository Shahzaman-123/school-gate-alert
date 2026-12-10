import { useState } from 'react';
import { computeStats, loadStudents, seedDemo, setConsent } from '../lib/engine.js';
import { Card, Pill } from '../components/ui.jsx';

export default function Consent() {
  const [students, setStudents] = useState(() => { seedDemo(); return loadStudents(); });
  const stats = computeStats();

  const toggle = (s) => {
    setConsent(s.id, !s.consentSigned);
    setStudents(loadStudents());
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Consent &amp; Data Lock</h1>
        <p className="text-slate-500">Nothing about a child is used until the parent signs the consent form. Data stays with the school and is never shared outside.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs uppercase tracking-wide text-slate-500">Consent coverage</div>
          <div className="mt-1 text-3xl font-bold text-slate-800">{stats.consentPct}%</div>
          <div className="mt-1 text-sm text-slate-500">{stats.consented} of {stats.students} parents signed</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs uppercase tracking-wide text-slate-500">Data lock</div>
          <div className="mt-1 text-3xl font-bold text-emerald-700">ON</div>
          <div className="mt-1 text-sm text-slate-500">School only — never shared outside</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs uppercase tracking-wide text-slate-500">Unsigned forms</div>
          <div className="mt-1 text-3xl font-bold text-amber-600">{stats.students - stats.consented}</div>
          <div className="mt-1 text-sm text-slate-500">These students cannot be scanned</div>
        </div>
      </div>

      <Card title="Parent consent forms">
        <p className="text-sm text-slate-600 mb-3">
          The form says: the school may send gate-scan alerts, absent alerts and homework to the parent's WhatsApp number.
          Until it is signed, the student is locked out of scans, alerts and homework broadcasts.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500 border-b"><th className="py-2 pr-2">Student</th><th className="py-2 pr-2">Class</th><th className="py-2 pr-2">Parent</th><th className="py-2 pr-2">Form</th><th className="py-2"></th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-slate-100">
                  <td className="py-2 pr-2 font-medium">{s.name}</td>
                  <td className="py-2 pr-2">{s.className}</td>
                  <td className="py-2 pr-2">{s.parentName}</td>
                  <td className="py-2 pr-2">{s.consentSigned ? <Pill tone="green">Signed</Pill> : <Pill tone="amber">Not signed</Pill>}</td>
                  <td className="py-2 text-right">
                    <button className="text-emerald-700 underline" onClick={() => toggle(s)}>
                      {s.consentSigned ? 'Mark unsigned' : 'Mark signed'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Data lock — what it means">
        <ul className="list-disc ml-5 space-y-1 text-sm text-slate-600">
          <li>Student names, photos and phone numbers live only in this school's browser storage — there is no server database.</li>
          <li>Messages go only to the parent's own WhatsApp number. Nothing is shared with anyone outside the school.</li>
          <li>Parents can withdraw consent any time — the student is then locked out of scans and alerts immediately.</li>
          <li>Groq (optional AI drafting) receives only the homework lines you type — never the student list or phone numbers.</li>
        </ul>
      </Card>
    </div>
  );
}
