// Verification script for SchoolGate Alert.
// Run: node scripts/verify.mjs
// Exits non-zero on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ABSENT_CHECK_TIME, HOMEWORK_SEND_TIME, SEED_HOMEWORK_LINES, SEED_STUDENTS, TODAY,
  absentMessage, arrivalMessage, computeStats, deleteStudent, generateMessage,
  homeworkMessage, loadAbsentAlerts, loadAlerts, loadCallTasks, loadHomeworkLog,
  loadScans, loadStudents, offlineDraft, recordScan, replyAbsent, resetDemo,
  resolveCallTask, runAbsentCheck, saveStudent, seedDemo, sendHomework, setConsent,
  buildGroqRequest, GROQ_MODEL, GROQ_URL,
} from '../src/lib/engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, '..', 'src');
let fail = 0;
let pass = 0;
const check = (name, ok, extra = '') => {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`); }
};

// ---- 1. Seed data (the video's demo day) ----
check('today is pinned to 2026-12-10 (the video day)', TODAY === '2026-12-10');
check('seed: creates 7 students on first call', seedDemo() === true && loadStudents().length === 7);
check('seed: second call is a no-op', seedDemo() === false && loadStudents().length === 7);
const ali = loadStudents().find((s) => s.id === 'st-ali');
check('seed: Ali is in Class 4-B', ali?.className === '4-B');
check('seed: Ali parent is Ammi', /Ammi/.test(ali?.parentName || ''));
check('seed: Ali QR ID is QR-ALI-4B', ali?.qrId === 'QR-ALI-4B');
check('seed: 6 of 7 parents signed consent', loadStudents().filter((s) => s.consentSigned).length === 6);
check('seed: Hassan has NO signed consent (data lock case)', loadStudents().find((s) => s.id === 'st-hassan')?.consentSigned === false);
check('seed: 6 distinct classes', new Set(loadStudents().map((s) => s.className)).size === 6);
check('seed: every student has a parent phone', loadStudents().every((s) => /^\+92/.test(s.parentPhone)));
check('seed: Ali scanned at 08:02', loadScans().some((s) => s.studentId === 'st-ali' && s.time === '08:02'));
check('seed: 4 students scanned today', loadScans().length === 4);
check('seed: 4 arrival alerts sent', loadAlerts().length === 4);
check('seed: arrival alert for Ali mentions 08:02 + pahunch gaya', loadAlerts().some((a) => a.studentId === 'st-ali' && /08:02/.test(a.message) && /pahunch gaya/.test(a.message)));
check('seed: Fatima absent, parent replied sick (resolved)', loadAbsentAlerts().some((a) => a.studentId === 'st-fatima' && a.reply === 'sick' && a.status === 'resolved-sick'));
check('seed: Zain absent, awaiting reply', loadAbsentAlerts().some((a) => a.studentId === 'st-zain' && a.reply === null && a.status === 'sent'));
check('seed: 2 absent alerts total', loadAbsentAlerts().length === 2);
check('seed: homework 4-B sent at 18:00 with the video lines', loadHomeworkLog().some((h) => h.className === '4-B' && h.sentAt === HOMEWORK_SEND_TIME && /page 32, Q1–5/.test(h.message) && /5 sentences/.test(h.message) && /imla yaad karein/.test(h.message)));
check('seed: homework 4-B reached 2 parents (Ali + Zain)', loadHomeworkLog().find((h) => h.className === '4-B')?.recipients === 2);

// ---- 2. Message builders ----
check('arrivalMessage: name + class + time + parent', arrivalMessage(ali, '08:02').includes('Ali') && arrivalMessage(ali, '08:02').includes('4-B') && arrivalMessage(ali, '08:02').includes('08:02') && arrivalMessage(ali, '08:02').includes('Ayesha Khan'));
check('absentMessage: asks about chhutti + both reply options', absentMessage(ali).includes('chhutti') && absentMessage(ali).includes('Haan bimaar hai') && absentMessage(ali).includes('Nahi! Gaya tha') && absentMessage(ali).includes(ABSENT_CHECK_TIME));
check('homeworkMessage: class + all subject lines', homeworkMessage('4-B', SEED_HOMEWORK_LINES).includes('4-B') && homeworkMessage('4-B', SEED_HOMEWORK_LINES).includes('Maths — page 32, Q1–5') && homeworkMessage('4-B', SEED_HOMEWORK_LINES).includes('Urdu — imla yaad karein'));
check('offlineDraft homework: matches template', offlineDraft('homework', { className: '4-B', lines: SEED_HOMEWORK_LINES }) === homeworkMessage('4-B', SEED_HOMEWORK_LINES));
check('offlineDraft absent: matches template', offlineDraft('absent', { parentName: 'X', studentName: 'Ali', className: '4-B' }).includes('chhutti'));

// ---- 3. Stats on seed state ----
{
  const st = computeStats();
  check('stats: 7 students', st.students === 7, JSON.stringify(st));
  check('stats: consent 86%', st.consentPct === 86, String(st.consentPct));
  check('stats: scanned 4, present 57%', st.scannedToday === 4 && st.presentPct === 57, JSON.stringify(st));
  check('stats: absent 2, 1 pending reply', st.absentToday === 2 && st.pendingReplies === 1, JSON.stringify(st));
  check('stats: 0 pending admin calls', st.pendingCalls === 0);
  check('stats: 6 alerts sent today (4 arrival + 2 absent)', st.alertsSent === 6, String(st.alertsSent));
  check('stats: homework sent 1', st.homeworkSent === 1);
  check('stats: classes list sorted', JSON.stringify(st.classes) === JSON.stringify(['2-C', '3-A', '4-A', '4-B', '5-A', '5-B']));
}

// ---- 4. Absent check is idempotent ----
{
  const again = runAbsentCheck();
  check('absent check: second run creates 0 new alerts', again.length === 0, `created ${again.length}`);
  check('absent check: still 2 absent alerts', loadAbsentAlerts().length === 2);
}

// ---- 5. Gate scan flows ----
{
  const kid = saveStudent({ name: 'Test Kid', className: '2-C', parentName: 'Test Parent', parentPhone: '+92 399 0000000', qrId: 'QR-TEST-2C', consentSigned: true });
  const r1 = recordScan(kid.id, '08:30');
  check('scan: new student scans OK', !!r1.scan && r1.scan.time === '08:30');
  check('scan: arrival alert created with the message', !!r1.alert && /pahunch gaya/.test(r1.alert.message) && r1.alert.to === '+92 399 0000000');
  check('scan: duplicate same-day scan rejected', recordScan(kid.id, '08:31').error?.includes('already scanned'));
  check('scan: bad time rejected', recordScan(kid.id, '8:30').error?.includes('HH:MM'));
  check('scan: unknown student rejected', recordScan('st-nope', '08:30').error === 'Student not found.');
  check('scan: no-consent student rejected (data lock)', recordScan('st-hassan', '08:30').error?.includes('consent'));
  deleteStudent(kid.id);
  check('scan: test student deleted', !loadStudents().find((s) => s.id === kid.id));
}

// ---- 6. Absent reply flows ----
{
  // Fresh absent case: new consenting student, no scan → check creates alert.
  const kid2 = saveStudent({ name: 'Late Kid', className: '3-A', parentName: 'Late Parent', parentPhone: '+92 398 0000000', qrId: 'QR-LATE-3A', consentSigned: true });
  const created = runAbsentCheck();
  check('absent check: new unscanned student gets an alert', created.some((a) => a.studentId === kid2.id));
  const alert = loadAbsentAlerts().find((a) => a.studentId === kid2.id);
  const rSick = replyAbsent(alert.id, 'sick');
  check('reply sick: resolves, no call task', rSick.alert.status === 'resolved-sick' && rSick.task === null);
  check('reply sick: double reply rejected', replyAbsent(alert.id, 'sick').error?.includes('already has a reply'));
  check('reply: bad value rejected', replyAbsent(loadAbsentAlerts().find((a) => a.studentId === 'st-zain').id, 'maybe').error?.includes('sick" or "went'));
  // Zain's pending alert: parent says "Nahi! Gaya tha" → admin call task.
  const zainAlert = loadAbsentAlerts().find((a) => a.studentId === 'st-zain');
  const rWent = replyAbsent(zainAlert.id, 'went');
  check('reply went: creates pending admin call task', !!rWent.task && rWent.task.status === 'pending' && rWent.alert.status === 'call-needed');
  check('reply went: call task targets Zain', rWent.task.studentId === 'st-zain');
  const res = resolveCallTask(rWent.task.id);
  check('call task: resolves to done', res.task?.status === 'done');
  check('call task: unknown id rejected', resolveCallTask('call-nope').error === 'Call task not found.');
  deleteStudent(kid2.id);
}

// ---- 7. Homework send ----
{
  const r = sendHomework('3-A', homeworkMessage('3-A', [{ subject: 'Science', detail: 'chapter 5 read' }]), [{ subject: 'Science', detail: 'chapter 5 read' }]);
  check('homework: send creates a log entry', !!r.entry && r.entry.className === '3-A');
  check('homework: recipients = consenting parents in 3-A (Bilal only)', r.entry.recipients === 1, String(r.entry.recipients));
  check('homework: missing message rejected', sendHomework('3-A', '', []).error?.includes('required'));
}

// ---- 8. Students CRUD + consent ----
{
  const s = saveStudent({ name: 'Crud Kid', className: '2-C', parentName: 'Crud Parent', parentPhone: '+92 397 0000000', qrId: 'QR-CRUD-2C', consentSigned: false });
  check('students: save adds', !!loadStudents().find((x) => x.id === s.id));
  saveStudent({ ...s, name: 'Crud Kid Renamed' });
  check('students: save same id edits', loadStudents().find((x) => x.id === s.id)?.name === 'Crud Kid Renamed');
  setConsent(s.id, true);
  check('consent: toggle to signed', loadStudents().find((x) => x.id === s.id)?.consentSigned === true);
  setConsent(s.id, false);
  check('consent: toggle back to unsigned', loadStudents().find((x) => x.id === s.id)?.consentSigned === false);
  deleteStudent(s.id);
  check('students: delete removes', !loadStudents().find((x) => x.id === s.id));
}

// ---- 9. Groq request builder ----
{
  const req = buildGroqRequest('gsk_TESTKEY', 'homework', { className: '4-B', lines: SEED_HOMEWORK_LINES });
  check('groq: URL is api.groq.com chat completions', req.url === GROQ_URL);
  check('groq: model is openai/gpt-oss-120b', req.body.model === GROQ_MODEL);
  check('groq: Authorization Bearer header', req.headers.Authorization === 'Bearer gsk_TESTKEY');
  check('groq: system prompt demands JSON only with a message field', req.body.messages[0].content.includes('JSON ONLY') && req.body.messages[0].content.includes('"message"'));
  check('groq: user message carries class + lines', req.body.messages[1].content.includes('4-B') && req.body.messages[1].content.includes('page 32'));
  const req2 = buildGroqRequest('gsk_TESTKEY', 'parent', { situation: 'child arrived', studentName: 'Ali', className: '4-B', time: '08:02', parentName: 'Ayesha' });
  check('groq: parent kind keeps the student name', req2.body.messages[1].content.includes('Ali'));
}

// ---- 10. generateMessage without a key falls back offline ----
{
  const noKey = await generateMessage({ apiKey: '', kind: 'homework', context: { className: '4-B', lines: SEED_HOMEWORK_LINES } });
  check('generateMessage no-key: source offline', noKey.source === 'offline');
  check('generateMessage no-key: message has the video lines', /page 32, Q1–5/.test(noKey.message) && /imla yaad karein/.test(noKey.message));
}

// ---- 11. Real Groq call with a dummy key → 401, falls back offline (proves the call is live, not mocked) ----
try {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer gsk_dummy_invalid_key_for_verification' },
    body: JSON.stringify({ model: GROQ_MODEL, max_tokens: 5, messages: [{ role: 'user', content: 'Hi.' }] }),
  });
  check('groq live probe: dummy key rejected with 401 (call reaches Groq)', res.status === 401, `got HTTP ${res.status}`);
} catch (e) {
  console.log(`NOTE  groq live probe: network unreachable (${e.message}) — call path verified by request shape only`);
}
{
  const badKey = await generateMessage({ apiKey: 'gsk_dummy_invalid_key_for_verification', kind: 'homework', context: { className: '4-B', lines: SEED_HOMEWORK_LINES } });
  check('generateMessage bad-key: falls back offline', badKey.source === 'offline' && badKey.error);
}

// ---- 12. Reset restores the demo ----
{
  resetDemo();
  check('reset: back to 7 students', loadStudents().length === 7);
  check('reset: back to 4 scans, 2 absent alerts', loadScans().length === 4 && loadAbsentAlerts().length === 2);
}

// ---- 13. No secrets in source ----
let secretHit = null;
const walk = (dir) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(js|jsx|css|html)$/.test(f.name)) {
      const txt = fs.readFileSync(p, 'utf8');
      if (/gsk_[A-Za-z0-9]{5,}/.test(txt) || /sk-(live|proj|test)-[A-Za-z0-9]{5,}/.test(txt)) secretHit = p;
    }
  }
};
walk(SRC);
check('no secrets/API keys in source', secretHit === null, secretHit || '');

// ---- 14. No dangerouslySetInnerHTML (no raw-HTML injection path) ----
let rawHtml = null;
const walk2 = (dir) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk2(p);
    else if (/\.(js|jsx)$/.test(f.name) && fs.readFileSync(p, 'utf8').includes('dangerouslySetInnerHTML')) rawHtml = p;
  }
};
walk2(SRC);
check('no dangerouslySetInnerHTML anywhere', rawHtml === null, rawHtml || '');

console.log(`\n${pass} passed, ${fail} failed.`);
process.exit(fail ? 1 : 0);
