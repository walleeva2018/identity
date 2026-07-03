import mongoose from 'mongoose';

const verificationLogSchema = new mongoose.Schema(
  {
    fingerprintId: { type: String, required: true, index: true },
    userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    result: {
      match:             Boolean,
      confidence:        Number,
      reasoning:         String,
      matching_features: [String],
      differing_features:[String],
    },
    imageQuality: Number,
  },
  { timestamps: true }
);

export default mongoose.model('VerificationLog', verificationLogSchema);
