// gemini-2.5-flash is a thinking model: it streams internal reasoning as
// parts with {thought:true} before the real answer. We filter those out
// and join only the non-thought parts to get the actual JSON response.
const MODEL = 'gemini-3.5-flash';
const BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

async function callGemini(parts) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw Object.assign(new Error('GEMINI_API_KEY not configured on server'), { status: 503 });

  const res = await fetch(`${BASE_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      // Do NOT set responseMimeType — thinking models ignore it and return empty
      generationConfig: { temperature: 0.1 },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Object.assign(
      new Error(err?.error?.message || `Gemini HTTP ${res.status}`),
      { status: 502 }
    );
  }

  const data = await res.json();

  // For thinking models: parts = [{thought:true, text:"..."}, {text:"<actual response>"}]
  // For non-thinking models: parts = [{text:"<response>"}]
  // In both cases, the real answer is the last part that is NOT a thought.
  const responseParts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = responseParts.filter(p => !p.thought).map(p => p.text).join('').trim();

  if (!text) {
    const finishReason = data?.candidates?.[0]?.finishReason;
    const blocked      = data?.promptFeedback?.blockReason;
    throw new Error(
      blocked         ? `Gemini blocked the request: ${blocked}` :
      finishReason    ? `Gemini finished with reason: ${finishReason}` :
                        'Empty response from Gemini'
    );
  }

  const clean = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(clean);
}

export async function extractFingerprintProfile(imageB64, imageMime) {
  return callGemini([
    { inlineData: { mimeType: imageMime, data: imageB64 } },
    {
      text: `You are a forensic fingerprint analysis AI. Analyze this fingerprint image and extract biometric features.

Return ONLY a valid JSON object with this exact structure:
{
  "image_quality": <integer 0-100, clarity of the fingerprint image>,
  "pattern_type": "<whorl|loop_left|loop_right|arch|tented_arch|unknown>",
  "ridge_density": "<low|medium|high>",
  "core_position": "<center|upper_left|upper_right|lower_left|lower_right|none>",
  "delta_count": <integer 0-3>,
  "estimated_ridge_count": <integer>,
  "minutiae_features": [<up to 10 descriptive strings about bifurcations, ridge endings, dots>],
  "ridge_flow": "<brief description of ridge direction and curvature>",
  "unique_markers": [<up to 8 highly distinctive characteristics as strings>],
  "summary": "<2-3 sentence overall description of this fingerprint's most identifying traits>"
}

If the image does not contain a readable fingerprint, set image_quality to 0 and pattern_type to "unknown".`,
    },
  ]);
}

export async function compareFingerprints(newImageB64, newImageMime, storedProfile) {
  return callGemini([
    { inlineData: { mimeType: newImageMime, data: newImageB64 } },
    {
      text: `You are a forensic fingerprint analysis AI performing identity verification.

Analyze the fingerprint in this image and compare it against the stored biometric profile below.

STORED PROFILE:
${JSON.stringify(storedProfile, null, 2)}

Return ONLY a valid JSON object:
{
  "match": <true|false>,
  "confidence": <integer 0-100>,
  "new_pattern_type": "<pattern type detected in new image>",
  "pattern_match": <true|false, whether pattern types are consistent>,
  "matching_features": [<specific features that match>],
  "differing_features": [<notable differences>],
  "reasoning": "<2-3 sentences explaining the match or no-match decision>",
  "image_quality": <integer 0-100, quality of the new image>
}

Decision threshold:
- confidence >= 70 AND pattern_match = true → set match = true
- confidence < 50 OR pattern_match = false → set match = false
- 50-69: use best judgment based on matching_features count
If the image is not a fingerprint, set confidence to 0 and match to false.`,
    },
  ]);
}
