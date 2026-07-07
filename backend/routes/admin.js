import express from 'express';
import User from '../models/User.js';
import VerificationLog from '../models/VerificationLog.js';

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Admin Bearer-token auth
router.use((req, res, next) => {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return next();
  const auth = req.headers.authorization;
  if (!auth || auth !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

// ── STATS ─────────────────────────────────────────────────────────────────
router.get('/stats', wrap(async (req, res) => {
  const [totalApplicants, totalVerifications, matchedCount] = await Promise.all([
    User.countDocuments(),
    VerificationLog.countDocuments(),
    VerificationLog.countDocuments({ 'result.match': true }),
  ]);

  const [qualityAgg, patternAgg, postAgg, quotaAgg] = await Promise.all([
    User.aggregate([{ $group: { _id: null, avg: { $avg: '$fingerprintProfile.image_quality' } } }]),
    User.aggregate([{ $group: { _id: '$fingerprintProfile.pattern_type', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    User.aggregate([{ $group: { _id: '$applicationInfo.postApplied', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    User.aggregate([{ $group: { _id: '$applicationInfo.quota',       count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const verificationsToday = await VerificationLog.countDocuments({ createdAt: { $gte: todayStart } });

  res.json({
    totalApplicants,
    totalVerifications,
    matchedCount,
    successRate:         totalVerifications > 0 ? Math.round((matchedCount / totalVerifications) * 100) : 0,
    avgImageQuality:     qualityAgg[0]?.avg ? Math.round(qualityAgg[0].avg) : 0,
    patternDistribution: patternAgg,
    topPosts:            postAgg,
    quotaDistribution:   quotaAgg,
    verificationsToday,
  });
}));

// ── LIST APPLICANTS — personalInfo NEVER included ─────────────────────────
router.get('/fingerprints', wrap(async (req, res) => {
  const { page = 1, limit = 15, pattern, minQuality, post, ministry, quota } = req.query;

  const filter = {};
  if (pattern)    filter['fingerprintProfile.pattern_type']   = pattern;
  if (minQuality) filter['fingerprintProfile.image_quality']  = { $gte: Number(minQuality) };
  if (post)       filter['applicationInfo.postApplied']       = new RegExp(post, 'i');
  if (ministry)   filter['applicationInfo.ministry']          = new RegExp(ministry, 'i');
  if (quota)      filter['applicationInfo.quota']             = quota;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-personalInfo')        // strip ALL personal identity info
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit)),
    User.countDocuments(filter),
  ]);

  res.json({ data: users, total, page: Number(page), pages: Math.ceil(total / limit) });
}));

// ── SINGLE APPLICANT DETAIL — still no personalInfo ───────────────────────
router.get('/fingerprints/:fpId', wrap(async (req, res) => {
  const user = await User.findOne({ fingerprintId: req.params.fpId }).select('-personalInfo');
  if (!user) return res.status(404).json({ error: 'Fingerprint not found' });

  const logs = await VerificationLog.find({ fingerprintId: user.fingerprintId })
    .sort({ createdAt: -1 }).limit(50);

  res.json({ fingerprint: user, logs });
}));

// ── VERIFICATION LOG ──────────────────────────────────────────────────────
router.get('/verifications', wrap(async (req, res) => {
  const { fingerprintId, page = 1, limit = 30 } = req.query;
  const filter = fingerprintId ? { fingerprintId } : {};

  const [logs, total] = await Promise.all([
    VerificationLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(Number(limit)),
    VerificationLog.countDocuments(filter),
  ]);

  res.json({ data: logs, total, page: Number(page), pages: Math.ceil(total / limit) });
}));

// ── UNIQUE VALUES (for filter dropdowns) ──────────────────────────────────
router.get('/meta', wrap(async (req, res) => {
  const [posts, ministries] = await Promise.all([
    User.distinct('applicationInfo.postApplied'),
    User.distinct('applicationInfo.ministry'),
  ]);
  res.json({ posts, ministries });
}));

export default router;
