import express from 'express';
import User from '../models/User.js';
import VerificationLog from '../models/VerificationLog.js';
import { extractFingerprintProfile, compareFingerprints } from '../utils/gemini.js';

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ── REGISTER ──────────────────────────────────────────────────────────────
router.post('/register', wrap(async (req, res) => {
  const { personalInfo, applicationInfo, imageB64, imageMime } = req.body;

  if (!personalInfo || !applicationInfo || !imageB64 || !imageMime) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const { nameEnglish, fatherName, motherName, dob, nidNumber, mobile } = personalInfo;
  const { postApplied, ministry } = applicationInfo;

  if (!nameEnglish || !fatherName || !motherName || !dob || !nidNumber || !mobile) {
    return res.status(400).json({ error: 'Required personal fields: name, father name, mother name, date of birth, NID number, mobile' });
  }
  if (!postApplied || !ministry) {
    return res.status(400).json({ error: 'Post applied and ministry/department are required' });
  }

  const existing = await User.findOne({ 'personalInfo.nidNumber': nidNumber.trim() });
  if (existing) {
    return res.status(409).json({ error: 'An application with this NID number is already registered' });
  }

  const profile = await extractFingerprintProfile(imageB64, imageMime);

  if (profile.image_quality < 20) {
    return res.status(422).json({
      error: `Fingerprint image quality too low (${profile.image_quality}/100). Please use a clearer photo with good lighting.`,
    });
  }

  const user = await User.create({
    personalInfo: {
      nameEnglish:       nameEnglish.trim(),
      nameBangla:        personalInfo.nameBangla?.trim() || '',
      fatherName:        fatherName.trim(),
      motherName:        motherName.trim(),
      dob:               new Date(dob),
      gender:            personalInfo.gender || '',
      maritalStatus:     personalInfo.maritalStatus || '',
      religion:          personalInfo.religion || '',
      bloodGroup:        personalInfo.bloodGroup || '',
      nationality:       personalInfo.nationality || 'Bangladeshi',
      nidNumber:         nidNumber.trim(),
      brnNumber:         personalInfo.brnNumber?.trim() || '',
      mobile:            mobile.trim(),
      email:             personalInfo.email?.toLowerCase().trim() || '',
      permanentDivision: personalInfo.permanentDivision || '',
      permanentDistrict: personalInfo.permanentDistrict || '',
      permanentUpazila:  personalInfo.permanentUpazila || '',
      permanentVillage:  personalInfo.permanentVillage?.trim() || '',
      presentAddress:    personalInfo.presentAddress?.trim() || '',
      highestEducation:  personalInfo.highestEducation || '',
    },
    applicationInfo: {
      postApplied:     postApplied.trim(),
      ministry:        ministry.trim(),
      advertisementNo: applicationInfo.advertisementNo?.trim() || '',
      quota:           applicationInfo.quota || 'General',
    },
    fingerprintProfile: profile,
  });

  res.status(201).json({
    message: 'Application registered successfully',
    appTrackingId:  user.appTrackingId,
    fingerprintId:  user.fingerprintId,
    patternType:    profile.pattern_type,
    imageQuality:   profile.image_quality,
  });
}));

// ── VERIFY ────────────────────────────────────────────────────────────────
router.post('/verify', wrap(async (req, res) => {
  const { query, imageB64, imageMime } = req.body;
  if (!query || !imageB64 || !imageMime) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const user = await findApplicant(query.trim());
  if (!user) {
    return res.status(404).json({ error: `No application found for "${query.trim()}"` });
  }

  const result = await compareFingerprints(imageB64, imageMime, user.fingerprintProfile);

  await VerificationLog.create({
    fingerprintId: user.fingerprintId,
    userId:        user._id,
    result: {
      match:             result.match,
      confidence:        result.confidence,
      reasoning:         result.reasoning,
      matching_features: result.matching_features  || [],
      differing_features:result.differing_features || [],
    },
    imageQuality: result.image_quality,
  });

  user.verificationCount += 1;
  if (result.match) user.lastVerifiedAt = new Date();
  await user.save();

  res.json({
    match:             result.match,
    confidence:        result.confidence,
    // Only reveal applicant name on successful match
    nameEnglish:       result.match ? user.personalInfo.nameEnglish   : undefined,
    postApplied:       result.match ? user.applicationInfo.postApplied : undefined,
    appTrackingId:     user.appTrackingId,
    fingerprintId:     user.fingerprintId,
    reasoning:         result.reasoning,
    matching_features: result.matching_features,
    differing_features:result.differing_features,
    image_quality:     result.image_quality,
  });
}));

// ── LOOKUP (confirms applicant exists before fingerprint step) ─────────────
router.post('/lookup', wrap(async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'Query is required' });

  const user = await findApplicant(query.trim());
  if (!user) return res.status(404).json({ error: `No application found for "${query.trim()}"` });

  res.json({
    nameEnglish:   user.personalInfo.nameEnglish,
    postApplied:   user.applicationInfo.postApplied,
    ministry:      user.applicationInfo.ministry,
    appTrackingId: user.appTrackingId,
    fingerprintId: user.fingerprintId,
  });
}));

// Accepts: NID number | Application tracking ID | mobile number
function findApplicant(q) {
  return User.findOne({
    $or: [
      { 'personalInfo.nidNumber': q },
      { appTrackingId: q.toUpperCase() },
      { 'personalInfo.mobile': q },
    ],
  });
}

export default router;
