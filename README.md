# SchoolGate Alert

School gate scan, parent WhatsApp alerts and homework broadcast — built from the
M digital developer TikTok reel (@m.digital.develop, "Day 6/100 — 100 Days of
AI Automation", 9 Dec 2026).

## The four flows (from the video)

1. **SCAN** — a student's ID card QR is scanned at the school gate
   ("SCAN OK — Ali · Class 4-B · 8:02 AM").
2. **ALERT** — the parent (Ammi) instantly gets a WhatsApp alert that the
   child arrived at school.
3. **ABSENT** — no gate scan by 9:00 AM → the parent gets an absent alert
   ("Kya Ali aaj chhutti par hai?") with two replies: "Haan bimaar hai"
   (resolved) or "Nahi! Gaya tha" (the school admin calls straight away).
4. **HOMEWORK** — at 6:00 PM the day's homework goes out on WhatsApp
   (Maths: page 32, Q1–5; English: 5 sentences; Urdu: imla yaad karein).

**Privacy / data lock:** nothing about a child is used until the parent signs
the consent form. Data stays with the school and is never shared outside.

## Modules

Dashboard · Students (full CRUD) · Gate Scan · Parent Alerts · Absent Alerts ·
Homework (compose + Groq draft + 6:00 PM broadcast + print) · Consent & Data
Lock · Settings (school profile, Groq key, reset demo data).

## Architecture (same as Live Tutor)

- **No server backend.** Static Cloudflare Worker; data lives in the
  browser's localStorage only; Groq is called directly from the browser
  with the key the user enters in Settings (never in code).
- Groq model: `openai/gpt-oss-120b` — drafts homework and parent messages.
  Without a key, the built-in template engine drafts every message.
- Demo "today" is pinned to Thursday 10 December 2026, the video's own day.
  Seed data: Ali (Class 4-B) + 6 more students; Ali scanned 08:02; one
  absent case resolved (Fatima — sick) and one pending (Zain); homework
  broadcast for 4-B sent at 18:00.

## Verify & build

```bash
npm run build
node scripts/verify.mjs
```

## Deploy

```bash
python3 deploy-cloudflare.py   # live: https://school-gate-alert.<subdomain>.workers.dev
```

If workers.dev is OFF for the new worker, enable it in the Cloudflare
dashboard (Workers & Pages → school-gate-alert → Settings → Domains) — the
API token cannot flip it (405/10405).

## GitHub

`push-github.py` is ready (repo Shahzaman-123/school-gate-alert) — run it
only after the owner's approval.
