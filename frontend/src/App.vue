<template>
  <div class="page">

    <!-- ── Upload ── -->
    <div v-if="step === 'upload'" class="center-wrap">
      <header class="site-header">
        <div class="lipi-logo">
          <span class="lipi-en">LIPI</span>
          <span class="lipi-bn">লিপি</span>
        </div>
        <p class="lipi-tagline">AI-powered exam marking for Bangladeshi students</p>
        <p class="lipi-tagline-bn">বাংলাদেশী শিক্ষার্থীদের জন্য AI পরীক্ষা মূল্যায়ন</p>
      </header>

      <div class="card upload-card">
        <div class="upload-grid">
          <label class="zone" :class="{ filled: qpFile }">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M9 12h6m-3-3v6M4 6h16M4 10h2M4 14h2M4 18h2M8 6v14a2 2 0 002 2h8a2 2 0 002-2V6"/>
            </svg>
            <span class="zone-title">Question Paper</span>
            <span class="zone-name">{{ qpFile ? qpFile.name : 'Click to upload PDF' }}</span>
            <input type="file" accept=".pdf" @change="e => qpFile = e.target.files[0]" />
          </label>

          <label class="zone" :class="{ filled: asFile }">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
            </svg>
            <span class="zone-title">Answer Script</span>
            <span class="zone-name">{{ asFile ? asFile.name : 'Click to upload PDF' }}</span>
            <input type="file" accept=".pdf" @change="e => asFile = e.target.files[0]" />
          </label>
        </div>

        <!-- Marking mode -->
        <div class="mode-selector">
          <span class="mode-label">Marking Mode</span>
          <div class="mode-buttons">
            <button
              v-for="m in modes" :key="m.value" type="button"
              class="mode-btn" :class="[`mode-${m.value}`, { active: mode === m.value }]"
              @click="mode = m.value"
            >{{ m.label }}</button>
          </div>
          <span class="mode-hint">{{ modeHints[mode] }}</span>
        </div>

        <p v-if="error" class="error-msg">{{ error }}</p>

        <button class="btn-mark" :disabled="!qpFile || !asFile" @click="submit">
          Mark Paper
        </button>
      </div>

      <div class="grade-legend">
        <span class="legend-title">NCTB Scale</span>
        <span v-for="g in gradeScale" :key="g.grade" class="legend-chip" :class="g.cls">
          {{ g.grade }} <em>{{ g.range }}</em>
        </span>
      </div>
    </div>

    <!-- ── Loading ── -->
    <div v-else-if="step === 'loading'" class="center-wrap">
      <div class="card loading-card">
        <div class="lipi-logo" style="justify-content:center;margin-bottom:1.2rem;">
          <span class="lipi-en" style="font-size:1.5rem;">LIPI</span>
          <span class="lipi-bn" style="font-size:0.9rem;">লিপি</span>
        </div>
        <div class="spinner"></div>
        <p class="loading-text">AI is marking the paper…</p>
        <small>Reading both PDFs, awarding marks, building report — usually 20–40 s</small>
      </div>
    </div>

    <!-- ── Report card ── -->
    <div v-else-if="step === 'report'" class="report-wrap">

      <div class="report-card" id="report">

        <!-- Accent bar -->
        <div class="rc-accent-bar"></div>

        <!-- Header -->
        <div class="rc-header">
          <div class="rc-title-block">
            <div class="rc-branding">
              <span class="rc-brand-name">LIPI</span>
              <span class="rc-brand-sep">·</span>
              <span class="rc-brand-bn">লিপি</span>
              <span class="rc-label">Examination Report Card</span>
            </div>
            <h2 class="rc-exam-title">{{ report.student_info.exam_title }}</h2>
            <p class="rc-subject">{{ report.student_info.subject }}</p>
          </div>
          <div class="grade-badge" :class="gradeClass">
            <span class="gb-grade">{{ report.marking_summary.grade }}</span>
            <span class="gb-gpa">GPA {{ gpaStr }}</span>
          </div>
        </div>

        <!-- Student meta -->
        <div class="rc-meta">
          <div class="meta-pill">
            <span class="meta-key">Student</span>
            <span class="meta-val">{{ report.student_info.name }}</span>
          </div>
          <div v-if="report.student_info.student_id" class="meta-pill">
            <span class="meta-key">Roll</span>
            <span class="meta-val">{{ report.student_info.student_id }}</span>
          </div>
          <div v-if="report.student_info.class_level" class="meta-pill">
            <span class="meta-key">Level</span>
            <span class="meta-val">{{ report.student_info.class_level }}</span>
          </div>
          <div v-if="report.student_info.institution" class="meta-pill">
            <span class="meta-key">Institution</span>
            <span class="meta-val">{{ report.student_info.institution }}</span>
          </div>
          <div v-if="report.student_info.board" class="meta-pill">
            <span class="meta-key">Board</span>
            <span class="meta-val">{{ report.student_info.board }}</span>
          </div>
          <div v-if="report.student_info.date" class="meta-pill">
            <span class="meta-key">Date</span>
            <span class="meta-val">{{ report.student_info.date }}</span>
          </div>
          <div class="meta-pill mode-pill" :class="`mode-pill-${markedMode}`">
            <span class="meta-key">Mode</span>
            <span class="meta-val">{{ markedMode.charAt(0).toUpperCase() + markedMode.slice(1) }}</span>
          </div>
        </div>

        <!-- Score banner -->
        <div class="score-banner" :class="gradeClass">
          <div class="score-section">
            <div class="score-top">
              <span class="score-big">{{ report.marking_summary.marks_obtained }}</span>
              <span class="score-of">/ {{ report.marking_summary.total_marks }}</span>
            </div>
            <div class="score-hint">Marks Obtained</div>
          </div>
          <div class="score-divider"></div>
          <div class="score-section">
            <div class="score-top">
              <span class="score-big">{{ report.marking_summary.percentage }}</span>
              <span class="score-of">%</span>
            </div>
            <div class="score-hint">Percentage</div>
          </div>
          <div class="score-divider"></div>
          <div class="score-section">
            <div class="score-top">
              <span class="score-big">{{ gpaStr }}</span>
            </div>
            <div class="score-hint">
              GPA &nbsp;
              <span class="score-pf" :class="report.marking_summary.pass_fail === 'PASS' ? 'pf-pass' : 'pf-fail'">
                {{ report.marking_summary.pass_fail }}
              </span>
            </div>
          </div>
        </div>

        <!-- Question breakdown -->
        <div class="section-label">Question Breakdown</div>
        <table class="q-table">
          <thead>
            <tr>
              <th>Q#</th>
              <th>Question</th>
              <th>Student Answer</th>
              <th class="col-num">Alloc.</th>
              <th class="col-num">Awarded</th>
              <th>Feedback</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="q in report.questions" :key="q.number">
              <td class="td-num bold">{{ q.number }}</td>
              <td class="td-text">{{ q.question_text }}</td>
              <td class="td-text dim">{{ q.student_answer_summary }}</td>
              <td class="td-num">{{ q.marks_allocated }}</td>
              <td class="td-num" :class="markClass(q)">{{ q.marks_awarded }}</td>
              <td class="td-feedback">{{ q.feedback }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="totals-row">
              <td colspan="3" class="totals-label">Total</td>
              <td class="td-num bold">{{ report.marking_summary.total_marks }}</td>
              <td class="td-num bold">{{ report.marking_summary.marks_obtained }}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>

        <!-- Overall assessment -->
        <div class="section-label">Overall Assessment</div>
        <p class="overall-text">{{ report.overall_feedback }}</p>

        <div class="two-col">
          <div class="col-box strengths">
            <div class="col-box-title">Strengths</div>
            <ul>
              <li v-for="(s, i) in report.strengths" :key="i">{{ s }}</li>
            </ul>
          </div>
          <div class="col-box improvements">
            <div class="col-box-title">Areas for Improvement</div>
            <ul>
              <li v-for="(a, i) in report.areas_for_improvement" :key="i">{{ a }}</li>
            </ul>
          </div>
        </div>

        <!-- NCTB scale -->
        <div class="nctb-ref">
          <span class="nctb-ref-label">NCTB Scale:</span>
          <span v-for="g in gradeScale" :key="g.grade" class="nctb-chip" :class="g.cls">{{ g.grade }} {{ g.range }}</span>
          <span class="nctb-pass-note">Pass: ≥ 33%</span>
        </div>

        <div class="rc-footer">
          Marked by <strong>LIPI (লিপি)</strong> &nbsp;·&nbsp;
          Bangladesh National Curriculum Standard &nbsp;·&nbsp; {{ today }}
        </div>
      </div>

      <!-- Actions (hidden when printing) -->
      <div class="report-actions no-print">
        <button class="btn-secondary" @click="reset">Mark Another</button>
        <button class="btn-secondary" @click="printReport">Print Report</button>
        <button class="btn-primary" @click="downloadPDF">
          <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16" style="flex-shrink:0">
            <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd"/>
          </svg>
          Download PDF
        </button>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const step       = ref('upload');
const qpFile     = ref(null);
const asFile     = ref(null);
const report     = ref(null);
const pdfB64     = ref('');
const error      = ref('');
const mode       = ref('medium');
const markedMode = ref('medium');
const today      = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const modes = [
  { value: 'easy',   label: 'Easy'   },
  { value: 'medium', label: 'Medium' },
  { value: 'hard',   label: 'Hard'   },
];

const modeHints = {
  easy:   'Lenient — benefit of the doubt, liberal partial credit',
  medium: 'Balanced — fair marking per the scheme',
  hard:   'Strict — precise answers required, minimal leniency',
};

const gradeScale = [
  { grade: 'A+', range: '≥80%',  cls: 'gs-aplus'  },
  { grade: 'A',  range: '70–79', cls: 'gs-a'      },
  { grade: 'A-', range: '60–69', cls: 'gs-aminus' },
  { grade: 'B',  range: '50–59', cls: 'gs-b'      },
  { grade: 'C',  range: '40–49', cls: 'gs-c'      },
  { grade: 'D',  range: '33–39', cls: 'gs-d'      },
  { grade: 'F',  range: '<33%',  cls: 'gs-f'      },
];

const gradeClass = computed(() => {
  switch (report.value?.marking_summary?.grade) {
    case 'A+': return 'grade-aplus';
    case 'A':  return 'grade-a';
    case 'A-': return 'grade-aminus';
    case 'B':  return 'grade-b';
    case 'C':  return 'grade-c';
    case 'D':  return 'grade-d';
    default:   return 'grade-f';
  }
});

const gpaStr = computed(() => Number(report.value?.marking_summary?.gpa ?? 0).toFixed(2));

function markClass(q) {
  if (q.marks_awarded === 0)                 return 'mark-zero';
  if (q.marks_awarded === q.marks_allocated) return 'mark-full';
  return 'mark-partial';
}

async function submit() {
  error.value = '';
  step.value  = 'loading';

  const body = new FormData();
  body.append('questionPaper', qpFile.value);
  body.append('answerScript',  asFile.value);
  body.append('mode',          mode.value);

  try {
    const res  = await fetch('/api/mark', { method: 'POST', body });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Marking failed');
    report.value     = data.report;
    pdfB64.value     = data.pdf;
    markedMode.value = data.mode ?? mode.value;
    step.value       = 'report';
  } catch (err) {
    error.value = err.message;
    step.value  = 'upload';
  }
}

function downloadPDF() {
  const raw   = atob(pdfB64.value);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `LIPI-${report.value?.student_info?.name ?? 'Marked'}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function printReport() { window.print(); }

function reset() {
  step.value       = 'upload';
  qpFile.value     = null;
  asFile.value     = null;
  report.value     = null;
  pdfB64.value     = '';
  error.value      = '';
  mode.value       = 'medium';
  markedMode.value = 'medium';
}
</script>

<style>
/* ── Reset & base ── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #eef3ee;
  color: #1a2e1a;
  min-height: 100vh;
}

/* ── Layout ── */
.page { min-height: 100vh; padding: 2rem 1rem 3rem; }
.center-wrap { max-width: 700px; margin: 0 auto; }

/* ── LIPI branding ── */
.site-header { text-align: center; margin-bottom: 2rem; }
.lipi-logo { display: inline-flex; align-items: baseline; gap: 0.45rem; margin-bottom: 0.45rem; }
.lipi-en   { font-size: 3rem; font-weight: 800; color: #006A4E; letter-spacing: -1.5px; line-height: 1; }
.lipi-bn   { font-size: 1.5rem; font-weight: 500; color: #006A4E; opacity: 0.6; }
.lipi-tagline    { color: #445544; font-size: 0.94rem; }
.lipi-tagline-bn { color: #778877; font-size: 0.8rem; margin-top: 0.2rem; }

/* ── Grade legend ── */
.grade-legend {
  display: flex; flex-wrap: wrap; align-items: center;
  gap: 0.4rem; margin-top: 1.2rem; justify-content: center;
}
.legend-title { font-size: 0.71rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #889988; margin-right: 0.2rem; }
.legend-chip  { font-size: 0.71rem; font-weight: 600; padding: 0.18rem 0.5rem; border-radius: 20px; border: 1px solid; }
.legend-chip em { font-style: normal; opacity: 0.75; margin-left: 0.2rem; }

/* ── Card ── */
.card { background: #fff; border-radius: 12px; box-shadow: 0 2px 14px rgba(0,0,0,0.08); padding: 2rem; }

/* ── Upload ── */
.upload-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem; margin-bottom: 1.4rem; }
@media (max-width: 520px) { .upload-grid { grid-template-columns: 1fr; } }

.zone {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 0.45rem; padding: 1.8rem 1rem;
  border: 2px dashed #b8ccb8; border-radius: 10px;
  cursor: pointer; transition: border-color .2s, background .2s; text-align: center;
}
.zone:hover  { border-color: #006A4E; background: #f2faf5; }
.zone.filled { border-style: solid; border-color: #006A4E; background: #f0fdf4; }
.zone svg { width: 34px; height: 34px; color: #9ab49a; }
.zone.filled svg { color: #006A4E; }
.zone-title { font-weight: 600; font-size: 0.88rem; color: #445544; }
.zone-name  { font-size: 0.78rem; color: #667766; word-break: break-all; }
.zone.filled .zone-name { color: #006A4E; font-weight: 500; }
.zone input { display: none; }

.error-msg {
  background: #fff0f0; border: 1px solid #fca5a5;
  border-radius: 8px; color: #b91c1c;
  padding: 0.65rem 1rem; font-size: 0.87rem; margin-bottom: 1rem;
}

.btn-mark {
  width: 100%; padding: 0.88rem;
  background: #006A4E; color: #fff;
  font-size: 1rem; font-weight: 600;
  border: none; border-radius: 8px; cursor: pointer;
  transition: background .2s;
}
.btn-mark:hover:not(:disabled) { background: #005540; }
.btn-mark:disabled { opacity: 0.4; cursor: not-allowed; }

/* ── Loading ── */
.loading-card { text-align: center; padding: 3.5rem 2rem; }
.spinner {
  width: 48px; height: 48px;
  border: 4px solid #d1e8d8; border-top-color: #006A4E;
  border-radius: 50%; animation: spin .8s linear infinite; margin: 0 auto 1.4rem;
}
@keyframes spin { to { transform: rotate(360deg); } }
.loading-text { font-size: 1.05rem; color: #333; font-weight: 500; }
.loading-card small { color: #889988; font-size: 0.83rem; margin-top: 0.35rem; display: block; }

/* ── Report wrapper ── */
.report-wrap { max-width: 960px; margin: 0 auto; }

/* ── Report card ── */
.report-card { background: #fff; border-radius: 12px; box-shadow: 0 2px 20px rgba(0,0,0,0.1); overflow: hidden; }

.rc-accent-bar { height: 5px; background: linear-gradient(90deg, #006A4E 0%, #00a86b 60%, #f42a41 100%); }

/* Header */
.rc-header {
  display: flex; align-items: flex-start; justify-content: space-between;
  padding: 1.5rem 2rem 1.2rem; border-bottom: 1px solid #e4ede4;
}
.rc-branding { display: flex; align-items: baseline; gap: 0.35rem; margin-bottom: 0.5rem; }
.rc-brand-name { font-size: 1rem; font-weight: 800; color: #006A4E; letter-spacing: -0.5px; }
.rc-brand-sep  { color: #bbb; font-size: 0.8rem; }
.rc-brand-bn   { font-size: 0.82rem; color: #006A4E; opacity: 0.65; }
.rc-label      { font-size: 0.68rem; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: #94a894; margin-left: 0.6rem; }
.rc-exam-title { font-size: 1.25rem; font-weight: 700; color: #1a2e1a; line-height: 1.2; }
.rc-subject    { color: #556655; font-size: 0.88rem; margin-top: 0.2rem; }

/* Grade badge */
.grade-badge {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  width: 76px; height: 76px; border-radius: 50%; flex-shrink: 0; color: #fff;
}
.gb-grade { font-size: 1.8rem; font-weight: 800; line-height: 1; }
.gb-gpa   { font-size: 0.62rem; font-weight: 600; opacity: 0.9; margin-top: 1px; }

.grade-aplus  { background: #006A4E; }
.grade-a      { background: #16a34a; }
.grade-aminus { background: #0d9488; }
.grade-b      { background: #2563eb; }
.grade-c      { background: #d97706; }
.grade-d      { background: #ea580c; }
.grade-f      { background: #dc2626; }

/* Meta pills */
.rc-meta {
  display: flex; flex-wrap: wrap; gap: 0.5rem;
  padding: 0.85rem 2rem; background: #f8fbf8; border-bottom: 1px solid #e4ede4;
}
.meta-pill {
  display: flex; gap: 0.4rem; background: #fff;
  border: 1px solid #d4e4d4; border-radius: 20px; padding: 0.28rem 0.75rem; font-size: 0.82rem;
}
.meta-key { color: #94a894; font-weight: 500; }
.meta-val { color: #1a2e1a; font-weight: 600; }

/* Score banner */
.score-banner {
  display: flex; align-items: center; justify-content: center;
  gap: 2rem; padding: 1.3rem 2rem; color: #fff;
}
.score-banner.grade-aplus  { background: linear-gradient(135deg, #004d38, #006A4E); }
.score-banner.grade-a      { background: linear-gradient(135deg, #14532d, #16a34a); }
.score-banner.grade-aminus { background: linear-gradient(135deg, #134e4a, #0d9488); }
.score-banner.grade-b      { background: linear-gradient(135deg, #1e3a8a, #2563eb); }
.score-banner.grade-c      { background: linear-gradient(135deg, #92400e, #d97706); }
.score-banner.grade-d      { background: linear-gradient(135deg, #9a3412, #ea580c); }
.score-banner.grade-f      { background: linear-gradient(135deg, #991b1b, #dc2626); }

.score-section { text-align: center; }
.score-top     { display: flex; align-items: baseline; justify-content: center; gap: 0.15rem; }
.score-big     { font-size: 2.4rem; font-weight: 800; line-height: 1; }
.score-of      { font-size: 1rem; opacity: 0.8; }
.score-hint    { font-size: 0.72rem; opacity: 0.8; margin-top: 0.2rem; display: flex; align-items: center; justify-content: center; gap: 0.4rem; }
.score-divider { width: 1px; height: 52px; background: rgba(255,255,255,0.25); }
.score-pf      { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.8px; padding: 0.15rem 0.5rem; border-radius: 4px; }
.pf-pass { background: rgba(255,255,255,0.25); }
.pf-fail { background: rgba(0,0,0,0.25); }

/* Section label */
.section-label {
  font-size: 0.68rem; font-weight: 700; letter-spacing: 1.5px;
  text-transform: uppercase; color: #94a894; padding: 1.2rem 2rem 0.5rem;
}

/* Question table */
.q-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
.q-table th {
  background: #f8fbf8; color: #5a7a5a; font-weight: 600; text-align: left;
  padding: 0.55rem 0.8rem; border-bottom: 2px solid #e4ede4; font-size: 0.76rem;
}
.q-table td { padding: 0.6rem 0.8rem; border-bottom: 1px solid #f0f5f0; vertical-align: top; line-height: 1.4; }
.q-table tbody tr:hover td { background: #fafdf9; }

.td-num      { text-align: center; width: 48px; }
.td-text     { max-width: 180px; }
.td-feedback { color: #445544; font-size: 0.79rem; }
.col-num     { text-align: center; }
.bold        { font-weight: 700; }
.dim         { color: #778877; }

.mark-full    { color: #006A4E; font-weight: 700; }
.mark-partial { color: #2563eb; font-weight: 600; }
.mark-zero    { color: #dc2626; font-weight: 600; }

.totals-row td { background: #f8fbf8; border-top: 2px solid #e4ede4; font-weight: 600; font-size: 0.87rem; }
.totals-label  { padding-left: 0.8rem; color: #556655; }

/* Overall + two-col */
.overall-text { padding: 0.3rem 2rem 1.2rem; color: #334433; font-size: 0.87rem; line-height: 1.65; }
.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; padding: 0 2rem 1.2rem; }
@media (max-width: 560px) { .two-col { grid-template-columns: 1fr; } }

.col-box { border-radius: 8px; padding: 0.9rem 1rem; font-size: 0.84rem; }
.col-box-title { font-weight: 700; font-size: 0.72rem; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 0.55rem; }
.col-box ul { padding-left: 1.1rem; }
.col-box li { margin-bottom: 0.35rem; line-height: 1.45; }
.strengths    { background: #f0fdf4; color: #14532d; }
.improvements { background: #fff7ed; color: #7c2d12; }
.strengths .col-box-title    { color: #006A4E; }
.improvements .col-box-title { color: #c2410c; }

/* NCTB reference */
.nctb-ref {
  display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem;
  padding: 0.7rem 2rem; border-top: 1px solid #e4ede4; background: #f8fbf8;
}
.nctb-ref-label { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #94a894; margin-right: 0.2rem; }
.nctb-chip { font-size: 0.68rem; font-weight: 600; padding: 0.15rem 0.45rem; border-radius: 20px; border: 1px solid; }
.nctb-pass-note { font-size: 0.68rem; color: #94a894; margin-left: auto; }

/* Footer */
.rc-footer { text-align: center; padding: 0.8rem 2rem; border-top: 1px solid #e4ede4; font-size: 0.73rem; color: #94a894; }
.rc-footer strong { color: #006A4E; }

/* Report actions */
.report-actions { display: flex; gap: 0.8rem; justify-content: flex-end; padding: 1.2rem 0; }

.btn-secondary {
  padding: 0.65rem 1.2rem;
  border: 1.5px solid #b8ccb8; border-radius: 8px;
  background: #fff; color: #445544;
  font-size: 0.88rem; font-weight: 500; cursor: pointer;
  transition: border-color .2s, color .2s;
}
.btn-secondary:hover { border-color: #006A4E; color: #006A4E; }

.btn-primary {
  display: flex; align-items: center; gap: 0.45rem;
  padding: 0.65rem 1.3rem;
  background: #006A4E; color: #fff;
  border: none; border-radius: 8px;
  font-size: 0.88rem; font-weight: 600; cursor: pointer;
  transition: background .2s;
}
.btn-primary:hover { background: #005540; }

/* Grade chip colours */
.gs-aplus  { background: #f0fdf4; border-color: #006A4E; color: #006A4E; }
.gs-a      { background: #f0fdf4; border-color: #16a34a; color: #16a34a; }
.gs-aminus { background: #f0fdfa; border-color: #0d9488; color: #0d9488; }
.gs-b      { background: #eff6ff; border-color: #2563eb; color: #2563eb; }
.gs-c      { background: #fffbeb; border-color: #d97706; color: #d97706; }
.gs-d      { background: #fff7ed; border-color: #ea580c; color: #ea580c; }
.gs-f      { background: #fef2f2; border-color: #dc2626; color: #dc2626; }

/* ── Mode selector ── */
.mode-selector {
  display: flex; flex-direction: column; gap: 0.5rem;
  margin-bottom: 1.2rem;
}
.mode-label {
  font-size: 0.78rem; font-weight: 600; color: #667766;
  text-transform: uppercase; letter-spacing: 0.8px;
}
.mode-buttons { display: flex; gap: 0; border-radius: 8px; overflow: hidden; border: 1.5px solid #b8ccb8; }
.mode-btn {
  flex: 1; padding: 0.6rem 0.5rem;
  font-size: 0.88rem; font-weight: 600;
  background: #fff; color: #667766;
  border: none; border-right: 1.5px solid #b8ccb8;
  cursor: pointer; transition: background .15s, color .15s;
}
.mode-btn:last-child { border-right: none; }
.mode-btn:hover { background: #f2faf5; }

.mode-btn.mode-easy.active   { background: #f0fdf4; color: #006A4E; }
.mode-btn.mode-medium.active { background: #eff6ff; color: #2563eb; }
.mode-btn.mode-hard.active   { background: #fef2f2; color: #dc2626; }

.mode-hint { font-size: 0.76rem; color: #94a894; font-style: italic; }

/* Mode pill on report card */
.mode-pill-easy   { border-color: #86efac !important; }
.mode-pill-easy   .meta-val { color: #006A4E !important; }
.mode-pill-medium { border-color: #93c5fd !important; }
.mode-pill-medium .meta-val { color: #2563eb !important; }
.mode-pill-hard   { border-color: #fca5a5 !important; }
.mode-pill-hard   .meta-val { color: #dc2626 !important; }

/* ── Print ── */
@media print {
  body { background: #fff; }
  .no-print { display: none !important; }
  .page { padding: 0; }
  .report-wrap { max-width: 100%; margin: 0; }
  .report-card { box-shadow: none; border-radius: 0; }
  .rc-header { padding: 1rem 1.5rem 0.8rem; }
  .rc-meta, .score-banner { padding-left: 1.5rem; padding-right: 1.5rem; }
  .section-label, .overall-text { padding-left: 1.5rem; padding-right: 1.5rem; }
  .two-col { padding: 0 1.5rem 1rem; }
  .nctb-ref { padding: 0.5rem 1.5rem; }
  .rc-footer { padding: 0.6rem 1.5rem; }
  .q-table th, .q-table td { font-size: 0.76rem; padding: 0.4rem 0.6rem; }
  .score-big { font-size: 1.8rem; }
  .grade-badge { width: 60px; height: 60px; }
  .gb-grade { font-size: 1.4rem; }
}
</style>
