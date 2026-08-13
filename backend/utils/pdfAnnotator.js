import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

// ── Palette ──────────────────────────────────────────────────────────────────
const BD_GREEN  = rgb(0,    0.416, 0.306);   // #006A4E
const BD_LGREEN = rgb(0.88, 0.97,  0.92);
const WHITE     = rgb(1,    1,     1);
const DARK      = rgb(0.1,  0.18,  0.1);
const MUTED     = rgb(0.45, 0.55,  0.45);
const RED       = rgb(0.86, 0.15,  0.15);
const BLUE      = rgb(0.15, 0.39,  0.92);
const AMBER     = rgb(0.82, 0.47,  0.0);

const GRADE_COLOR = {
  'A+': BD_GREEN,
  'A':  rgb(0.086, 0.639, 0.290),
  'A-': rgb(0.051, 0.580, 0.533),
  'B':  BLUE,
  'C':  AMBER,
  'D':  rgb(0.918, 0.353, 0.027),
  'F':  RED,
};

// Strip characters outside WinAnsi range — standard PDF fonts only cover U+0020–U+00FF
function safe(text) {
  return String(text ?? '').replace(/[^ -ÿ]/g, '?');
}

function truncate(text, font, size, maxWidth) {
  let t = safe(text);
  if (font.widthOfTextAtSize(t, size) <= maxWidth) return t;
  while (t.length > 1 && font.widthOfTextAtSize(t + '...', size) > maxWidth) t = t.slice(0, -1);
  return t + '...';
}

function wrapText(text, font, size, maxWidth) {
  const words = safe(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else if (!line) {
      lines.push(truncate(word, font, size, maxWidth));
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function qColor(awarded, allocated) {
  if (awarded === 0)        return RED;
  if (awarded >= allocated) return BD_GREEN;
  return BLUE;
}

// ── Main export ───────────────────────────────────────────────────────────────
// Returns a PDF: LIPI report card page(s) first, then the original answer script.
export async function annotatePDF(answerScriptBuffer, report) {
  const outputDoc = await PDFDocument.create();
  const bold = await outputDoc.embedFont(StandardFonts.HelveticaBold);
  const reg  = await outputDoc.embedFont(StandardFonts.Helvetica);

  // 1. Report card page(s)
  appendReportPage(outputDoc, bold, reg, report);

  // 2. Append original answer script pages
  try {
    const srcDoc = await PDFDocument.load(answerScriptBuffer, { ignoreEncryption: true });
    const indices = Array.from({ length: srcDoc.getPageCount() }, (_, i) => i);
    const copied  = await outputDoc.copyPages(srcDoc, indices);
    for (const p of copied) outputDoc.addPage(p);
  } catch {
    // Unreadable answer script — PDF contains report card only
  }

  return Buffer.from(await outputDoc.save());
}

// ── Report card page builder ──────────────────────────────────────────────────
function appendReportPage(pdfDoc, bold, reg, report) {
  const PW = 595.28, PH = 841.89;
  const LM = 40, RM = 40;
  const CW = PW - LM - RM;   // 515.28 pt

  let page, y;

  function newPage() {
    page = pdfDoc.addPage([PW, PH]);
    y = PH - 40;
  }

  function gap(n = 8) { y -= n; }

  function hline(color = rgb(0.8, 0.9, 0.82)) {
    page.drawLine({ start: { x: LM, y }, end: { x: PW - RM, y }, thickness: 0.5, color });
  }

  function ensureSpace(needed) {
    if (y - needed < 45) newPage();
  }

  newPage();

  const grade      = String(report.marking_summary?.grade ?? 'F');
  const gpa        = Number(report.marking_summary?.gpa ?? 0).toFixed(2);
  const ob         = report.marking_summary?.marks_obtained ?? 0;
  const tot        = report.marking_summary?.total_marks ?? 0;
  const pct        = report.marking_summary?.percentage ?? 0;
  const pf         = report.marking_summary?.pass_fail ?? 'FAIL';
  const gradeColor = GRADE_COLOR[grade] ?? RED;

  // ── Header bar ─────────────────────────────────────────────────────────────
  page.drawRectangle({ x: 0, y: PH - 36, width: PW, height: 36, color: BD_GREEN });
  page.drawText('LIPI', { x: LM, y: PH - 24, font: bold, size: 17, color: WHITE });
  page.drawText('Examination Report Card', {
    x: LM + 52, y: PH - 22, font: reg, size: 10.5, color: rgb(0.8, 0.97, 0.88),
  });

  // Grade pill (top-right of header)
  const gpW = 70, gpH = 32, gpX = PW - RM - gpW;
  page.drawRectangle({ x: gpX, y: PH - gpH - 2, width: gpW, height: gpH, color: rgb(0, 0.28, 0.2) });
  page.drawText(grade, { x: gpX + 8, y: PH - 20, font: bold, size: 15, color: WHITE });
  page.drawText(`GPA ${gpa}`, { x: gpX + 8, y: PH - 32, font: reg, size: 7.5, color: rgb(0.7, 0.95, 0.83) });

  y = PH - 46;

  // ── Exam title + subject ───────────────────────────────────────────────────
  const examTitle = safe(report.student_info?.exam_title ?? 'Examination');
  const subject   = safe(report.student_info?.subject ?? '');

  page.drawText(examTitle, { x: LM, y, font: bold, size: 12.5, color: DARK });
  y -= 15;
  if (subject) {
    page.drawText(subject, { x: LM, y, font: reg, size: 9.5, color: MUTED });
    y -= 11;
  }

  gap(5); hline(); gap(10);

  // ── Student meta (two columns) ─────────────────────────────────────────────
  const si = report.student_info ?? {};
  const metaItems = [
    ['Student',     si.name],
    ['Roll / ID',   si.student_id],
    ['Level',       si.class_level],
    ['Institution', si.institution],
    ['Board',       si.board],
    ['Date',        si.date],
  ].filter(([, v]) => v && v !== 'Not Specified');

  if (metaItems.length > 0) {
    const half      = Math.ceil(metaItems.length / 2);
    const col2X     = LM + CW / 2;
    const metaStartY = y;

    for (let i = 0; i < metaItems.length; i++) {
      const [k, v] = metaItems[i];
      const isRight = i >= half;
      const xi = isRight ? col2X : LM;
      const yi = metaStartY - (isRight ? i - half : i) * 14;
      const kw = bold.widthOfTextAtSize(`${k}: `, 8.5);
      page.drawText(`${k}: `, { x: xi, y: yi, font: bold, size: 8.5, color: MUTED });
      page.drawText(truncate(safe(v), reg, 8.5, CW / 2 - kw - 10), { x: xi + kw, y: yi, font: reg, size: 8.5, color: DARK });
    }

    y = metaStartY - Math.ceil(metaItems.length / 2) * 14 - 4;
  }

  gap(8); hline(); gap(12);

  // ── Score banner ───────────────────────────────────────────────────────────
  const BH = 54;
  page.drawRectangle({ x: LM, y: y - BH, width: CW, height: BH, color: gradeColor });

  const sw = CW / 3;
  function scoreSection(label, value, xOff) {
    const x = LM + xOff;
    page.drawText(String(value), { x: x + 10, y: y - 23, font: bold, size: 18, color: WHITE });
    page.drawText(label, { x: x + 10, y: y - 38, font: reg, size: 7.5, color: rgb(0.78, 0.97, 0.87) });
  }

  scoreSection('Marks', `${ob} / ${tot}`, 0);
  page.drawLine({ start: { x: LM + sw, y: y - 8 }, end: { x: LM + sw, y: y - BH + 8 }, thickness: 0.5, color: WHITE });
  scoreSection('Percentage', `${pct}%`, sw);
  page.drawLine({ start: { x: LM + sw * 2, y: y - 8 }, end: { x: LM + sw * 2, y: y - BH + 8 }, thickness: 0.5, color: WHITE });
  page.drawText(`GPA ${gpa}`, { x: LM + sw * 2 + 10, y: y - 23, font: bold, size: 16, color: WHITE });
  const pfCol = pf === 'PASS' ? rgb(0.55, 1, 0.78) : rgb(1, 0.5, 0.5);
  page.drawText(pf, { x: LM + sw * 2 + 10, y: y - 38, font: bold, size: 9, color: pfCol });

  y -= BH + 16;

  // ── Questions table ─────────────────────────────────────────────────────────
  ensureSpace(60);
  page.drawText('QUESTION BREAKDOWN', { x: LM, y, font: bold, size: 7.5, color: MUTED });
  y -= 13;

  const C = { num: 26, quest: 130, ans: 120, alloc: 36, award: 40, feed: CW - 26 - 130 - 120 - 36 - 40 };

  function drawTableHeader() {
    page.drawRectangle({ x: LM, y: y - 18, width: CW, height: 18, color: BD_LGREEN });
    let cx = LM;
    for (const [label, w] of [
      ['Q#', C.num], ['Question', C.quest], ['Student Answer', C.ans],
      ['Alloc.', C.alloc], ['Awarded', C.award], ['Feedback', C.feed],
    ]) {
      page.drawText(label, { x: cx + 2, y: y - 12, font: bold, size: 7.5, color: MUTED });
      cx += w;
    }
    y -= 20;
  }

  drawTableHeader();

  const qs = report.questions ?? [];
  for (let qi = 0; qi < qs.length; qi++) {
    const q = qs[qi];
    const feedLines = wrapText(String(q.feedback ?? ''), reg, 7.5, C.feed - 4).slice(0, 3);
    const rowH = Math.max(18, feedLines.length * 10 + 6);

    if (y - rowH < 55) {
      newPage();
      page.drawText('QUESTION BREAKDOWN (continued)', { x: LM, y, font: bold, size: 7.5, color: MUTED });
      y -= 13;
      drawTableHeader();
    }

    const rowBg = qi % 2 === 0 ? rgb(0.97, 0.99, 0.97) : WHITE;
    page.drawRectangle({ x: LM, y: y - rowH, width: CW, height: rowH, color: rowBg });

    const midY = y - rowH / 2 - 4;
    let cx = LM;

    page.drawText(safe(q.number ?? ''), { x: cx + 2, y: midY, font: bold, size: 8, color: DARK }); cx += C.num;
    page.drawText(truncate(safe(q.question_text ?? ''), reg, 7.5, C.quest - 4), { x: cx + 2, y: midY, font: reg, size: 7.5, color: DARK }); cx += C.quest;
    page.drawText(truncate(safe(q.student_answer_summary ?? ''), reg, 7.5, C.ans - 4), { x: cx + 2, y: midY, font: reg, size: 7.5, color: MUTED }); cx += C.ans;
    page.drawText(String(q.marks_allocated ?? 0), { x: cx + 2, y: midY, font: reg, size: 8, color: MUTED }); cx += C.alloc;
    const mc = qColor(q.marks_awarded, q.marks_allocated);
    page.drawText(String(q.marks_awarded ?? 0), { x: cx + 2, y: midY, font: bold, size: 8.5, color: mc }); cx += C.award;
    feedLines.forEach((fl, li) => {
      page.drawText(fl, { x: cx + 2, y: y - 8 - li * 10, font: reg, size: 7.5, color: DARK });
    });

    page.drawLine({ start: { x: LM, y: y - rowH }, end: { x: PW - RM, y: y - rowH }, thickness: 0.3, color: rgb(0.85, 0.93, 0.86) });
    y -= rowH;
  }

  // Totals row
  ensureSpace(20);
  page.drawRectangle({ x: LM, y: y - 19, width: CW, height: 19, color: BD_LGREEN });
  let cx = LM;
  page.drawText('Total', { x: cx + 2, y: y - 13, font: bold, size: 8, color: DARK }); cx += C.num + C.quest + C.ans;
  page.drawText(String(tot), { x: cx + 2, y: y - 13, font: bold, size: 8, color: DARK }); cx += C.alloc;
  page.drawText(String(ob), { x: cx + 2, y: y - 13, font: bold, size: 9, color: BD_GREEN });
  y -= 19 + 16;

  // ── Overall assessment ─────────────────────────────────────────────────────
  ensureSpace(55);
  page.drawText('OVERALL ASSESSMENT', { x: LM, y, font: bold, size: 7.5, color: MUTED });
  y -= 12;
  for (const line of wrapText(String(report.overall_feedback ?? ''), reg, 9, CW)) {
    ensureSpace(13);
    page.drawText(line, { x: LM, y, font: reg, size: 9, color: DARK });
    y -= 13;
  }
  gap(10);

  // ── Strengths + Improvements ───────────────────────────────────────────────
  ensureSpace(100);
  const halfW    = CW / 2 - 10;
  const twoColY  = y;

  page.drawText('STRENGTHS', { x: LM, y: twoColY, font: bold, size: 7.5, color: BD_GREEN });
  let sy = twoColY - 13;
  for (const s of (report.strengths ?? [])) {
    for (const line of wrapText(`• ${s}`, reg, 8.5, halfW)) {
      if (sy < 55) break;
      page.drawText(line, { x: LM, y: sy, font: reg, size: 8.5, color: DARK });
      sy -= 13;
    }
  }

  page.drawText('AREAS FOR IMPROVEMENT', { x: LM + CW / 2, y: twoColY, font: bold, size: 7.5, color: AMBER });
  let ay = twoColY - 13;
  for (const a of (report.areas_for_improvement ?? [])) {
    for (const line of wrapText(`• ${a}`, reg, 8.5, halfW)) {
      if (ay < 55) break;
      page.drawText(line, { x: LM + CW / 2, y: ay, font: reg, size: 8.5, color: DARK });
      ay -= 13;
    }
  }

  y = Math.min(sy, ay) - 12;

  // ── NCTB scale ─────────────────────────────────────────────────────────────
  ensureSpace(40);
  hline(); gap(9);
  page.drawText(
    'NCTB Scale: A+(>=80%, GPA 5.00)  A(70-79%, 4.00)  A-(60-69%, 3.50)  B(50-59%, 3.00)  C(40-49%, 2.00)  D(33-39%, 1.00)  F(<33%, 0.00)  |  Pass: >=33%',
    { x: LM, y, font: reg, size: 6.5, color: MUTED },
  );

  // ── Footer ─────────────────────────────────────────────────────────────────
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  page.drawText(`Marked by LIPI  |  Bangladesh National Curriculum Standard  |  ${today}`, {
    x: LM, y: 22, font: reg, size: 7, color: MUTED,
  });
}
