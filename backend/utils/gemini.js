// gemini-2.5-flash supports native PDF understanding and is a thinking model.
// Thinking parts have {thought:true} — we filter them and take only the real answer.
const MODEL = 'gemini-2.5-flash';
const BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

async function callGemini(parts) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw Object.assign(new Error('GEMINI_API_KEY not configured'), { status: 503 });

  const res = await fetch(`${BASE_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.1 },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Object.assign(
      new Error(err?.error?.message || `Gemini HTTP ${res.status}`),
      { status: 502 },
    );
  }

  const data = await res.json();
  const responseParts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = responseParts.filter(p => !p.thought).map(p => p.text).join('').trim();

  if (!text) {
    const finishReason = data?.candidates?.[0]?.finishReason;
    const blocked = data?.promptFeedback?.blockReason;
    throw new Error(
      blocked      ? `Gemini blocked: ${blocked}` :
      finishReason ? `Gemini stopped: ${finishReason}` :
                     'Empty response from Gemini',
    );
  }

  const clean = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(clean);
}

const MODE_INSTRUCTIONS = {
  easy: `MARKING MODE: EASY (Lenient)
- Be generous. Award marks whenever the student demonstrates any relevant understanding, even if the answer is imperfectly worded or incomplete.
- Give benefit of the doubt on all ambiguous answers — interpret them in the student's favour.
- Award partial credit liberally. If the student shows any correct knowledge or method, reward it.
- Minor spelling mistakes, grammatical errors, or imprecise terminology should NOT cost marks.
- Round borderline scores UP.
- If a step is correct but the final answer is wrong due to an earlier arithmetic slip, still award method marks generously.`,

  medium: `MARKING MODE: MEDIUM (Standard)
- Apply balanced, fair marking in line with the marking scheme.
- Award partial credit where the student shows correct understanding of part of the question.
- Minor spelling or grammar errors do not cost marks, but factual errors do.
- Round borderline scores to the nearest whole number fairly.`,

  hard: `MARKING MODE: HARD (Strict)
- Be strict. Award full marks ONLY for complete, precise, and fully correct answers.
- Give minimal partial credit — only for clearly correct and distinct sub-components.
- Vague, incomplete, or imprecisely worded answers should receive reduced or no credit.
- Factual errors, missing key terms, and flawed reasoning cost marks.
- Do not give benefit of the doubt — if an answer is ambiguous, award fewer marks.
- Round borderline scores DOWN.`,
};

export async function markPaper(questionPaperB64, answerScriptB64, mode = 'medium') {
  const modeInstruction = MODE_INSTRUCTIONS[mode] ?? MODE_INSTRUCTIONS.medium;

  return callGemini([
    { text: 'DOCUMENT 1 — QUESTION PAPER:' },
    { inlineData: { mimeType: 'application/pdf', data: questionPaperB64 } },
    { text: 'DOCUMENT 2 — STUDENT ANSWER SCRIPT:' },
    { inlineData: { mimeType: 'application/pdf', data: answerScriptB64 } },
    {
      text: `You are an experienced teacher and examiner marking papers for Bangladeshi students.
This system follows the Bangladesh National Curriculum and Textbook Board (NCTB) grading standard.

BANGLADESH GRADING SCALE (NCTB):
  A+ = 80-100%  -> GPA 5.00  (Excellent)
  A  = 70-79%   -> GPA 4.00  (Very Good)
  A- = 60-69%   -> GPA 3.50  (Good)
  B  = 50-59%   -> GPA 3.00  (Satisfactory)
  C  = 40-49%   -> GPA 2.00  (Average)
  D  = 33-39%   -> GPA 1.00  (Below Average)
  F  = below 33% -> GPA 0.00 (Fail)
Pass mark: 33% of total marks.

${modeInstruction}

MARKING INSTRUCTIONS:
1. Read the question paper to identify every question, marks allocation, and expected answers or marking scheme (if provided).
2. Read the answer script to extract the student response to each question.
3. Award marks fairly — give partial credit where appropriate.
4. If a question was not attempted, award 0 marks and note it in the feedback.
5. If a marking scheme is present in the question paper, follow it strictly.
6. For each question, identify which PAGE NUMBER in the answer script the student wrote their answer on (1-indexed). This is critical — it will be used to annotate the PDF.
7. Calculate percentage as (marks_obtained / total_marks) x 100, rounded to 1 decimal place.
8. Assign grade and GPA strictly from the NCTB scale above.

Return ONLY valid JSON — no markdown, no explanation, no extra text:
{
  "student_info": {
    "name": "<student name from answer script, or 'Not Specified'>",
    "student_id": "<roll/registration number if found, else null>",
    "subject": "<subject name extracted from the papers>",
    "exam_title": "<exam or paper title if found, else 'Examination'>",
    "institution": "<school or college name if found, else null>",
    "board": "<education board if found (e.g. Dhaka Board, Chittagong Board), else null>",
    "class_level": "<class or exam level if found (e.g. SSC, HSC, Class 8, JSC), else null>",
    "date": "<exam date if found, else null>"
  },
  "marking_summary": {
    "total_marks": <integer — total marks available>,
    "marks_obtained": <number — total marks awarded, may be decimal>,
    "percentage": <number — percentage rounded to 1 decimal>,
    "grade": "<grade letter: A+, A, A-, B, C, D, or F — strictly from NCTB scale>",
    "gpa": <number — GPA from NCTB scale: 5.00, 4.00, 3.50, 3.00, 2.00, 1.00, or 0.00>,
    "pass_fail": "<PASS if percentage >= 33, else FAIL>"
  },
  "questions": [
    {
      "number": "<question number, e.g. '1', '2a', '3(ii)'>",
      "page_number": <integer — page in the answer script where this answer is written, 1-indexed>,
      "question_text": "<concise description of what was asked, max 120 characters>",
      "marks_allocated": <number>,
      "marks_awarded": <number>,
      "student_answer_summary": "<brief summary of student's answer, max 150 characters>",
      "feedback": "<specific, constructive feedback for this question, max 200 characters>"
    }
  ],
  "overall_feedback": "<2-3 sentence holistic assessment of the student's performance>",
  "strengths": ["<up to 4 specific strengths observed>"],
  "areas_for_improvement": ["<up to 4 actionable improvement points>"]
}`,
    },
  ]);
}
