<template>
  <div>
    <div class="page-header">
      <RouterLink to="/" class="btn btn-ghost btn-sm">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </RouterLink>
      <h1>Job Application — আবেদনপত্র</h1>
    </div>

    <StepProgress :steps="['Personal Info', 'Address & ID', 'Job Details', 'Fingerprint']" :current="step" />

    <!-- ── STEP 1: Personal Information ── -->
    <div v-if="step === 1" class="card">
      <h3 class="card-title">ব্যক্তিগত তথ্য — Personal Information</h3>

      <div class="section-divider">Name</div>
      <div class="form-grid" style="margin-bottom:16px">
        <div class="field">
          <label>Full Name (English) <span class="required">*</span></label>
          <input v-model="form.nameEnglish" type="text" placeholder="e.g. Md. Rahim Uddin" />
        </div>
        <div class="field">
          <label>পূর্ণ নাম (বাংলায়)</label>
          <input v-model="form.nameBangla" type="text" placeholder="যেমন: মোঃ রহিম উদ্দিন" />
        </div>
        <div class="field">
          <label>Father's Name <span class="required">*</span></label>
          <input v-model="form.fatherName" type="text" placeholder="Father's full name" />
        </div>
        <div class="field">
          <label>Mother's Name <span class="required">*</span></label>
          <input v-model="form.motherName" type="text" placeholder="Mother's full name" />
        </div>
      </div>

      <div class="section-divider">Personal Details</div>
      <div class="form-grid-3" style="margin-bottom:16px">
        <div class="field">
          <label>Date of Birth <span class="required">*</span></label>
          <input v-model="form.dob" type="date" />
        </div>
        <div class="field">
          <label>Gender <span class="required">*</span></label>
          <select v-model="form.gender">
            <option value="">Select…</option>
            <option>Male</option>
            <option>Female</option>
            <option>Third Gender</option>
          </select>
        </div>
        <div class="field">
          <label>Marital Status</label>
          <select v-model="form.maritalStatus">
            <option value="">Select…</option>
            <option>Single</option>
            <option>Married</option>
            <option>Divorced</option>
            <option>Widowed</option>
          </select>
        </div>
        <div class="field">
          <label>Religion</label>
          <select v-model="form.religion">
            <option value="">Select…</option>
            <option>Islam</option>
            <option>Hinduism</option>
            <option>Christianity</option>
            <option>Buddhism</option>
            <option>Other</option>
          </select>
        </div>
        <div class="field">
          <label>Blood Group</label>
          <select v-model="form.bloodGroup">
            <option value="">Select…</option>
            <option v-for="g in ['A+','A-','B+','B-','O+','O-','AB+','AB-']" :key="g">{{ g }}</option>
          </select>
        </div>
        <div class="field">
          <label>Nationality</label>
          <input v-model="form.nationality" type="text" placeholder="Bangladeshi" />
        </div>
      </div>

      <div v-if="error" class="alert alert-error" style="margin-bottom:16px">{{ error }}</div>
      <div class="step-actions">
        <button class="btn btn-primary" @click="step1Next">
          Next <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    </div>

    <!-- ── STEP 2: Address & Identification ── -->
    <div v-if="step === 2" class="card">
      <h3 class="card-title">পরিচয় ও যোগাযোগ — Identification & Contact</h3>

      <div class="section-divider">National ID</div>
      <div class="form-grid" style="margin-bottom:16px">
        <div class="field">
          <label>NID Number (জাতীয় পরিচয়পত্র) <span class="required">*</span></label>
          <input v-model="form.nidNumber" type="text" placeholder="10 or 17 digit NID number" />
        </div>
        <div class="field">
          <label>Birth Registration No. (জন্ম নিবন্ধন)</label>
          <input v-model="form.brnNumber" type="text" placeholder="BRN (if NID not available)" />
        </div>
      </div>

      <div class="section-divider">Contact</div>
      <div class="form-grid" style="margin-bottom:16px">
        <div class="field">
          <label>Mobile Number <span class="required">*</span></label>
          <input v-model="form.mobile" type="tel" placeholder="01XXXXXXXXX" />
        </div>
        <div class="field">
          <label>Email Address</label>
          <input v-model="form.email" type="email" placeholder="applicant@email.com" />
        </div>
      </div>

      <div class="section-divider">Permanent Address (স্থায়ী ঠিকানা)</div>
      <div class="form-grid-3" style="margin-bottom:16px">
        <div class="field">
          <label>Division (বিভাগ) <span class="required">*</span></label>
          <select v-model="form.permanentDivision" @change="form.permanentDistrict=''">
            <option value="">Select Division…</option>
            <option v-for="d in DIVISIONS" :key="d">{{ d }}</option>
          </select>
        </div>
        <div class="field">
          <label>District (জেলা) <span class="required">*</span></label>
          <select v-model="form.permanentDistrict">
            <option value="">Select District…</option>
            <option v-for="d in districtsFor(form.permanentDivision)" :key="d">{{ d }}</option>
          </select>
        </div>
        <div class="field">
          <label>Upazila / Thana (উপজেলা)</label>
          <input v-model="form.permanentUpazila" type="text" placeholder="Upazila / Thana name" />
        </div>
        <div class="field" style="grid-column:1/-1">
          <label>Village / Ward / Road (গ্রাম/ওয়ার্ড/রোড)</label>
          <input v-model="form.permanentVillage" type="text" placeholder="Village, post office, ward or road" />
        </div>
      </div>

      <div class="section-divider">Present Address (বর্তমান ঠিকানা)</div>
      <div class="field" style="margin-bottom:8px">
        <label>Present Address</label>
        <input v-model="form.presentAddress" type="text" placeholder="If same as permanent, leave blank" />
      </div>

      <div v-if="error" class="alert alert-error" style="margin:16px 0">{{ error }}</div>
      <div class="step-actions">
        <button class="btn btn-secondary" @click="step--">Back</button>
        <button class="btn btn-primary" @click="step2Next">
          Next <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    </div>

    <!-- ── STEP 3: Job Application Details ── -->
    <div v-if="step === 3" class="card">
      <h3 class="card-title">চাকরির আবেদন তথ্য — Job Application Details</h3>

      <div class="section-divider">Post & Department</div>
      <div class="form-grid" style="margin-bottom:16px">
        <div class="field">
          <label>Post Applied For (পদের নাম) <span class="required">*</span></label>
          <select v-model="form.postApplied">
            <option value="">Select Post…</option>
            <optgroup label="BCS Cadre">
              <option>Assistant Secretary (Administration)</option>
              <option>Assistant Superintendent of Police</option>
              <option>Sub-Divisional Engineer</option>
              <option>Doctor (Health)</option>
            </optgroup>
            <optgroup label="Non-BCS Grade 9">
              <option>Sub-Inspector of Police</option>
              <option>Tax Inspector</option>
              <option>Customs Inspector</option>
              <option>Assistant Engineer</option>
            </optgroup>
            <optgroup label="Grade 10-13">
              <option>Upper Division Assistant (UDA)</option>
              <option>Junior Auditor</option>
              <option>Computer Operator</option>
              <option>Draftsman</option>
            </optgroup>
            <optgroup label="Grade 14-20">
              <option>Lower Division Assistant (LDA)</option>
              <option>Office Assistant</option>
              <option>Data Entry Operator</option>
              <option>Laboratory Assistant</option>
            </optgroup>
          </select>
        </div>
        <div class="field">
          <label>Ministry / Department / Directorate <span class="required">*</span></label>
          <select v-model="form.ministry">
            <option value="">Select Ministry…</option>
            <option v-for="m in MINISTRIES" :key="m">{{ m }}</option>
          </select>
        </div>
        <div class="field">
          <label>Advertisement No. (বিজ্ঞপ্তি নম্বর)</label>
          <input v-model="form.advertisementNo" type="text" placeholder="e.g. MOF/2025/01" />
        </div>
        <div class="field">
          <label>Quota (কোটা)</label>
          <select v-model="form.quota">
            <option value="General">General / Merit (সাধারণ)</option>
            <option value="FF">Freedom Fighter's Descendants (মুক্তিযোদ্ধা)</option>
            <option value="Women">Women (নারী)</option>
            <option value="Disabled">Persons with Disability (প্রতিবন্ধী)</option>
            <option value="Ethnic">Ethnic Minority (ক্ষুদ্র নৃ-গোষ্ঠী)</option>
            <option value="District">District (জেলা)</option>
          </select>
        </div>
      </div>

      <div class="section-divider">Education (শিক্ষাগত যোগ্যতা)</div>
      <div class="field" style="margin-bottom:8px">
        <label>Highest Educational Qualification</label>
        <select v-model="form.highestEducation">
          <option value="">Select…</option>
          <option>JSC / Equivalent</option>
          <option>SSC / Equivalent (Class X)</option>
          <option>HSC / Equivalent (Class XII)</option>
          <option>Diploma</option>
          <option>Bachelor's / Graduation</option>
          <option>Master's / Post-Graduation</option>
          <option>M.Phil</option>
          <option>PhD</option>
        </select>
      </div>

      <div v-if="error" class="alert alert-error" style="margin:16px 0">{{ error }}</div>
      <div class="step-actions">
        <button class="btn btn-secondary" @click="step--">Back</button>
        <button class="btn btn-primary" @click="step3Next">
          Next — Fingerprint <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    </div>

    <!-- ── STEP 4: Fingerprint Capture ── -->
    <div v-if="step === 4" class="card">
      <h3 class="card-title">আঙুলের ছাপ — Fingerprint Registration</h3>
      <p class="card-desc">
        Take a clear photo of your right index finger on a flat, clean surface.
        Ensure the ridges are clearly visible. Good lighting is essential.
      </p>
      <div class="alert alert-info" style="margin:16px 0">
        <strong>Tip:</strong> Press your finger flat on a white surface and photograph from directly above for best results.
      </div>
      <FingerprintCapture @captured="onCaptured" @cleared="onCleared" style="margin-bottom:16px" />
      <div v-if="error" class="alert alert-error" style="margin-bottom:16px">{{ error }}</div>
      <div v-if="loading" class="loading-block">
        <div class="spinner" />
        <span>Analyzing fingerprint with Gemini AI — please wait…</span>
      </div>
      <div class="step-actions">
        <button class="btn btn-secondary" :disabled="loading" @click="step--">Back</button>
        <button class="btn btn-primary" :disabled="!captured || loading" @click="submit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          Submit Application
        </button>
      </div>
    </div>

    <!-- ── STEP 5: Success ── -->
    <div v-if="step === 5" class="card result-success">
      <div class="result-icon success-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h3>Application Submitted — আবেদন সম্পন্ন হয়েছে</h3>
      <p>Your biometric job application has been registered successfully.</p>

      <div class="tracking-box">
        <div class="tracking-label">Application Tracking ID</div>
        <div class="tracking-id mono">{{ result.appTrackingId }}</div>
        <div class="tracking-hint">Save this ID. You will need it to verify your identity at the exam center.</div>
      </div>

      <div class="result-info">
        <div class="info-row"><span class="info-key">Post Applied</span><span class="info-val">{{ form.postApplied }}</span></div>
        <div class="info-row"><span class="info-key">Ministry</span><span class="info-val">{{ form.ministry }}</span></div>
        <div class="info-row"><span class="info-key">Quota</span><span class="info-val">{{ form.quota }}</span></div>
        <div class="info-row"><span class="info-key">FP Pattern</span><span class="info-val">{{ result.patternType?.replace(/_/g,' ') }}</span></div>
        <div class="info-row"><span class="info-key">FP Quality</span><span class="info-val">{{ result.imageQuality }}/100</span></div>
      </div>

      <div class="step-actions" style="justify-content:center;margin-top:4px">
        <RouterLink to="/" class="btn btn-outline">Home</RouterLink>
        <RouterLink to="/verify" class="btn btn-primary">Test Verification</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import StepProgress from '../components/StepProgress.vue';
import FingerprintCapture from '../components/FingerprintCapture.vue';
import { authAPI } from '../api/index.js';

const step    = ref(1);
const error   = ref('');
const loading = ref(false);
const captured = ref(null);
const result   = ref({});

const form = reactive({
  // Step 1
  nameEnglish: '', nameBangla: '', fatherName: '', motherName: '',
  dob: '', gender: '', maritalStatus: '', religion: '', bloodGroup: '',
  nationality: 'Bangladeshi',
  // Step 2
  nidNumber: '', brnNumber: '', mobile: '', email: '',
  permanentDivision: '', permanentDistrict: '', permanentUpazila: '',
  permanentVillage: '', presentAddress: '',
  // Step 3
  postApplied: '', ministry: '', advertisementNo: '', quota: 'General',
  highestEducation: '',
});

const DIVISIONS = ['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Mymensingh', 'Rangpur'];

const DISTRICT_MAP = {
  Dhaka:       ['Dhaka', 'Gazipur', 'Narayanganj', 'Narsingdi', 'Manikganj', 'Munshiganj', 'Rajbari', 'Shariatpur', 'Madaripur', 'Faridpur', 'Gopalganj', 'Tangail', 'Kishoreganj'],
  Chattogram:  ['Chattogram', 'Cox\'s Bazar', 'Rangamati', 'Bandarban', 'Khagrachhari', 'Feni', 'Lakshmipur', 'Noakhali', 'Comilla', 'Chandpur', 'Brahmanbaria'],
  Rajshahi:    ['Rajshahi', 'Natore', 'Naogaon', 'Chapai Nawabganj', 'Sirajganj', 'Pabna', 'Bogura', 'Joypurhat'],
  Khulna:      ['Khulna', 'Bagerhat', 'Satkhira', 'Jessore', 'Narail', 'Magura', 'Jhenaidah', 'Chuadanga', 'Kushtia', 'Meherpur'],
  Barishal:    ['Barishal', 'Barguna', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur'],
  Sylhet:      ['Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  Mymensingh:  ['Mymensingh', 'Jamalpur', 'Sherpur', 'Netrokona'],
  Rangpur:     ['Rangpur', 'Dinajpur', 'Gaibandha', 'Kurigram', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Thakurgaon'],
};

function districtsFor(div) { return DISTRICT_MAP[div] || []; }

const MINISTRIES = [
  'Ministry of Public Administration',
  'Ministry of Finance',
  'Ministry of Home Affairs',
  'Ministry of Foreign Affairs',
  'Ministry of Education',
  'Ministry of Health & Family Welfare',
  'Ministry of Agriculture',
  'Ministry of Food',
  'Ministry of Commerce',
  'Ministry of Industries',
  'Ministry of Law, Justice and Parliamentary Affairs',
  'Ministry of Information and Broadcasting',
  'Ministry of Science and Technology',
  'Bangladesh Police',
  'Bangladesh Army',
  'Bangladesh Public Service Commission (BPSC)',
  'Bangladesh Civil Service (Administration)',
  'Ministry of Road Transport and Bridges',
  'Ministry of Water Resources',
  'Ministry of Environment, Forest and Climate Change',
  'Ministry of Land',
  'Revenue Board (NBR)',
  'Bangladesh Bank',
  'Other',
];

function step1Next() {
  error.value = '';
  if (!form.nameEnglish || !form.fatherName || !form.motherName || !form.dob || !form.gender) {
    error.value = 'Please fill all required fields: Full Name (English), Father\'s Name, Mother\'s Name, Date of Birth, and Gender.';
    return;
  }
  step.value = 2;
}

function step2Next() {
  error.value = '';
  if (!form.nidNumber || !form.mobile) {
    error.value = 'NID Number and Mobile Number are required.';
    return;
  }
  if (!form.permanentDivision || !form.permanentDistrict) {
    error.value = 'Please select your permanent division and district.';
    return;
  }
  step.value = 3;
}

function step3Next() {
  error.value = '';
  if (!form.postApplied || !form.ministry) {
    error.value = 'Please select the post you are applying for and the ministry/department.';
    return;
  }
  step.value = 4;
}

function onCaptured(data) { captured.value = data; }
function onCleared()       { captured.value = null; }

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    const personalInfo = {
      nameEnglish: form.nameEnglish, nameBangla: form.nameBangla,
      fatherName: form.fatherName, motherName: form.motherName,
      dob: form.dob, gender: form.gender, maritalStatus: form.maritalStatus,
      religion: form.religion, bloodGroup: form.bloodGroup, nationality: form.nationality,
      nidNumber: form.nidNumber, brnNumber: form.brnNumber,
      mobile: form.mobile, email: form.email,
      permanentDivision: form.permanentDivision, permanentDistrict: form.permanentDistrict,
      permanentUpazila: form.permanentUpazila, permanentVillage: form.permanentVillage,
      presentAddress: form.presentAddress, highestEducation: form.highestEducation,
    };
    const applicationInfo = {
      postApplied: form.postApplied, ministry: form.ministry,
      advertisementNo: form.advertisementNo, quota: form.quota,
    };
    const res = await authAPI.register(personalInfo, applicationInfo, captured.value.imageB64, captured.value.imageMime);
    result.value = res.data;
    step.value = 5;
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.card-title { font-size: 17px; font-weight: 700; }
.card-desc  { color: var(--text-muted); font-size: 14px; margin-top: 6px; line-height: 1.55; }
.step-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }

/* Success */
.result-success {
  display: flex; flex-direction: column; align-items: center;
  gap: 18px; text-align: center;
  border-color: var(--primary) !important;
  box-shadow: 0 0 40px rgba(0,168,107,.08);
}
.result-icon {
  width: 72px; height: 72px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
}
.success-icon { background: var(--success-bg); color: var(--primary); }
.result-success h3 { font-size: 20px; font-weight: 800; }
.result-success > p { color: var(--text-muted); }

/* Tracking box */
.tracking-box {
  background: #00200f;
  border: 2px solid var(--primary);
  border-radius: var(--radius);
  padding: 20px 24px;
  text-align: center;
  width: 100%; max-width: 400px;
}
.tracking-label { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: var(--text-muted); margin-bottom: 8px; }
.tracking-id    { font-size: 22px; font-weight: 800; color: var(--primary-light); letter-spacing: .05em; }
.tracking-hint  { font-size: 12px; color: var(--text-muted); margin-top: 8px; line-height: 1.5; }

/* Info rows */
.result-info {
  background: var(--surface2); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 14px 18px;
  width: 100%; max-width: 400px; text-align: left;
}
.info-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 5px 0; border-bottom: 1px solid var(--border);
  font-size: 14px; gap: 12px;
}
.info-row:last-child { border-bottom: none; }
.info-key { color: var(--text-muted); flex-shrink: 0; }
.info-val { color: var(--text); font-weight: 500; }
</style>
