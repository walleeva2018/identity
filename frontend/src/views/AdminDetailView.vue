<template>
  <div>
    <div class="page-header">
      <RouterLink to="/admin" class="btn btn-ghost btn-sm">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        Admin
      </RouterLink>
      <div v-if="fp" class="header-id">
        <span class="mono">{{ fp.appTrackingId }}</span>
        <span :class="['pattern-pill', fp.fingerprintProfile?.pattern_type]">
          {{ fp.fingerprintProfile?.pattern_type?.replace(/_/g,' ') || '—' }}
        </span>
        <span :class="['quota-pill', fp.applicationInfo?.quota]">
          {{ QUOTA_LABELS[fp.applicationInfo?.quota] || fp.applicationInfo?.quota }}
        </span>
      </div>
    </div>

    <div v-if="loading" class="loading-block"><div class="spinner"/><span>Loading…</span></div>

    <template v-else-if="fp">
      <!-- Privacy banner -->
      <div class="privacy-banner">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        <span>Personal identity data (name, NID, DOB, address, mobile) is hidden. Only job application details and biometric data are displayed below.</span>
      </div>

      <!-- Application info + Biometric metrics side by side -->
      <div class="top-grid">
        <!-- Job application info (non-personal) -->
        <div class="card app-info-card">
          <h3 class="section-title">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            Job Application Info
          </h3>
          <div class="info-rows">
            <div class="info-row">
              <span class="info-key">App Tracking ID</span>
              <span class="info-val mono">{{ fp.appTrackingId }}</span>
            </div>
            <div class="info-row">
              <span class="info-key">FP System ID</span>
              <span class="info-val mono" style="font-size:12px">{{ fp.fingerprintId }}</span>
            </div>
            <div class="info-row">
              <span class="info-key">Post Applied</span>
              <span class="info-val">{{ fp.applicationInfo?.postApplied || '—' }}</span>
            </div>
            <div class="info-row">
              <span class="info-key">Ministry</span>
              <span class="info-val" style="font-size:13px">{{ fp.applicationInfo?.ministry || '—' }}</span>
            </div>
            <div class="info-row">
              <span class="info-key">Advertisement No.</span>
              <span class="info-val">{{ fp.applicationInfo?.advertisementNo || '—' }}</span>
            </div>
            <div class="info-row">
              <span class="info-key">Quota</span>
              <span :class="['quota-pill', fp.applicationInfo?.quota]">
                {{ QUOTA_LABELS[fp.applicationInfo?.quota] || fp.applicationInfo?.quota || '—' }}
              </span>
            </div>
            <div class="info-row">
              <span class="info-key">Applied On</span>
              <span class="info-val">{{ fmtFull(fp.createdAt) }}</span>
            </div>
            <div class="info-row">
              <span class="info-key">Last Verified</span>
              <span class="info-val">{{ fp.lastVerifiedAt ? fmtFull(fp.lastVerifiedAt) : 'Not yet verified' }}</span>
            </div>
            <div class="info-row" style="border-bottom:none">
              <span class="info-key">Verifications</span>
              <span class="info-val">{{ fp.verificationCount }}</span>
            </div>
          </div>
        </div>

        <!-- FP metrics -->
        <div class="metrics-col">
          <div class="metric-card" v-for="m in metrics" :key="m.label">
            <div class="metric-label">{{ m.label }}</div>
            <div class="metric-value" :class="m.cls">{{ m.value }}</div>
          </div>
        </div>
      </div>

      <!-- Fingerprint biometric analysis -->
      <div class="card" style="margin-bottom:24px">
        <h3 class="section-title">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          Biometric Fingerprint Analysis
        </h3>

        <div class="pattern-visual">
          <div class="pattern-art" :class="fp.fingerprintProfile?.pattern_type">
            <svg viewBox="0 0 120 120" fill="none" style="width:100%;height:100%" v-html="patternSvg(fp.fingerprintProfile?.pattern_type)" />
          </div>
          <div class="pattern-summary">
            <div class="summary-tags">
              <span :class="['pattern-pill', fp.fingerprintProfile?.pattern_type]">
                {{ fp.fingerprintProfile?.pattern_type?.replace(/_/g,' ') || 'Unknown' }}
              </span>
              <span class="tag">{{ fp.fingerprintProfile?.ridge_density }} density</span>
              <span class="tag">core: {{ fp.fingerprintProfile?.core_position?.replace(/_/g,' ') || '—' }}</span>
            </div>
            <p class="summary-text">{{ fp.fingerprintProfile?.summary || 'No summary available.' }}</p>
          </div>
        </div>

        <div class="detail-grid">
          <div>
            <h4 class="sub-title">Minutiae Features</h4>
            <ul class="feat-list">
              <li v-for="f in fp.fingerprintProfile?.minutiae_features" :key="f">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                {{ f }}
              </li>
              <li v-if="!fp.fingerprintProfile?.minutiae_features?.length" class="dim">None recorded</li>
            </ul>
          </div>
          <div>
            <h4 class="sub-title">Unique Markers</h4>
            <ul class="feat-list">
              <li v-for="m in fp.fingerprintProfile?.unique_markers" :key="m">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                {{ m }}
              </li>
              <li v-if="!fp.fingerprintProfile?.unique_markers?.length" class="dim">None recorded</li>
            </ul>
          </div>
        </div>

        <div v-if="fp.fingerprintProfile?.ridge_flow" class="ridge-flow">
          <h4 class="sub-title">Ridge Flow</h4>
          <p>{{ fp.fingerprintProfile.ridge_flow }}</p>
        </div>
      </div>

      <!-- Verification history -->
      <div class="card" style="padding:0;overflow:hidden">
        <div class="logs-header">
          <h3 class="section-title" style="margin-bottom:0">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            Verification History
          </h3>
          <span class="badge badge-muted">{{ logs.length }} attempts</span>
        </div>
        <div v-if="!logs.length" class="empty-state" style="padding:40px 20px">
          <p>No verification attempts yet for this application.</p>
        </div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Result</th>
                <th>Confidence</th>
                <th>FP Image Quality</th>
                <th>AI Reasoning</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="log in logs" :key="log._id" style="cursor:default">
                <td style="white-space:nowrap;font-size:13px;color:var(--text-muted)">{{ fmtFull(log.createdAt) }}</td>
                <td>
                  <span :class="log.result?.match ? 'badge badge-success' : 'badge badge-danger'">
                    {{ log.result?.match ? '✓ Match' : '✗ No Match' }}
                  </span>
                </td>
                <td>
                  <div class="conf-mini">
                    <div class="conf-mini-track">
                      <div class="conf-mini-fill" :class="{ low: (log.result?.confidence||0) < 50 }" :style="{ width: (log.result?.confidence||0)+'%' }"/>
                    </div>
                    <span>{{ log.result?.confidence ?? '—' }}%</span>
                  </div>
                </td>
                <td style="text-align:center;color:var(--text-muted);font-size:13px">{{ log.imageQuality ?? '—' }}/100</td>
                <td style="font-size:13px;color:var(--text-muted);max-width:260px;line-height:1.45">{{ log.result?.reasoning || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <div v-else class="alert alert-error">Application fingerprint record not found.</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { adminAPI } from '../api/index.js';

const route   = useRoute();
const fp      = ref(null);
const logs    = ref([]);
const loading = ref(true);

const QUOTA_LABELS = {
  General: 'General', FF: 'FF Descendant', Women: 'Women',
  Disabled: 'Disabled', Ethnic: 'Ethnic', District: 'District',
};

const PATTERN_SVG = {
  whorl:       '<circle cx="60" cy="60" r="30" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="60" cy="60" r="20" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="60" cy="60" r="10" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="60" cy="60" r="3" fill="currentColor"/>',
  loop_left:   '<path d="M80 20 C80 20 30 20 30 60 C30 90 55 100 70 90 C85 80 85 50 60 50 C40 50 40 70 55 70" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  loop_right:  '<path d="M40 20 C40 20 90 20 90 60 C90 90 65 100 50 90 C35 80 35 50 60 50 C80 50 80 70 65 70" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  arch:        '<path d="M20 80 Q60 20 100 80" stroke="currentColor" stroke-width="2" fill="none"/><path d="M25 85 Q60 30 95 85" stroke="currentColor" stroke-width="2" fill="none"/><path d="M30 90 Q60 40 90 90" stroke="currentColor" stroke-width="2" fill="none"/>',
  tented_arch: '<path d="M20 80 L60 20 L100 80" stroke="currentColor" stroke-width="2" fill="none"/><path d="M25 85 L60 30 L95 85" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="60" cy="20" r="4" fill="currentColor"/>',
  unknown:     '<circle cx="60" cy="60" r="40" stroke="currentColor" stroke-width="2" stroke-dasharray="6 4" fill="none"/><text x="60" y="68" text-anchor="middle" fill="currentColor" font-size="28" font-weight="bold">?</text>',
};
function patternSvg(type) { return PATTERN_SVG[type] || PATTERN_SVG.unknown; }

function fmtFull(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const metrics = computed(() => {
  if (!fp.value) return [];
  const p = fp.value.fingerprintProfile || {};
  return [
    { label: 'Image Quality',    value: p.image_quality != null ? `${p.image_quality}/100` : '—', cls: p.image_quality >= 80 ? 'stat-success' : p.image_quality >= 50 ? 'stat-warning' : 'stat-accent' },
    { label: 'Ridge Density',    value: p.ridge_density || '—',                                   cls: '' },
    { label: 'Est. Ridge Count', value: p.estimated_ridge_count ?? '—',                            cls: '' },
    { label: 'Delta Points',     value: p.delta_count ?? '—',                                      cls: '' },
  ];
});

onMounted(async () => {
  try {
    const res  = await adminAPI.getFingerprint(route.params.fpId);
    fp.value   = res.data.fingerprint;
    logs.value = res.data.logs;
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.header-id { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

/* Privacy banner */
.privacy-banner {
  display: flex; align-items: flex-start; gap: 10px;
  background: var(--danger-bg); border: 1px solid var(--danger-border);
  border-radius: var(--radius-sm); padding: 10px 14px;
  font-size: 13px; color: #ff8a8a; margin-bottom: 24px; line-height: 1.5;
}
.privacy-banner svg { flex-shrink: 0; margin-top: 1px; }

/* Top grid */
.top-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 16px; margin-bottom: 24px; }
@media (max-width: 680px) { .top-grid { grid-template-columns: 1fr; } }

.app-info-card { padding: 22px 24px; }
.section-title {
  display: flex; align-items: center; gap: 8px;
  font-size: 14px; font-weight: 700; margin-bottom: 16px;
  color: var(--text-muted); text-transform: uppercase; letter-spacing: .05em;
}
.section-title svg { color: var(--primary); flex-shrink: 0; }

.info-rows { display: flex; flex-direction: column; }
.info-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 8px 0; border-bottom: 1px solid var(--border); gap: 12px; font-size: 13px;
}
.info-key { color: var(--text-muted); flex-shrink: 0; }
.info-val { color: var(--text); font-weight: 500; text-align: right; }

/* Metrics column */
.metrics-col { display: flex; flex-direction: column; gap: 12px; }
.metric-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 14px 18px; flex: 1;
}
.metric-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: .05em; margin-bottom: 4px; }
.metric-value { font-size: 22px; font-weight: 800; }
.stat-success { color: var(--primary-light); }
.stat-warning { color: var(--warning); }
.stat-accent  { color: var(--danger); }

/* Pattern visual */
.pattern-visual { display: flex; gap: 22px; align-items: flex-start; margin-bottom: 22px; }
@media (max-width: 560px) { .pattern-visual { flex-direction: column; } }
.pattern-art {
  width: 110px; height: 110px; flex-shrink: 0;
  background: var(--surface2); border: 1px solid var(--border);
  border-radius: var(--radius); overflow: hidden; padding: 10px;
  color: var(--primary);
}
.pattern-art.whorl       { color: #c4b5fd; background: #1a0f2e; border-color: #7c3aed44; }
.pattern-art.loop_left,
.pattern-art.loop_right  { color: #7dd3fc; background: #001a2e; border-color: #0ea5e944; }
.pattern-art.arch,
.pattern-art.tented_arch { color: var(--primary-light); background: var(--success-bg); border-color: var(--success-border); }

.pattern-summary { flex: 1; display: flex; flex-direction: column; gap: 10px; }
.summary-tags { display: flex; gap: 7px; flex-wrap: wrap; }
.tag {
  background: var(--surface2); border: 1px solid var(--border);
  border-radius: 20px; padding: 3px 10px; font-size: 12px;
  color: var(--text-muted); text-transform: capitalize;
}
.summary-text { font-size: 14px; color: var(--text-muted); line-height: 1.6; }

/* Feature lists */
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 20px; }
@media (max-width: 560px) { .detail-grid { grid-template-columns: 1fr; } }
.sub-title { font-size: 12px; font-weight: 700; color: var(--text-dim); text-transform: uppercase; letter-spacing: .05em; margin-bottom: 10px; }
.feat-list { list-style: none; display: flex; flex-direction: column; gap: 7px; }
.feat-list li { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; color: var(--text-muted); line-height: 1.4; }
.feat-list li svg { flex-shrink: 0; margin-top: 2px; }
.dim { color: var(--text-dim); font-style: italic; }

.ridge-flow {
  background: var(--surface2); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 14px 16px;
}
.ridge-flow p { font-size: 14px; color: var(--text-muted); line-height: 1.55; }

/* Logs */
.logs-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 18px 22px; border-bottom: 1px solid var(--border);
}
.conf-mini { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-muted); }
.conf-mini-track { width: 50px; height: 5px; background: var(--border); border-radius: 3px; overflow: hidden; }
.conf-mini-fill  { height: 100%; border-radius: 3px; background: linear-gradient(90deg, var(--primary-dark), var(--primary)); }
.conf-mini-fill.low { background: linear-gradient(90deg, var(--danger), var(--warning)); }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--text-dim); font-size: 14px; }
</style>
