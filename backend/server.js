import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { markPaper } from './utils/gemini.js';
import { annotatePDF } from './utils/pdfAnnotator.js';

const app = express();
const PORT = 3001;

app.use(cors());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(Object.assign(new Error('Only PDF files are accepted'), { status: 400 }), false);
  },
});

app.post(
  '/api/mark',
  upload.fields([
    { name: 'questionPaper', maxCount: 1 },
    { name: 'answerScript', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const qpFile = req.files?.questionPaper?.[0];
      const asFile = req.files?.answerScript?.[0];

      if (!qpFile || !asFile) {
        return res.status(400).json({ error: 'Both question paper and answer script are required' });
      }

      // 1. Get marking report from Gemini
      const mode = ['easy', 'medium', 'hard'].includes(req.body?.mode)
        ? req.body.mode
        : 'medium';

      const report = await markPaper(
        qpFile.buffer.toString('base64'),
        asFile.buffer.toString('base64'),
        mode,
      );

      // 2. Annotate the answer script PDF with marks and append report card page
      const annotatedPdf = await annotatePDF(asFile.buffer, report);

      // 3. Return summary JSON + annotated PDF as base64
      res.json({
        report,
        mode,
        pdf: annotatedPdf.toString('base64'),
      });
    } catch (err) {
      next(err);
    }
  },
);

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Server running on :${PORT}`));
}

export default app;
