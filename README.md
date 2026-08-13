# BiometricBD — Transparent Government Job Verification System

> Submitted to the **July Uprising Hackathon** — building the Bangladesh the uprising demanded.

---

## Problem Statement

The July 2024 uprising was ignited by one injustice: **a quota system nobody could verify.**

Students took to the streets not just against the 30% freedom fighter quota — they protested because the entire government recruitment process was a black box. There was no way to know:

- Whether quota seats were being filled by *legitimate* beneficiaries or by falsified documents
- Whether an applicant showing up at an exam hall was actually the person who registered
- Whether NID numbers submitted on applications belonged to real people or were recycled across multiple submissions

The result was a system where **merit was unverifiable and fraud was undetectable.** Tens of thousands of applicants competed on an uneven field they could not see.

After the uprising, Bangladesh has a chance to rebuild government recruitment from the ground up — **transparent, tamper-proof, and fair.**

---

## Solution

**BiometricBD** replaces paper-based identity verification with AI-powered fingerprint biometrics at every stage of the government job application pipeline.

### How it works

**At registration** — the applicant fills in their details (NID, division, quota category, post applied for) and captures a fingerprint photo. Google Gemini Vision AI analyzes the print, extracting ridge pattern, minutiae features, core position, and unique markers. This biometric profile is stored and linked to a unique `BDGOV-YYYY-XXXXXXXX` tracking ID. Personal identity data and biometric data are stored in **separate, access-controlled partitions** — neither can be cross-referenced without authorization.

**At the exam hall** — the invigilator scans the candidate's finger. The system compares the live scan against the stored profile and returns a confidence score. No NID card needed. No paper token needed. The fingerprint *is* the credential.

**For administrators** — a protected dashboard shows biometric statistics aggregated by quota category, post, and ministry. Admins can see *how many* Freedom Fighter quota seats have been filled and what the fingerprint quality distribution looks like — but they **cannot see any applicant's name, NID, or address.** Privacy is enforced at the database query layer, not just the UI.

### Why this matters for the uprising's demands

| Uprising Demand | How BiometricBD addresses it |
|---|---|
| End fraud in quota allocation | Each quota submission is tied to a unique, non-duplicable biometric |
| Transparency in hiring | Quota fill rates are publicly visible in the admin dashboard |
| Stop impersonation at exams | Live fingerprint match at entry — no card-swapping possible |
| Privacy of applicants | Personal data is architecturally separated and never exposed to operators |
| Accountable institutions | Every verification attempt is logged with timestamp and confidence score |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vue 3, Vite, Pinia, Vue Router |
| Backend | Node.js 18+, Express |
| Database | MongoDB Atlas (Mongoose) |
| AI | Google Gemini Vision API (fingerprint analysis) |
| Deployment | Vercel (multi-service) |

---

## Architecture

```
fingerprint-vue/
├── backend/
│   ├── models/
│   │   ├── User.js           # personalInfo + applicationInfo (separate sub-docs)
│   │   └── VerificationLog.js
│   ├── routes/
│   │   ├── auth.js           # register, verify, lookup
│   │   └── admin.js          # biometric dashboard (personalInfo excluded at DB level)
│   ├── utils/
│   │   └── gemini.js         # Gemini Vision calls for extract + compare
│   └── server.js
└── frontend/
    └── src/
        ├── views/
        │   ├── HomeView.vue
        │   ├── RegisterView.vue   # 4-step BD govt application form
        │   ├── VerifyView.vue     # exam hall verification
        │   ├── AdminView.vue      # biometric dashboard
        │   └── AdminDetailView.vue
        └── components/
            └── FingerprintCapture.vue  # camera + upload + AI enhancement
```

### Privacy model

```
MongoDB document
├── personalInfo   ← .select('-personalInfo') — NEVER sent to admin API
│   ├── nameEnglish, nameBangla, fatherName, motherName
│   ├── nidNumber, mobile, email
│   └── permanentAddress
└── applicationInfo   ← visible to admin
    ├── postApplied, ministry, quota
    └── advertisementNo
```

---

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Fill in GEMINI_API_KEY, MONGODB_URI, ADMIN_SECRET
node server.js
```

Runs on **http://localhost:3001**

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on **http://localhost:5173** — proxies `/api` → `:3001`

### Environment variables (`backend/.env`)

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google Gemini API key |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `ADMIN_SECRET` | Admin panel password |

---

## API

```
POST /api/auth/register     Submit application + fingerprint → returns BDGOV tracking ID
POST /api/auth/verify       Live fingerprint match at exam hall
GET  /api/auth/lookup       Look up applicant by NID / tracking ID / mobile

GET  /api/admin/stats              Aggregate biometric stats
GET  /api/admin/fingerprints       Paginated list (no personal info)
GET  /api/admin/fingerprints/:id   Detail + verification history
GET  /api/admin/meta               Distinct posts and ministries for filters
```

Admin routes require `Authorization: Bearer <ADMIN_SECRET>`.

---

## Deployment

Deployed on Vercel via `vercel.json` multi-service config.  
Set `GEMINI_API_KEY`, `MONGODB_URI`, and `ADMIN_SECRET` in Vercel project environment variables.

---

*Built in response to the July Uprising — for a Bangladesh where government service is earned transparently and verified fairly.*
