import { useState } from 'react';
import { deleteStudent, loadStudents, saveStudent, seedDemo } from '../lib/engine.js';
import { Card, Empty, Pill } from '../components/ui.jsx';

const BLANK = { id: '', name: '', className: '', parentName: '', parentPhone: '', qrId: '', consentSigned: true };

export default function Students() {
  const [list, setList] = useState(() => { seedDemo(); return loadStudents(); });
  const [form, setForm] = useState(BLANK);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState(null);

  const refresh = () => setList(loadStudents());

  const submit = () => {
    if (!form.name.trim() || !form.className.trim() || !form.parentName.trim() || !form.parentPhone.trim()) {
      setMsg({ ok: false, text: 'Name, class, parent name and parent phone are all required.' });
      return;
    }
    const saved = saveStudent({ ...form, qrId: form.qrId.trim() || `QR-${form.name.trim().toUpperCase().replace(/\s+/g, '')}-${form.className.trim().toUpperCase()}` });
    setMsg({ ok: true, text: `${saved.name} saved (${saved.className}, QR ${saved.qrId}).` });
    setForm(BLANK);
    setEditing(false);
    refresh();
  };

  const edit = (s) => { setForm({ ...s }); setEditing(true); setMsg(null); window.scrollTo(0, 0); };

  const remove = (s) => {
    if (window.confirm(`Delete ${s.name} (${s.className})? Their scans and alerts stay in the log.`)) {
      deleteStudent(s.id);
      setMsg({ ok: true, text: `${s.name} deleted.` });
      refresh();
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Students</h1>
        <p className="text-slate-500">Every student, their class, parent contact and QR ID. A student can only be scanned once the parent has signed the consent form.</p>
      </div>

      <Card title={editing ? 'Edit student' : 'Add a student'}>
        <div className="grid sm:grid-cols-2 gap-3">
          <input className="input" placeholder="Student name (e.g. Ali)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" placeholder="Class (e.g. 4-B)" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} />
          <input className="input" placeholder="Parent name (e.g. Ayesha Khan (Ammi))" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} />
          <input className="input" placeholder="Parent phone (e.g. +92 300 1234567)" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} />
          <input className="input" placeholder="QR ID (auto if empty)" value={form.qrId} onChange={(e) => setForm({ ...form, qrId: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={form.consentSigned} onChange={(e) => setForm({ ...form, consentSigned: e.target.checked })} className="accent-emerald-600" />
            Parent consent form signed
          </label>
        </div>
        <div className="mt-3 flex gap-2">
          <button className="btn-primary" onClick={submit}>{editing ? 'Save changes' : 'Add student'}</button>
          {editing && <button className="btn-secondary" onClick={() => { setForm(BLANK); setEditing(false); }}>Cancel</button>}
        </div>
        {msg && <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{msg.text}</p>}
      </Card>

      <Card title={`All students (${list.length})`}>
        {list.length === 0 ? <Empty text="No students yet — add one above." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b"><th className="py-2 pr-2">Student</th><th className="py-2 pr-2">Class</th><th className="py-2 pr-2">Parent</th><th className="py-2 pr-2">Phone</th><th className="py-2 pr-2">QR ID</th><th className="py-2 pr-2">Consent</th><th className="py-2"></th></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} className="border-b border-slate-100">
                    <td className="py-2 pr-2 font-medium">{s.name}</td>
                    <td className="py-2 pr-2">{s.className}</td>
                    <td className="py-2 pr-2">{s.parentName}</td>
                    <td className="py-2 pr-2">{s.parentPhone}</td>
                    <td className="py-2 pr-2 font-mono text-xs">{s.qrId}</td>
                    <td className="py-2 pr-2">{s.consentSigned ? <Pill tone="green">Signed</Pill> : <Pill tone="amber">Pending</Pill>}</td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <button className="text-emerald-700 underline mr-3" onClick={() => edit(s)}>Edit</button>
                      <button className="text-red-600 underline" onClick={() => remove(s)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
