// SchoolGate Alert engine — school gate scan + parent WhatsApp alerts + homework.
// From the M digital developer TikTok reel (@m.digital.develop, "Day 6/100 —
// 100 Days of AI Automation", 9 Dec 2026): gate QR scan, instant arrival
// alert to Ammi, 9:00 AM absent alert, 6:00 PM homework on WhatsApp.
// No API key lives in this file. The Groq key is entered by the user in
// Settings and kept in localStorage only; without a key the offline engine
// below drafts every message from templates.

export const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODEL = 'openai/gpt-oss-120b';

// Demo "today" is pinned to the video's date: Thursday 10 December 2026.
export const TODAY = '2026-12-10';
export const TODAY_LABEL = 'Thursday, 10 December 2026';
export const ABSENT_CHECK_TIME = '09:00';
export const HOMEWORK_SEND_TIME = '18:00';

export const DEFAULT_SCHOOL = {
  name: 'Muslim Model School',
  adminName: 'Mr. Ahmed Raza',
  adminPhone: '+92 321 5550192',
};

export const SEED_STUDENTS = [
  { id: 'st-ali', name: 'Ali', className: '4-B', parentName: 'Ayesha Khan (Ammi)', parentPhone: '+92 300 1234567', qrId: 'QR-ALI-4B', consentSigned: true },
  { id: 'st-bilal', name: 'Bilal', className: '3-A', parentName: 'Rashid Ahmed (Abbu)', parentPhone: '+92 301 2345678', qrId: 'QR-BILAL-3A', consentSigned: true },
  { id: 'st-fatima', name: 'Fatima', className: '4-A', parentName: 'Sana Malik (Ammi)', parentPhone: '+92 302 3456789', qrId: 'QR-FATIMA-4A', consentSigned: true },
  { id: 'st-hassan', name: 'Hassan', className: '5-B', parentName: 'Imran Sheikh (Abbu)', parentPhone: '+92 303 4567890', qrId: 'QR-HASSAN-5B', consentSigned: false },
  { id: 'st-maryam', name: 'Maryam', className: '2-C', parentName: 'Nadia Hussain (Ammi)', parentPhone: '+92 304 5678901', qrId: 'QR-MARYAM-2C', consentSigned: true },
  { id: 'st-zain', name: 'Zain', className: '4-B', parentName: 'Khalid Mehmood (Abbu)', parentPhone: '+92 305 6789012', qrId: 'QR-ZAIN-4B', consentSigned: true },
  { id: 'st-sara', name: 'Sara', className: '5-A', parentName: 'Farah Iqbal (Ammi)', parentPhone: '+92 306 7890123', qrId: 'QR-SARA-5A', consentSigned: true },
];

export const SEED_HOMEWORK_LINES = [
  { subject: 'Maths', detail: 'page 32, Q1–5' },
  { subject: 'English', detail: '5 sentences' },
  { subject: 'Urdu', detail: 'imla yaad karein' },
];

// ---------------------------------------------------------------------------
// WhatsApp message builders (message content is Roman Urdu, as in the video)
// ---------------------------------------------------------------------------

export function arrivalMessage(student, time) {
  return `Assalam-o-Alaikum, ${student.parentName}. ${student.name} (${student.className}) school pahunch gaya hai — gate scan OK, ${time}.`;
}

export function absentMessage(student) {
  return `Assalam-o-Alaikum, ${student.parentName}. Kya ${student.name} aaj chhutti par hai? Gate scan ${ABSENT_CHECK_TIME} AM tak nahi mila. Reply karein: "Haan bimaar hai" ya "Nahi! Gaya tha".`;
}

export function homeworkMessage(className, lines) {
  const body = lines.map((l) => `${l.subject} — ${l.detail}`).join('\n');
  return `Aaj ka homework (${className}):\n${body}`;
}

// ---------------------------------------------------------------------------
// Groq client — REAL call. Key comes from Settings (localStorage), never code.
// ---------------------------------------------------------------------------

export function buildGroqRequest(apiKey, kind, context) {
  const task =
    kind === 'homework'
      ? `Draft a short, warm WhatsApp homework message in Roman Urdu for parents of class ${context.className}. Homework lines: ${context.lines.map((l) => `${l.subject}: ${l.detail}`).join('; ')}. Keep it under 60 words, start with "Aaj ka homework", end with the class name.`
      : `Draft a short WhatsApp alert message in Roman Urdu for a parent. Situation: ${context.situation}. Student: ${context.studentName} (${context.className}). Keep it under 40 words, polite, with the time ${context.time || ''} if given.`;
  const system =
    'You write short WhatsApp messages for a school in Pakistan, in Roman Urdu. ' +
    'Reply with JSON ONLY, no markdown fences, in exactly this shape: {"message": "..."}. ' +
    'The message must be plain text, no emojis, no markdown, and must keep every name, class and time from the request unchanged.';
  return {
    url: GROQ_URL,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: {
      model: GROQ_MODEL,
      temperature: 0.3,
      max_tokens: 400,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: task },
      ],
    },
  };
}

/** Offline draft — the template engine used when there is no Groq key. */
export function offlineDraft(kind, context) {
  if (kind === 'homework') return homeworkMessage(context.className, context.lines);
  if (kind === 'arrival') {
    return `Assalam-o-Alaikum, ${context.parentName}. ${context.studentName} (${context.className}) school pahunch gaya hai — gate scan OK, ${context.time}.`;
  }
  if (kind === 'absent') {
    return `Assalam-o-Alaikum, ${context.parentName}. Kya ${context.studentName} aaj chhutti par hai? Gate scan ${ABSENT_CHECK_TIME} AM tak nahi mila. Reply karein: "Haan bimaar hai" ya "Nahi! Gaya tha".`;
  }
  return '';
}

/**
 * Draft a message. With a Groq key, calls Groq for real and returns
 * {message, source:'groq'}. On any failure — or no key — falls back to the
 * offline template engine ({source:'offline', error?}).
 */
export async function generateMessage({ apiKey, kind, context }) {
  const offline = offlineDraft(kind, context);
  if (!apiKey) return { message: offline, source: 'offline', error: 'No Groq API key — offline template used. Add a key in Settings for live AI drafts.' };
  try {
    const req = buildGroqRequest(apiKey, kind, context);
    const res = await fetch(req.url, { method: req.method, headers: req.headers, body: JSON.stringify(req.body) });
    if (!res.ok) throw new Error(`Groq returned HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed.message !== 'string' || parsed.message.length < 10) throw new Error('Groq reply did not match the message shape');
    return { message: parsed.message, source: 'groq', error: null };
  } catch (e) {
    return { message: offline, source: 'offline', error: `Groq call failed (${e.message}) — offline template used instead.` };
  }
}

/** Test the Groq connection with a tiny request. Returns {ok, message}. */
export async function testGroqConnection(apiKey) {
  if (!apiKey) return { ok: false, message: 'Add your Groq API key first.' };
  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: GROQ_MODEL, max_tokens: 5, messages: [{ role: 'user', content: 'Say hi.' }] }),
    });
    if (res.ok) return { ok: true, message: 'Groq is live — key works.' };
    return { ok: false, message: `Groq returned HTTP ${res.status} — check the key.` };
  } catch (e) {
    return { ok: false, message: `Could not reach Groq (${e.message}).` };
  }
}

// ---------------------------------------------------------------------------
// Local store (localStorage in the browser; injectable storage for node tests)
// ---------------------------------------------------------------------------

const memFallback = new Map();
const storage = {
  get(k) {
    try { return globalThis.localStorage ? globalThis.localStorage.getItem(k) : memFallback.get(k) ?? null; } catch { return memFallback.get(k) ?? null; }
  },
  set(k, v) {
    try { if (globalThis.localStorage) globalThis.localStorage.setItem(k, v); else memFallback.set(k, v); } catch { memFallback.set(k, v); }
  },
  del(k) {
    try { if (globalThis.localStorage) globalThis.localStorage.removeItem(k); else memFallback.delete(k); } catch { memFallback.delete(k); }
  },
};

export const KEYS = {
  students: 'schoolgate:students:v1',
  scans: 'schoolgate:scans:v1',
  alerts: 'schoolgate:alerts:v1',
  absent: 'schoolgate:absent:v1',
  calls: 'schoolgate:calls:v1',
  homework: 'schoolgate:homework:v1',
  settings: 'schoolgate:settings:v1',
};

function readJson(key, fallback) {
  try { const raw = storage.get(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function writeJson(key, value) { storage.set(key, JSON.stringify(value)); }

export function loadSettings() {
  return { schoolName: DEFAULT_SCHOOL.name, adminName: DEFAULT_SCHOOL.adminName, adminPhone: DEFAULT_SCHOOL.adminPhone, groqKey: '', ...readJson(KEYS.settings, {}) };
}
export function saveSettings(s) { writeJson(KEYS.settings, s); }

export function loadStudents() { return readJson(KEYS.students, []); }
export function saveStudent(student) {
  const all = loadStudents();
  const clean = { ...student, id: student.id || `st-${Date.now()}` };
  const i = all.findIndex((s) => s.id === clean.id);
  if (i >= 0) all[i] = clean; else all.push(clean);
  writeJson(KEYS.students, all);
  return clean;
}
export function deleteStudent(id) {
  writeJson(KEYS.students, loadStudents().filter((s) => s.id !== id));
}
export function setConsent(studentId, signed) {
  const all = loadStudents();
  const s = all.find((x) => x.id === studentId);
  if (s) { s.consentSigned = signed; writeJson(KEYS.students, all); }
  return all;
}

export function loadScans() { return readJson(KEYS.scans, []); }
export function loadAlerts() { return readJson(KEYS.alerts, []); }
export function loadAbsentAlerts() { return readJson(KEYS.absent, []); }
export function loadCallTasks() { return readJson(KEYS.calls, []); }
export function loadHomeworkLog() { return readJson(KEYS.homework, []); }

function validTime(t) { return /^\d{2}:\d{2}$/.test(t || ''); }

/**
 * Record a gate scan. Creates the scan AND the instant arrival alert to the
 * parent (the video's flow 1 + 2). Returns {scan, alert} or {error}.
 * A student can only scan once per day; students without signed consent
 * cannot be scanned (data lock — parents must sign first).
 */
export function recordScan(studentId, timeStr, date = TODAY) {
  const student = loadStudents().find((s) => s.id === studentId);
  if (!student) return { error: 'Student not found.' };
  if (!validTime(timeStr)) return { error: 'Time must be HH:MM, e.g. 08:02.' };
  if (!student.consentSigned) return { error: 'No signed parent consent for this student — data lock. Get the consent form signed first.' };
  const scans = loadScans();
  if (scans.some((s) => s.studentId === studentId && s.date === date)) return { error: `${student.name} already scanned today at ${scans.find((s) => s.studentId === studentId && s.date === date).time}.` };
  const scan = { id: `scan-${Date.now()}`, studentId, date, time: timeStr, method: 'QR' };
  writeJson(KEYS.scans, [scan, ...scans]);
  const alert = { id: `al-${Date.now()}`, studentId, date, time: timeStr, kind: 'arrival', message: arrivalMessage(student, timeStr), to: student.parentPhone };
  writeJson(KEYS.alerts, [alert, ...loadAlerts()]);
  return { scan, alert };
}

/**
 * The 9:00 AM absent check (video flow 3). For every consenting student with
 * no scan on the date, creates one absent alert. Idempotent — running it
 * twice creates no duplicates.
 */
export function runAbsentCheck(date = TODAY) {
  const students = loadStudents().filter((s) => s.consentSigned);
  const scans = loadScans().filter((s) => s.date === date);
  const scannedIds = new Set(scans.map((s) => s.studentId));
  const existing = loadAbsentAlerts().filter((a) => a.date === date);
  const existingIds = new Set(existing.map((a) => a.studentId));
  const created = [];
  for (const st of students) {
    if (scannedIds.has(st.id) || existingIds.has(st.id)) continue;
    const alert = { id: `ab-${st.id}-${date}`, studentId: st.id, date, sentAt: ABSENT_CHECK_TIME, kind: 'absent', message: absentMessage(st), to: st.parentPhone, reply: null, status: 'sent' };
    created.push(alert);
  }
  if (created.length) writeJson(KEYS.absent, [...created, ...loadAbsentAlerts()]);
  return created;
}

/**
 * Record a parent's reply to an absent alert.
 * reply 'sick'  → "Haan bimaar hai": alert resolved, no call.
 * reply 'went'  → "Nahi! Gaya tha": creates an admin-call task (the admin
 * calls the parent straight away, as in the video).
 */
export function replyAbsent(alertId, reply) {
  const all = loadAbsentAlerts();
  const alert = all.find((a) => a.id === alertId);
  if (!alert) return { error: 'Absent alert not found.' };
  if (alert.reply) return { error: 'This alert already has a reply.' };
  if (reply !== 'sick' && reply !== 'went') return { error: 'Reply must be "sick" or "went".' };
  alert.reply = reply;
  alert.status = reply === 'sick' ? 'resolved-sick' : 'call-needed';
  writeJson(KEYS.absent, all);
  let task = null;
  if (reply === 'went') {
    task = { id: `call-${alertId}`, studentId: alert.studentId, alertId, date: alert.date, status: 'pending', createdAt: new Date().toISOString() };
    writeJson(KEYS.calls, [task, ...loadCallTasks()]);
  }
  return { alert, task };
}

export function resolveCallTask(taskId) {
  const all = loadCallTasks();
  const t = all.find((x) => x.id === taskId);
  if (!t) return { error: 'Call task not found.' };
  t.status = 'done';
  writeJson(KEYS.calls, all);
  return { task: t };
}

/** Send the 6:00 PM homework broadcast for a class (video flow 4). */
export function sendHomework(className, message, lines) {
  if (!className || !message) return { error: 'Class and message are required.' };
  const recipients = loadStudents().filter((s) => s.className === className && s.consentSigned).length;
  const entry = { id: `hw-${Date.now()}`, className, message, lines: lines || [], sentAt: HOMEWORK_SEND_TIME, date: TODAY, recipients };
  writeJson(KEYS.homework, [entry, ...loadHomeworkLog()]);
  return { entry };
}

export function computeStats(date = TODAY) {
  const students = loadStudents();
  const scans = loadScans().filter((s) => s.date === date);
  const absent = loadAbsentAlerts().filter((a) => a.date === date);
  const homework = loadHomeworkLog().filter((h) => h.date === date);
  const consented = students.filter((s) => s.consentSigned).length;
  return {
    students: students.length,
    consented,
    consentPct: students.length ? Math.round((consented / students.length) * 100) : 0,
    scannedToday: scans.length,
    presentPct: students.length ? Math.round((scans.length / students.length) * 100) : 0,
    absentToday: absent.length,
    pendingReplies: absent.filter((a) => !a.reply).length,
    pendingCalls: loadCallTasks().filter((t) => t.status === 'pending').length,
    alertsSent: loadAlerts().filter((a) => a.date === date).length + absent.length,
    homeworkSent: homework.length,
    classes: [...new Set(students.map((s) => s.className))].sort(),
  };
}

/** Seed the demo data from the video on first run (clearly demo data). */
export function seedDemo() {
  if (loadStudents().length > 0) return false;
  writeJson(KEYS.students, SEED_STUDENTS.map((s) => ({ ...s })));
  // Ali scanned at the gate at 8:02 — the video's opening shot.
  // Bilal, Maryam and Sara scanned in a little later.
  const ali = SEED_STUDENTS[0];
  const bilal = SEED_STUDENTS[1];
  const maryam = SEED_STUDENTS[4];
  const sara = SEED_STUDENTS[6];
  writeJson(KEYS.scans, [
    { id: 'scan-seed-sara', studentId: sara.id, date: TODAY, time: '08:20', method: 'QR' },
    { id: 'scan-seed-maryam', studentId: maryam.id, date: TODAY, time: '08:11', method: 'QR' },
    { id: 'scan-seed-bilal', studentId: bilal.id, date: TODAY, time: '08:05', method: 'QR' },
    { id: 'scan-seed-ali', studentId: ali.id, date: TODAY, time: '08:02', method: 'QR' },
  ]);
  writeJson(KEYS.alerts, [
    { id: 'al-seed-sara', studentId: sara.id, date: TODAY, time: '08:20', kind: 'arrival', message: arrivalMessage(sara, '08:20'), to: sara.parentPhone },
    { id: 'al-seed-maryam', studentId: maryam.id, date: TODAY, time: '08:11', kind: 'arrival', message: arrivalMessage(maryam, '08:11'), to: maryam.parentPhone },
    { id: 'al-seed-bilal', studentId: bilal.id, date: TODAY, time: '08:05', kind: 'arrival', message: arrivalMessage(bilal, '08:05'), to: bilal.parentPhone },
    { id: 'al-seed-ali', studentId: ali.id, date: TODAY, time: '08:02', kind: 'arrival', message: arrivalMessage(ali, '08:02'), to: ali.parentPhone },
  ]);
  // Absent cases: Fatima's parent replied "Haan bimaar hai" (resolved);
  // Zain has no reply yet (pending).
  const fatima = SEED_STUDENTS[2];
  const zain = SEED_STUDENTS[5];
  writeJson(KEYS.absent, [
    { id: `ab-${zain.id}-${TODAY}`, studentId: zain.id, date: TODAY, sentAt: ABSENT_CHECK_TIME, kind: 'absent', message: absentMessage(zain), to: zain.parentPhone, reply: null, status: 'sent' },
    { id: `ab-${fatima.id}-${TODAY}`, studentId: fatima.id, date: TODAY, sentAt: ABSENT_CHECK_TIME, kind: 'absent', message: absentMessage(fatima), to: fatima.parentPhone, reply: 'sick', status: 'resolved-sick' },
  ]);
  // Homework broadcast for 4-B, sent at 6:00 PM — the video's exact lines.
  writeJson(KEYS.homework, [{ id: 'hw-seed-4b', className: '4-B', message: homeworkMessage('4-B', SEED_HOMEWORK_LINES), lines: SEED_HOMEWORK_LINES, sentAt: HOMEWORK_SEND_TIME, date: TODAY, recipients: 2 }]);
  return true;
}

/** Reset all demo data (Settings danger zone). */
export function resetDemo() {
  for (const k of Object.values(KEYS)) storage.del(k);
  return seedDemo();
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
