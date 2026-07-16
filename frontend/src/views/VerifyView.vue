<template>
  <div>
    <div class="page-header">
      <RouterLink to="/" class="btn btn-ghost btn-sm">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </RouterLink>
      <h1>পরিচয় যাচাই — Identity Verification</h1>
    </div>

    <StepProgress :steps="['Lookup', 'Fingerprint', 'Result']" :current="step" />

    <!-- Step 1: Lookup -->
    <div v-if="step === 1" class="card">
      <h3 class="card-title">আবেদনকারী খুঁজুন — Find Applicant</h3>
      <p class="card-desc">Enter your NID Number, Application Tracking ID, or registered mobile number to locate your application.</p>

      <div class="lookup-examples">
        <span class="lookup-tip">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          You can enter: NID number · BDGOV-YYYY-XXXXXX · 01XXXXXXXXX
        </span>
      </div>

      <div class="field" style="margin:16px 0">
        <label>NID / Tracking ID / Mobile <span class="required">*</span></label>
        <input
          v-model="query"
          type="text"
          placeholder="e.g. 1234567890  or  BDGOV-2025-AB1234  or  01712345678"
          @keyup.enter="lookup"
          class="lookup-input"
        />
      </div>

      <Transition name="slide">
        <div v-if="foundUser" class="found-card">
          <div class="found-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <div class="found-info">
            <div class="found-name">{{ foundUser.nameEnglish }}</div>
            <div class="found-meta">{{ foundUser.postApplied }} · {{ foundUser.ministry }}</div>
            <div class="found-id mono">{{ foundUser.appTrackingId }}</div>
          </div>
        </div>
      </Transition>

      <div v-if="error" class="alert alert-error" style="margin-top:12px">{{ error }}</div>
      <div class="step-actions" style="margin-top:20px">
        <button class="btn btn-primary" :disabled="lookupLoading" @click="lookup">
          <div v-if="lookupLoading" class="spinner" style="width:16px;height:16px;border-width:2px" />
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          Search Application
        </button>
      </div>
    </div>

    <!-- Step 2: Fingerprint -->
    <div v-if="step === 2" class="card">
      <h3 class="card-title">আঙুলের ছাপ দিন — Scan Fingerprint</h3>
      <div class="applicant-badge">
        <div class="badge-avatar">{{ foundUser.nameEnglish.charAt(0).toUpperCase() }}</div>
        <div class="badge-info">
          <div class="badge-name">{{ foundUser.nameEnglish }}</div>
          <div class="badge-sub">{{ foundUser.postApplied }} · {{ foundUser.appTrackingId }}</div>
        </div>
      </div>
      <p class="card-desc" style="margin-top:4px">
        Scan the same finger registered during application (right index finger).
      </p>

      <FingerprintCapture @captured="onCaptured" @cleared="onCleared" style="margin:16px 0" />
      <div v-if="error" class="alert alert-error" style="margin-bottom:16px">{{ error }}</div>
      <div v-if="loading" class="loading-block">
        <div class="spinner" />
        <span>Comparing fingerprint — যাচাই করা হচ্ছে…</span>
      </div>
      <div class="step-actions">
        <button class="btn btn-secondary" :disabled="loading" @click="step--">Back</button>
        <button class="btn btn-primary" :disabled="!captured || loading" @click="verify">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          যাচাই করুন (Verify)
        </button>
      </div>
    </div>

    <!-- Step 3: Result -->
    <div v-if="step === 3" class="card result-card" :class="verResult.match ? 'result-ok' : 'result-fail'">
      <!-- Status icon -->
      <div class="result-icon" :class="verResult.match ? 'icon-ok' : 'icon-fail'">
        <svg v-if="verResult.match" width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        <svg v-else width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </div>

      <h3>{{ verResult.match ? 'পরিচয় নিশ্চিত হয়েছে — Verified' : 'পরিচয় মেলেনি — Not Matched' }}</h3>

      <p v-if="verResult.match">
        <strong>{{ verResult.nameEnglish }}</strong> — application for
        <strong>{{ verResult.postApplied }}</strong> confirmed.
      </p>
      <p v-else>
        Fingerprint does not match the registered profile for this application.
        Please contact the examination authority if you believe this is an error.
      </p>

      <!-- Confidence bar -->
      <div class="conf-wrap" style="max-width:380px;width:100%">
        <div class="conf-label">
          <span>Match Confidence</span>
          <span>{{ verResult.confidence }}%</span>
        </div>
        <div class="conf-track">
          <div class="conf-fill" :class="{ low: verResult.confidence < 50 }" :style="{ width: verResult.confidence + '%' }" />
        </div>
      </div>

      <!-- Application info (only on match) -->
      <div v-if="verResult.match" class="match-details">
        <div class="md-row"><span>Applicant</span><span>{{ verResult.nameEnglish }}</span></div>
        <div class="md-row"><span>Post Applied</span><span>{{ verResult.postApplied }}</span></div>
        <div class="md-row"><span>Tracking ID</span><span class="mono">{{ verResult.appTrackingId }}</span></div>
      </div>

      <!-- AI reasoning -->
      <div class="reasoning-box">
        <p v-if="verResult.reasoning"><strong>AI Analysis:</strong> {{ verResult.reasoning }}</p>
        <p v-if="verResult.matching_features?.length">
          <strong>Matching features:</strong> {{ verResult.matching_features.join(', ') }}
        </p>
        <p v-if="!verResult.match && verResult.differing_features?.length">
          <strong>Differences:</strong> {{ verResult.differing_features.join(', ') }}
        </p>
      </div>

      <div class="step-actions" style="justify-content:center">
        <button class="btn btn-outline" @click="reset">Try Again</button>
        <RouterLink to="/" class="btn btn-primary">Home</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import StepProgress from '../components/StepProgress.vue';
import FingerprintCapture from '../components/FingerprintCapture.vue';
import { authAPI } from '../api/index.js';

const step          = ref(1);
const query         = ref('');
const foundUser     = ref(null);
const error         = ref('');
const lookupLoading = ref(false);
const loading       = ref(false);
const captured      = ref(null);
const verResult     = ref({});

async function lookup() {
  error.value = '';
  if (!query.value.trim()) { error.value = 'Please enter your NID, Tracking ID, or mobile number.'; return; }
  lookupLoading.value = true;
  try {
    const res = await authAPI.lookup(query.value.trim());
    foundUser.value = res.data;
    setTimeout(() => { step.value = 2; }, 600);
  } catch (e) {
    error.value = e.message;
  } finally {
    lookupLoading.value = false;
  }
}

function onCaptured(data) { captured.value = data; }
function onCleared()       { captured.value = null; }

async function verify() {
  error.value = '';
  loading.value = true;
  try {
    const res = await authAPI.verify(query.value.trim(), captured.value.imageB64, captured.value.imageMime);
    verResult.value = res.data;
    step.value = 3;
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

function reset() {
  step.value = 1; query.value = '';
  foundUser.value = null; captured.value = null;
  error.value = ''; verResult.value = {};
}
</script>

<style scoped>
.card-title { font-size: 17px; font-weight: 700; }
.card-desc  { color: var(--text-muted); font-size: 14px; margin-top: 6px; }
.step-actions { display: flex; justify-content: flex-end; gap: 10px; }

.lookup-examples { margin-bottom: 4px; }
.lookup-tip {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 12px; color: var(--text-muted);
  background: var(--surface2);
  border: 1px solid var(--border);
  border-radius: 6px; padding: 4px 10px;
}
.lookup-input { font-family: inherit; }

/* Found card */
.found-card {
  display: flex; align-items: center; gap: 14px;
  background: var(--success-bg);
  border: 1px solid var(--success-border);
  border-radius: var(--radius-sm);
  padding: 14px 18px;
  margin-top: 16px;
}
.found-icon {
  width: 38px; height: 38px; border-radius: 50%;
  background: var(--primary);
  display: flex; align-items: center; justify-content: center;
  color: #fff; flex-shrink: 0;
}
.found-name { font-weight: 700; font-size: 15px; }
.found-meta { color: var(--text-muted); font-size: 13px; }
.found-id   { color: var(--primary-light); font-size: 12px; margin-top: 2px; }

.slide-enter-active { transition: all .35s ease; }
.slide-enter-from   { opacity: 0; transform: translateY(-8px); }

/* Applicant badge */
.applicant-badge {
  display: flex; align-items: center; gap: 12px;
  background: var(--surface2); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 12px 16px;
  margin-bottom: 4px;
}
.badge-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  background: var(--primary); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 800; flex-shrink: 0;
}
.badge-name { font-weight: 700; }
.badge-sub  { color: var(--text-muted); font-size: 13px; }

/* Result */
.result-card {
  display: flex; flex-direction: column; align-items: center;
  gap: 18px; text-align: center;
}
.result-ok   { border-color: var(--primary) !important; box-shadow: 0 0 40px rgba(0,168,107,.1); }
.result-fail { border-color: var(--danger)  !important; box-shadow: 0 0 40px rgba(217,48,37,.1); }
.result-icon {
  width: 72px; height: 72px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
}
.icon-ok   { background: var(--success-bg);  color: var(--primary); }
.icon-fail { background: var(--danger-bg);   color: var(--danger); }
.result-card h3 { font-size: 20px; font-weight: 800; }
.result-card > p { color: var(--text-muted); max-width: 400px; line-height: 1.55; }

.match-details {
  background: var(--success-bg); border: 1px solid var(--success-border);
  border-radius: var(--radius-sm); padding: 12px 18px;
  max-width: 380px; width: 100%; text-align: left;
}
.md-row {
  display: flex; justify-content: space-between; gap: 12px;
  font-size: 13px; padding: 4px 0;
  border-bottom: 1px solid var(--success-border);
}
.md-row:last-child { border-bottom: none; }
.md-row span:first-child { color: var(--text-muted); }
.md-row span:last-child  { color: var(--primary-light); font-weight: 600; }

.reasoning-box {
  background: var(--surface2); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 14px 18px;
  max-width: 480px; width: 100%; text-align: left;
  font-size: 13px; color: var(--text-muted);
  line-height: 1.6; display: flex; flex-direction: column; gap: 6px;
}
</style>
