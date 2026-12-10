import { useState } from 'react';
import { loadSettings, resetDemo, saveSettings, testGroqConnection } from '../lib/engine.js';
import { Card } from '../components/ui.jsx';

export default function Settings({ settings, onSettings }) {
  const [form, setForm] = useState(settings);
  const [savedMsg, setSavedMsg] = useState(null);
  const [testMsg, setTestMsg] = useState(null);
  const [testing, setTesting] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [resetMsg, setResetMsg] = useState(null);

  const save = () => {
    const clean = { ...form, groqKey: form.groqKey.trim(), schoolName: form.schoolName.trim() || 'My School' };
    saveSettings(clean);
    onSettings(clean);
    setSavedMsg('Settings saved — stored only in this browser, never in code.');
  };

  const test = async () => {
    if (testing) return;
    setTesting(true);
    setTestMsg(null);
    const r = await testGroqConnection(form.groqKey.trim());
    setTestMsg(r);
    setTesting(false);
  };

  const reset = () => {
    if (window.confirm('Reset all SchoolGate data back to the demo (Ali, 7 students, today\'s scans and alerts)?')) {
      resetDemo();
      setResetMsg('Demo data restored — reload the page to see it.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        <p className="text-slate-500">School profile, Groq key and your data. Everything here stays in this browser only.</p>
      </div>

      <Card title="School profile">
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-sm text-slate-600 block mb-1">School name</label>
            <input className="input" value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} />
          </div>
          <div>
            <label className="text-sm text-slate-600 block mb-1">Admin name</label>
            <input className="input" value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} />
          </div>
          <div>
            <label className="text-sm text-slate-600 block mb-1">Admin phone</label>
            <input className="input" value={form.adminPhone} onChange={(e) => setForm({ ...form, adminPhone: e.target.value })} />
          </div>
        </div>
        <button className="btn-primary mt-3" onClick={save}>Save settings</button>
        {savedMsg && <p className="mt-3 text-sm rounded-lg px-3 py-2 bg-emerald-50 text-emerald-700">{savedMsg}</p>}
      </Card>

      <Card title="Groq API key (live AI drafts)">
        <p className="text-sm text-slate-600">
          Without a key, homework and parent messages are drafted from built-in templates (they work fully).
          With a key, Groq drafts them live (model <code className="bg-slate-100 px-1 rounded">openai/gpt-oss-120b</code>).
          Get a key free at <span className="font-medium text-slate-800">console.groq.com</span> — paste it here, never share it.
        </p>
        <div className="mt-3 flex gap-2">
          <input type={showKey ? 'text' : 'password'} value={form.groqKey} autoComplete="off" spellCheck={false}
            onChange={(e) => setForm({ ...form, groqKey: e.target.value })}
            placeholder="gsk_…" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          <button className="btn-secondary" onClick={() => setShowKey(!showKey)}>{showKey ? 'Hide' : 'Show'}</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={save}>Save settings</button>
          <button className="btn-secondary" onClick={test} disabled={testing}>{testing ? 'Testing…' : 'Test Groq connection'}</button>
          {form.groqKey && <button className="btn-secondary" onClick={() => { setForm({ ...form, groqKey: '' }); }}>Remove key</button>}
        </div>
        {testMsg && <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${testMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{testMsg.message}</p>}
      </Card>

      <Card title="Your data">
        <p className="text-sm text-slate-600">Students, scans, alerts, homework and consent live in this browser's localStorage. Nothing is sent to any server except Groq — and only when you add a key and press "Draft with Groq AI".</p>
        <button className="btn-secondary mt-3" onClick={reset}>Reset demo data</button>
        {resetMsg && <p className="mt-3 text-sm rounded-lg px-3 py-2 bg-emerald-50 text-emerald-700">{resetMsg}</p>}
      </Card>

      <Card title="About this app">
        <p className="text-sm text-slate-600">
          SchoolGate Alert is built from the M digital developer TikTok reel ("Day 6/100 — 100 Days of AI Automation"):
          gate QR scan, instant parent alert, 9:00 AM absent alert, 6:00 PM homework on WhatsApp — with parent consent
          and a data lock. Demo data shows Thursday 10 December 2026, the video's own day.
        </p>
      </Card>
    </div>
  );
}
