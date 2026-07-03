import mongoose from 'mongoose';
import crypto from 'crypto';

function genFpId()  { return 'FP-' + crypto.randomBytes(3).toString('hex').toUpperCase(); }
function genAppId() { return 'BDGOV-' + new Date().getFullYear() + '-' + crypto.randomBytes(4).toString('hex').toUpperCase(); }

const userSchema = new mongoose.Schema(
  {
    fingerprintId: { type: String, unique: true, default: genFpId },
    appTrackingId: { type: String, unique: true, default: genAppId },

    // ── HIDDEN FROM ADMIN ─────────────────────────────────────────────
    personalInfo: {
      nameEnglish:          { type: String, required: true },   // Full name in English
      nameBangla:           String,                              // বাংলায় নাম
      fatherName:           { type: String, required: true },
      motherName:           { type: String, required: true },
      dob:                  { type: Date,   required: true },
      gender:               String, // Male / Female / Third Gender
      maritalStatus:        String, // Single / Married / Divorced / Widowed
      religion:             String, // Islam / Hinduism / Christianity / Buddhism / Other
      bloodGroup:           String,
      nationality:          { type: String, default: 'Bangladeshi' },

      nidNumber:            { type: String, required: true },   // জাতীয় পরিচয়পত্র নম্বর
      brnNumber:            String,                              // জন্ম নিবন্ধন নম্বর
      mobile:               { type: String, required: true },
      email:                String,

      permanentDivision:    String,
      permanentDistrict:    String,
      permanentUpazila:     String,
      permanentVillage:     String,
      presentAddress:       String,

      highestEducation:     String,
    },

    // ── VISIBLE TO ADMIN (job-operational, not personal identity) ──────
    applicationInfo: {
      postApplied:         { type: String, required: true },
      ministry:            { type: String, required: true },
      advertisementNo:     String,
      quota:               String, // General / FF / Women / Disabled / Ethnic / District
    },

    // ── BIOMETRIC ────────────────────────────────────────────────────
    fingerprintProfile: {
      image_quality:         Number,
      pattern_type:          String,
      ridge_density:         String,
      core_position:         String,
      delta_count:           Number,
      estimated_ridge_count: Number,
      minutiae_features:     [String],
      ridge_flow:            String,
      unique_markers:        [String],
      summary:               String,
    },

    verificationCount: { type: Number, default: 0 },
    lastVerifiedAt:    Date,
  },
  { timestamps: true }
);

userSchema.index({ 'personalInfo.nidNumber': 1 }, { unique: true });
userSchema.index({ 'personalInfo.mobile':    1 });
userSchema.index({ 'applicationInfo.postApplied': 1 });
userSchema.index({ 'applicationInfo.ministry':    1 });

export default mongoose.model('User', userSchema);
