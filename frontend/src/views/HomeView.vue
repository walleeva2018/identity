<template>
  <div class="home">
    <!-- Hero -->
    <div class="hero">
      <div class="hero-flag">
        <div class="flag-bg">
          <div class="flag-circle" />
        </div>
        <div class="hero-fp">
          <svg viewBox="0 0 100 100" fill="none" class="fp-svg">
            <path d="M50 8C26 8 8 26 8 50c0 14 6.5 26.5 16.5 34.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 15C29.5 15 14 30 14 50c0 12 5.5 22.5 14 29" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 22C33 22 20 34.5 20 50c0 10 4.5 18.5 11.5 23.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 29C36.5 29 26 39.5 26 50c0 8 3.5 14.5 9 19" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 36C40.5 36 33 43 33 50c0 5.5 2.5 10.5 6.5 13.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 8C74 8 92 26 92 50c0 14-6.5 26.5-16.5 34.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 15C70.5 15 86 30 86 50c0 12-5.5 22.5-14 29" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 22C67 22 80 34.5 80 50c0 10-4.5 18.5-11.5 23.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 29C63.5 29 74 39.5 74 50c0 8-3.5 14.5-9 19" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <path d="M50 36C59.5 36 67 43 67 50c0 5.5-2.5 10.5-6.5 13.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
            <circle cx="50" cy="50" r="5" fill="currentColor"/>
          </svg>
        </div>
      </div>

      <div class="hero-text">
        <div class="ministry-tag">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</div>
        <h1>Job Application<br/>Biometric Verification</h1>
        <p>Register your fingerprint once during application. Verify your identity at the examination center, viva-voce, and final appointment.</p>
        <div class="hero-actions">
          <RouterLink to="/register" class="btn btn-primary btn-lg">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
            আবেদন করুন (Apply)
          </RouterLink>
          <RouterLink to="/verify" class="btn btn-outline btn-lg">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            পরিচয় যাচাই (Verify)
          </RouterLink>
        </div>
        <div v-if="stats.total > 0" class="stats-row">
          <div class="stat-pill"><strong>{{ stats.total }}</strong> Applications</div>
          <div class="stat-pill"><strong>{{ stats.verifications }}</strong> Verifications</div>
          <div class="stat-pill success"><strong>{{ stats.rate }}%</strong> Success Rate</div>
        </div>
      </div>
    </div>

    <!-- How it works -->
    <div class="section-divider">How It Works</div>
    <div class="steps-grid">
      <div class="step-item" v-for="(s, i) in steps" :key="i">
        <div class="step-num">{{ i + 1 }}</div>
        <h3>{{ s.title }}</h3>
        <p>{{ s.desc }}</p>
      </div>
    </div>

    <!-- Important notice -->
    <div class="notice-box">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <div>
        <strong>Important:</strong> Keep your Application Tracking ID and NID number safe.
        You will need them to verify your identity at all subsequent stages of the recruitment process.
        Your personal information is kept strictly confidential and is not visible to exam administrators.
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, onMounted } from 'vue';
import { adminAPI } from '../api/index.js';

const stats = reactive({ total: 0, verifications: 0, rate: 0 });

onMounted(async () => {
  try {
    const res = await adminAPI.getStats();
    stats.total         = res.data.totalApplicants;
    stats.verifications = res.data.totalVerifications;
    stats.rate          = res.data.successRate;
  } catch { /* stats not critical */ }
});

const steps = [
  {
    title: 'Submit Application',
    desc: 'Fill in your personal details, NID number, address, educational qualifications, and the post you are applying for.',
  },
  {
    title: 'Register Fingerprint',
    desc: 'Capture a clear photo of your fingerprint. Gemini AI extracts your unique biometric profile and stores it securely.',
  },
  {
    title: 'Receive Tracking ID',
    desc: 'You will receive a unique Application Tracking ID (e.g. BDGOV-2025-XXXXXX). Keep this for all future stages.',
  },
  {
    title: 'Verify at Exam Center',
    desc: 'Present your NID or Tracking ID. Scan your fingerprint to confirm identity before written test, viva, or appointment.',
  },
];
</script>

<style scoped>
.home { display: flex; flex-direction: column; gap: 40px; }

/* Hero */
.hero {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 48px;
  align-items: center;
  padding: 24px 0;
}
@media (max-width: 700px) { .hero { grid-template-columns: 1fr; } }

/* Flag art */
.hero-flag {
  display: flex; align-items: center; justify-content: center;
  position: relative;
}
.flag-bg {
  width: 200px; height: 140px;
  background: #006A4E;
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8px 32px rgba(0,106,78,.4);
  position: relative;
  overflow: hidden;
}
.flag-circle {
  width: 80px; height: 80px;
  border-radius: 50%;
  background: #F42A41;
}
.hero-fp {
  position: absolute;
  width: 80px; height: 80px;
  display: flex; align-items: center; justify-content: center;
}
.fp-svg {
  width: 70px; height: 70px;
  color: rgba(255,255,255,.7);
  filter: drop-shadow(0 2px 8px rgba(0,0,0,.3));
}

/* Text */
.hero-text { display: flex; flex-direction: column; gap: 18px; }
.ministry-tag {
  display: inline-block;
  background: #00200f;
  border: 1px solid var(--success-border);
  border-radius: 20px;
  padding: 4px 14px;
  font-size: 12px;
  color: var(--primary-light);
  width: fit-content;
  letter-spacing: .02em;
}
.hero-text h1 { font-size: clamp(24px, 4vw, 36px); font-weight: 800; line-height: 1.2; }
.hero-text p  { color: var(--text-muted); font-size: 15px; line-height: 1.65; }
.hero-actions { display: flex; gap: 12px; flex-wrap: wrap; }

.stats-row { display: flex; gap: 10px; flex-wrap: wrap; }
.stat-pill {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 5px 14px;
  font-size: 13px;
  color: var(--text-muted);
}
.stat-pill.success { border-color: var(--success-border); color: var(--primary-light); }

/* Steps grid */
.steps-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
@media (max-width: 750px) { .steps-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 450px) { .steps-grid { grid-template-columns: 1fr; } }

.step-item {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color .2s;
}
.step-item:hover { border-color: var(--primary); }
.step-num {
  width: 32px; height: 32px;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 14px; font-weight: 800;
}
.step-item h3 { font-size: 14px; font-weight: 700; }
.step-item p  { font-size: 13px; color: var(--text-muted); line-height: 1.55; }

/* Notice */
.notice-box {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: #001a2e;
  border: 1px solid #0ea5e933;
  border-radius: var(--radius-sm);
  padding: 16px 18px;
  font-size: 13px;
  color: #7dd3fc;
  line-height: 1.6;
}
.notice-box svg { flex-shrink: 0; margin-top: 1px; }
</style>
