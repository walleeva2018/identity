# FingerID — Vue + MongoDB Biometric Auth

A full-stack fingerprint identity verification app using **Vue 3**, **Express**, **MongoDB**, and **Gemini AI**.

## Architecture

```
fingerprint-vue/
├── backend/   Express API + MongoDB + Gemini AI
└── frontend/  Vue 3 + Vite + Pinia + Vue Router
```

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — add your GEMINI_API_KEY and MONGODB_URI
npm run dev
```

Runs on **http://localhost:3001**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on **http://localhost:5173** (proxies /api → :3001)

## Environment Variables (backend/.env)

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string (default: `mongodb://localhost:27017/fingerid`) |
| `GEMINI_API_KEY` | Your Google Gemini API key |
| `ADMIN_SECRET` | Admin panel password — leave empty to disable auth (dev only) |
| `PORT` | Server port (default: 3001) |

## Routes

### User-facing
| Route | Description |
|-------|-------------|
| `/` | Home |
| `/register` | Register — fill personal info + capture fingerprint |
| `/verify` | Verify identity — lookup + fingerprint scan |

### Admin panel (`/admin`)
Shows **fingerprint biometric data only** — personal info is excluded at the database query level (`-personalInfo` Mongoose projection).

| Route | Description |
|-------|-------------|
| `/admin` | Dashboard: stats, pattern distribution, fingerprint table |
| `/admin/fingerprint/:fpId` | Detailed profile + verification history |

## API Endpoints

```
POST /api/auth/register   Register a new user
POST /api/auth/verify     Verify identity by fingerprint
POST /api/auth/lookup     Look up user by email or ID (returns name only)

GET  /api/admin/stats              Dashboard statistics
GET  /api/admin/fingerprints       Paginated list (no personal info)
GET  /api/admin/fingerprints/:fpId Detail + verification logs
GET  /api/admin/verifications      All verification attempts
```

Admin routes require `Authorization: Bearer <ADMIN_SECRET>` header if `ADMIN_SECRET` is set.

## How Gemini is Used

1. **Registration** — Gemini analyzes the fingerprint image and extracts: pattern type, ridge density, core position, delta count, minutiae features, and unique markers.
2. **Verification** — Gemini compares a new fingerprint image against the stored profile and returns a confidence score (0–100) with detailed reasoning.

Requires Node.js ≥ 18 (uses native `fetch`).
