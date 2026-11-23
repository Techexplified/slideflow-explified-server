/**
 * Vision-Language Model (VLM) Service
 * Analyzes Figma frame images and UI mockups to extract semantic design context,
 * headlines, brand names, CTAs, and layout structure.
 *
 * Multi-Tier VLM Cascade:
 * - Tier 1: NVIDIA NIM (nvidia/nemotron-3.5-super-vl-120b-a12b, nvidia/nemotron-3-nano-omni-30b-a3b-reasoning)
 * - Tier 2: OpenRouter Vision (nvidia/nemotron-3.5-super-vl:free, google/gemma-4-26b-a4b-it:free)
 * - Tier 3: Google Gemini Vision (gemini-3.8-flash)
 */

const VLM_PROMPT = `Analyze this UI screen / design mockup image.
Extract the following in concise, structured bullet points:
1. Brand or Product Name & Category
2. Primary Headline & Core Value Proposition
3. Key Actions, Features & Main Call-to-Action (CTA)
4. Visual Design Elements (Hero images, typography, color palette)`;

/**
 * Analyzes a frame image (base64 data URI or URL) and returns structured semantic context.
 * @param {string} imageInput - Base64 data URI (e.g. "data:image/png;base64,...") or public URL
 * @param {object} options
 * @returns {Promise<{ success: boolean, summary: string, headline?: string, brand?: string, cta?: string, modelUsed?: string }>}
 */
export async function analyzeFrameImage(imageInput, { timeoutMs = 25000 } = {}) {
  if (!imageInput || typeof imageInput !== 'string') {
    return { success: false, summary: '' };
  }

  // Ensure data URI format
  let formattedUrl = imageInput;
  if (!imageInput.startsWith('data:') && !imageInput.startsWith('http')) {
    formattedUrl = `data:image/png;base64,${imageInput}`;
  }

  const errors = [];

  // ─── TIER 1: NVIDIA NIM (Proven ultra-high accuracy for UI screens) ───
  const nvidiaKey = process.env.NVIDIA_API_KEY?.trim();
  if (nvidiaKey) {
    const nvidiaModels = [
      'nvidia/nemotron-3.5-super-vl-120b-a12b',
      'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
    ];

    for (const model of nvidiaModels) {
      try {
        console.log(`[VLM] [Tier 1: NVIDIA] Querying model: ${model}...`);
        const controller = new globalThis.AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${nvidiaKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: VLM_PROMPT },
                  { type: 'image_url', image_url: { url: formattedUrl } },
                ],
              },
            ],
            max_tokens: 450,
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (res.ok) {
          const data = await res.json();
          const choice = data?.choices?.[0];
          const rawContent = choice?.message?.content || choice?.message?.reasoning_content || '';

          if (rawContent && rawContent.length > 10) {
            console.log(`[VLM] [Tier 1: NVIDIA] ✅ Succeeded with ${model}`);
            return parseVlmOutput(rawContent, model);
          }
        } else {
          const errText = await res.text();
          errors.push(`NVIDIA (${model}): HTTP ${res.status} ${errText.slice(0, 100)}`);
        }
      } catch (err) {
        errors.push(`NVIDIA (${model}): ${err.message}`);
      }
    }
  }

  // ─── TIER 2: OpenRouter Vision ───
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const openRouterModels = [
      'nvidia/nemotron-3.5-super-vl:free',
      'google/gemma-4-26b-a4b-it:free',
    ];

    for (const model of openRouterModels) {
      try {
        console.log(`[VLM] [Tier 2: OpenRouter] Querying model: ${model}...`);
        const controller = new globalThis.AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: VLM_PROMPT },
                  { type: 'image_url', image_url: { url: formattedUrl } },
                ],
              },
            ],
            max_tokens: 350,
          }),
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (res.ok) {
          const data = await res.json();
          const rawContent = data?.choices?.[0]?.message?.content || '';
          if (rawContent && rawContent.length > 10) {
            console.log(`[VLM] [Tier 2: OpenRouter] ✅ Succeeded with ${model}`);
            return parseVlmOutput(rawContent, model);
          }
        }
      } catch (err) {
        errors.push(`OpenRouter (${model}): ${err.message}`);
      }
    }
  }

  // ─── TIER 3: Google Gemini Vision ───
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)?.trim();
  if (geminiKey) {
    try {
      console.log(`[VLM] [Tier 3: Gemini] Querying model: gemini-3.8-flash...`);
      const commaIdx = formattedUrl.indexOf(',');
      const base64Data = commaIdx !== -1 ? formattedUrl.slice(commaIdx + 1) : formattedUrl;
      const mimeMatch = formattedUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';

      const controller = new globalThis.AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: VLM_PROMPT },
                  { inlineData: { mimeType, data: base64Data } },
                ],
              },
            ],
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);

      if (res.ok) {
        const data = await res.json();
        const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (rawContent && rawContent.length > 10) {
          console.log(`[VLM] [Tier 3: Gemini] ✅ Succeeded with gemini-3.8-flash`);
          return parseVlmOutput(rawContent, 'gemini-3.8-flash');
        }
      }
    } catch (err) {
      errors.push(`Gemini: ${err.message}`);
    }
  }

  console.warn('[VLM] All VLM tiers exhausted. Errors:', errors.join(' | '));
  return { success: false, summary: '' };
}

/**
 * Parses raw VLM output into a clean, concise semantic summary.
 */
function parseVlmOutput(rawText, modelUsed) {
  const clean = rawText
    .replace(/^(?:Based on the visual content|The user wants me to[^\n]*|Here is the analysis|Looking at the screenshot)[^\n]*:?/is, '')
    .trim();

  // Extract quick brand/headline/CTA if formatted with labels
  let brand = '';
  let headline = '';
  let cta = '';

  const brandMatch = clean.match(/(?:brand|product)\s*(?:name)?\s*[:\-]\s*([^\n\r]+)/i);
  if (brandMatch) {
    const rawBrand = brandMatch[1].replace(/[*_#]/g, '').trim();
    if (rawBrand.length > 2 && !/category|unknown|n\/a/i.test(rawBrand)) {
      brand = rawBrand;
    }
  }

  const headlineMatch = clean.match(/(?:headline|title|value proposition)\s*[:\-]\s*([^\n\r]+)/i);
  if (headlineMatch) {
    const rawHeadline = headlineMatch[1].replace(/[*_#]/g, '').trim();
    if (rawHeadline.length > 3 && !/headline|unknown|n\/a|none visible|no textual|not visible/i.test(rawHeadline)) {
      headline = rawHeadline;
    }
  }

  const ctaMatch = clean.match(/(?:call to action|cta)\s*[:\-]\s*([^\n\r]+)/i);
  if (ctaMatch) {
    const rawCta = ctaMatch[1].replace(/[*_#]/g, '').trim();
    if (rawCta.length > 2) {
      cta = rawCta;
    }
  }

  // Create single-line condensed summary for prompt injection
  const condensedSummary = clean
    .split('\n')
    .map(line => line.replace(/^[-*•\d.]+\s*/, '').trim())
    .filter(line => line.length > 0 && !line.startsWith('**') && !line.startsWith('#'))
    .join(' • ')
    .slice(0, 350);

  return {
    success: true,
    summary: condensedSummary || clean.slice(0, 350),
    brand,
    headline,
    cta,
    modelUsed,
  };
}
