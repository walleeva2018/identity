<template>
  <div>
    <!-- Login gate -->
    <Teleport to="body">
      <div v-if="showLogin" class="modal-overlay">
        <div class="modal-box">
          <div class="modal-logo">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h2>Admin Access</h2>
          <p>Only biometric fingerprint data is visible in this panel. Personal identity information is hidden.</p>
          <input v-model="loginInput" type="password" placeholder="Admin secret…" @keyup.enter="doLogin" ref="loginRef" />
          <div v-if="loginError" class="alert alert-error">{{ loginError }}</div>
          <button class="btn btn-primary" style="width:100%" @click="doLogin">Unlock Panel</button>
          <p class="modal-hint">Set <code>ADMIN_SECRET</code> in <code>backend/.env</code>. Leave empty to skip auth in dev.</p>
        </div>
      </div>
    </Teleport>

    <template v-if="ready">
      <!-- Header -->
      <div class="admin-header">
        <div class="admin-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <h1>Admin Panel — নিয়ন্ত্রণ কক্ষ</h1>
          <span class="privacy-tag">🔒 Identity Hidden</span>
        </div>
        <button v-if="admin.isAuthenticated" class="btn btn-ghost btn-sm" @click="admin.logout(); $router.push('/')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Logout
        </button>
      </div>

      <!-- Stats -->
      <div v-if="stats" class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Applications</div>
          <div class="stat-value stat-primary">{{ stats.totalApplicants }}</div>
          <div class="stat-sub">registered fingerprints</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Verifications</div>
          <div class="stat-value">{{ stats.totalVerifications }}</div>
          <div class="stat-sub">{{ stats.verificationsToday }} today</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Match Rate</div>
          <div class="stat-value stat-success">{{ stats.successRate }}%</div>
          <div class="stat-sub">{{ stats.matchedCount }} confirmed</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Avg FP Quality</div>
          <div class="stat-value stat-warning">{{ stats.avgImageQuality }}</div>
          <div class="stat-sub">out of 100</div>
        </div>
      </div>

      <!-- Two-column charts -->
      <div v-if="stats" class="charts-row">
        <!-- Pattern distribution -->
        <div class="card chart-card" v-if="stats.patternDistribution?.length">
          <h3 class="chart-title">Fingerprint Patterns</h3>
          <div class="dist-bars">
            <div v-for="p in stats.patternDistribution" :key="p._id" class="dist-row">
              <span :class="['pattern-pill', p._id]" style="width:120px;justify-content:center">
                {{ p._id?.replace(/_/g,' ') || 'unknown' }}
              </span>
              <div class="dist-track">
                <div class="dist-fill" :style="{ width: pct(p.count, stats.totalApplicants) + '%' }" />
              </div>
              <span class="dist-num">{{ p.count }}</span>
            </div>
          </div>
        </div>

        <!-- Quota distribution -->
        <div class="card chart-card" v-if="stats.quotaDistribution?.length">
          <h3 class="chart-title">Quota Distribution</h3>
          <div class="dist-bars">
            <div v-for="q in stats.quotaDistribution" :key="q._id" class="dist-row">
              <span :class="['quota-pill', q._id]" style="width:120px;justify-content:center">
                {{ QUOTA_LABELS[q._id] || q._id }}
              </span>
              <div class="dist-track">
                <div class="dist-fill quota-fill" :style="{ width: pct(q.count, stats.totalApplicants) + '%' }" />
              </div>
              <span class="dist-num">{{ q.count }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters">
        <select v-model="filters.post" class="filter-select" @change="load">
          <option value="">All Posts</option>
          <option v-for="p in metaPosts" :key="p">{{ p }}</option>
        </select>
        <select v-model="filters.ministry" class="filter-select" @change="load">
          <option value="">All Ministries</option>
          <option v-for="m in metaMinistries" :key="m">{{ m }}</option>
        </select>
        <select v-model="filters.quota" class="filter-select" @change="load">
          <option value="">All Quotas</option>
          <option v-for="(label, val) in QUOTA_LABELS" :key="val" :value="val">{{ label }}</option>
        </select>
        <select v-model="filters.pattern" class="filter-select" @change="load">
          <option value="">All Patterns</option>
          <option value="whorl">Whorl</option>
          <option value="loop_left">Loop Left</option>
          <option value="loop_right">Loop Right</option>
          <option value="arch">Arch</option>
          <option value="tented_arch">Tented Arch</option>
          <option value="unknown">Unknown</option>
        </select>
        <button class="btn btn-ghost btn-sm" @click="load">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.51"/></svg>
          Refresh
        </button>
      </div>

      <!-- Table -->
      <div class="card" style="padding:0;overflow:hidden">
        <div v-if="tableLoading" class="loading-block" style="padding:48px">
          <div class="spinner"/><span>Loading applicant fingerprint data…</span>
        </div>
        <div v-else-if="!rows.length" class="empty-state">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <p>No applications found matching your filters.</p>
        </div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>App Tracking ID</th>
                <th>Post Applied</th>
                <th>Ministry</th>
                <th>Quota</th>
                <th>FP Pattern</th>
                <th>FP Quality</th>
                <th>Verifications</th>
                <th>Applied On</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in rows" :key="r._id" @click="$router.push(`/admin/fingerprint/${r.fingerprintId}`)">
                <td><span class="mono app-id">{{ r.appTrackingId }}</span></td>
                <td style="max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                  {{ r.applicationInfo?.postApplied || '—' }}
                </td>
                <td style="max-width:140px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px;color:var(--text-muted)">
                  {{ r.applicationInfo?.ministry || '—' }}
                </td>
                <td>
                  <span :class="['quota-pill', r.applicationInfo?.quota]">
                    {{ QUOTA_LABELS[r.applicationInfo?.quota] || r.applicationInfo?.quota || '—' }}
                  </span>
                </td>
                <td>
                  <span :class="['pattern-pill', r.fingerprintProfile?.pattern_type]">
                    {{ r.fingerprintProfile?.pattern_type?.replace(/_/g,' ') || '—' }}
                  </span>
                </td>
                <td>
                  <div :class="['q-bar', qClass(r.fingerprintProfile?.image_quality)]">
                    <div class="q-track"><div class="q-fill" :style="{ width: (r.fingerprintProfile?.image_quality||0)+'%' }"/></div>
                    <span class="q-num">{{ r.fingerprintProfile?.image_quality ?? '—' }}</span>
                  </div>
                </td>
                <td class="td-center">{{ r.verificationCount }}</td>
                <td class="td-date">{{ fmtDate(r.createdAt) }}</td>
                <td>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="totalPages > 1" class="pagination">
          <button class="btn btn-ghost btn-sm" :disabled="page <= 1" @click="page--; load()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg> Prev
          </button>
          <span class="page-info">Page {{ page }} of {{ totalPages }}</span>
          <button class="btn btn-ghost btn-sm" :disabled="page >= totalPages" @click="page++; load()">
            Next <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useAdminStore } from '../stores/admin.js';
import { adminAPI } from '../api/index.js';

const router   = useRouter();
const admin    = useAdminStore();
const ready    = ref(false);
const showLogin = ref(false);

const loginInput = ref('');
const loginError = ref('');
const loginRef   = ref(null);

const stats          = ref(null);
const rows           = ref([]);
const tableLoading   = ref(false);
const page           = ref(1);
const totalPages     = ref(1);
const metaPosts      = ref([]);
const metaMinistries = ref([]);

const filters = reactive({ post: '', ministry: '', quota: '', pattern: '' });

const QUOTA_LABELS = {
  General:  'General',
  FF:       'FF Descendant',
  Women:    'Women',
  Disabled: 'Disabled',
  Ethnic:   'Ethnic',
  District: 'District',
};

function pct(n, total) { return total ? Math.round((n / total) * 100) : 0; }
function qClass(q)     { return !q ? 'q-low' : q >= 80 ? 'q-high' : q >= 50 ? 'q-medium' : 'q-low'; }
function fmtDate(d) {
  if (!d) return '—';
  const diff = Math.floor((Date.now() - new Date(d)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7)  return `${diff}d ago`;
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function load() {
  tableLoading.value = true;
  try {
    const params = { page: page.value, limit: 15 };
    if (filters.post)     params.post    = filters.post;
    if (filters.ministry) params.ministry= filters.ministry;
    if (filters.quota)    params.quota   = filters.quota;
    if (filters.pattern)  params.pattern = filters.pattern;

    const [fpRes, statsRes, metaRes] = await Promise.all([
      adminAPI.getFingerprints(params),
      adminAPI.getStats(),
      adminAPI.getStats().then(() => fetch('/api/admin/meta', { headers: { Authorization: `Bearer ${admin.token}` } }).then(r => r.json())),
    ]);
    rows.value       = fpRes.data.data;
    totalPages.value = fpRes.data.pages;
    stats.value      = statsRes.data;
    metaPosts.value      = metaRes.posts || [];
    metaMinistries.value = metaRes.ministries || [];
    ready.value = true;
  } catch (e) {
    if (e.message.includes('Unauthorized')) { showLogin.value = true; }
  } finally {
    tableLoading.value = false;
  }
}

async function doLogin() {
  loginError.value = '';
  if (!loginInput.value.trim()) { loginError.value = 'Enter the admin secret.'; return; }
  admin.login(loginInput.value.trim());
  showLogin.value = false;
  loginInput.value = '';
  await load();
}

onMounted(async () => {
  try {
    await load();
  } catch {
    if (!admin.isAuthenticated) {
      showLogin.value = true;
      await nextTick();
      loginRef.value?.focus();
    }
  }
});
</script>

<style scoped>
.admin-header {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 28px;
}
.admin-title { display: flex; align-items: center; gap: 12px; }
.admin-title h1 { font-size: 20px; font-weight: 700; }
.privacy-tag {
  background: var(--danger-bg); border: 1px solid var(--danger-border);
  color: #ff8a8a; font-size: 11px; font-weight: 700;
  padding: 3px 10px; border-radius: 20px; letter-spacing: .04em;
}

/* Charts */
.charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
@media (max-width: 650px) { .charts-row { grid-template-columns: 1fr; } }
.chart-card { padding: 20px 22px; }
.chart-title { font-size: 13px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: .05em; margin-bottom: 14px; }
.dist-bars { display: flex; flex-direction: column; gap: 9px; }
.dist-row  { display: flex; align-items: center; gap: 10px; }
.dist-track { flex: 1; height: 5px; background: var(--border); border-radius: 3px; overflow: hidden; }
.dist-fill  { height: 100%; background: linear-gradient(90deg, var(--primary-dark), var(--primary)); border-radius: 3px; transition: width .6s ease; }
.quota-fill { background: linear-gradient(90deg, #7c3aed, #a855f7); }
.dist-num   { width: 24px; text-align: right; font-size: 13px; color: var(--text-muted); }

/* Filters */
.filters { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
.filter-select {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 8px 12px;
  color: var(--text); font-size: 13px; font-family: inherit;
  outline: none; cursor: pointer; transition: border-color .2s;
}
.filter-select:focus { border-color: var(--primary); }

/* Table */
.app-id  { color: var(--primary-light); font-size: 12px; }
.td-center { text-align: center; color: var(--text-muted); }
.td-date   { color: var(--text-muted); font-size: 13px; white-space: nowrap; }
.empty-state {
  display: flex; flex-direction: column; align-items: center;
  gap: 12px; padding: 60px 20px; color: var(--text-dim); font-size: 14px;
}
.pagination {
  display: flex; align-items: center; justify-content: center;
  gap: 16px; padding: 16px; border-top: 1px solid var(--border);
}
.page-info { font-size: 13px; color: var(--text-muted); }

/* Modal */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,.8);
  backdrop-filter: blur(6px); display: flex;
  align-items: center; justify-content: center; z-index: 200;
}
.modal-box {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 36px;
  width: 90%; max-width: 420px; box-shadow: var(--shadow);
  display: flex; flex-direction: column; gap: 14px;
}
.modal-logo {
  width: 52px; height: 52px; border-radius: 50%;
  background: var(--success-bg); border: 1px solid var(--success-border);
  display: flex; align-items: center; justify-content: center; color: var(--primary);
}
.modal-box h2 { font-size: 20px; font-weight: 700; }
.modal-box p  { color: var(--text-muted); font-size: 14px; line-height: 1.5; }
.modal-box input {
  background: var(--surface2); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 11px 13px;
  color: var(--text); font-size: 14px; font-family: monospace;
  outline: none; width: 100%; transition: border-color .2s;
}
.modal-box input:focus { border-color: var(--primary); }
.modal-hint { font-size: 12px; color: var(--text-dim); line-height: 1.5; }
.modal-hint code {
  background: var(--surface2); border-radius: 4px;
  padding: 1px 5px; font-size: 11px; color: var(--primary-light);
}
</style>
