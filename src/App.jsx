import { useEffect, useState } from 'react';
import { loadSettings, seedDemo } from './lib/engine.js';
import Dashboard from './views/Dashboard.jsx';
import Students from './views/Students.jsx';
import GateScan from './views/GateScan.jsx';
import Alerts from './views/Alerts.jsx';
import Absent from './views/Absent.jsx';
import Homework from './views/Homework.jsx';
import Consent from './views/Consent.jsx';
import Settings from './views/Settings.jsx';

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'students', label: 'Students' },
  { id: 'scan', label: 'Gate Scan' },
  { id: 'alerts', label: 'Parent Alerts' },
  { id: 'absent', label: 'Absent Alerts' },
  { id: 'homework', label: 'Homework' },
  { id: 'consent', label: 'Consent & Data Lock' },
  { id: 'settings', label: 'Settings' },
];

function viewFromHash() {
  const h = (window.location.hash || '#dashboard').replace('#', '');
  return NAV.some((n) => n.id === h) ? h : 'dashboard';
}

export default function App() {
  const [view, setView] = useState(viewFromHash);
  const [settings, setSettings] = useState(() => loadSettings());

  useEffect(() => {
    seedDemo();
    const onHash = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (v) => {
    window.location.hash = v;
    setView(v);
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen bg-[#f6fbf7] text-slate-800">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 no-print">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-lg">SG</div>
          <div>
            <div className="font-bold leading-tight">SchoolGate Alert</div>
            <div className="text-xs text-slate-400 leading-tight">Gate scan · parent alerts · homework on WhatsApp</div>
          </div>
          <div className="flex-1" />
          <span className="hidden sm:inline text-xs text-slate-400">English UI · localStorage only · Groq optional</span>
        </div>
        <nav className="max-w-6xl mx-auto px-4 pb-2 flex gap-1.5 overflow-x-auto">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${view === n.id ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {n.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {view === 'dashboard' && <Dashboard go={go} />}
        {view === 'students' && <Students />}
        {view === 'scan' && <GateScan />}
        {view === 'alerts' && <Alerts />}
        {view === 'absent' && <Absent />}
        {view === 'homework' && <Homework />}
        {view === 'consent' && <Consent />}
        {view === 'settings' && <Settings settings={settings} onSettings={setSettings} />}
      </main>

      <footer className="max-w-6xl mx-auto px-4 pb-8 text-center text-xs text-slate-400">
        SchoolGate Alert — 0 fikr, 0 calls. Your school data stays in this browser.
        <div className="text-slate-300 mt-1">SchoolGate Alert — school ka hisaab, maa baap ki fikr khatam.</div>
      </footer>
    </div>
  );
}
