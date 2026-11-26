/**
 * slideContentGenerator.js
 *
 * Steps 3 & 4: Template-Aware Layout Selection & Structured Slide Content Generation.
 * Fills out each slide planned by presentationPlanner.js with rich, non-repetitive,
 * factually accurate content strictly adhering to ppt.json constraints.
 */

import { z } from 'zod';
import { invokeMultiProviderAi } from '../services/llm.js';
import { getLayout } from './templateResolver.js';
import { processVisualDecision } from './visualDecisionEngine.js';

export const SlideContentObjectSchema = z.object({
  slideIndex: z.union([z.number(), z.string()]).transform(v => typeof v === 'number' ? v : parseInt(v, 10) || 1).optional().default(1),
  layoutId: z.string().optional().default('cover-title'),
  tag: z.string().optional().default(''),
  title: z.string().optional().default('Overview'),
  subtitle: z.string().optional().default(''),
  description: z.string().optional().default(''),
  body: z.string().optional().default(''),
  points: z.array(z.string()).optional().default([]),
  visualType: z.enum(['none', 'image', 'chart', 'diagram']).optional().default('none'),
  imagePrompt: z.string().optional().default(''),

  // Specialized Layout Payloads (Flexible schemas to prevent LLM rejection)
  quadrants: z
    .array(
      z.object({
        letter: z.string().optional().default(''),
        label: z.string().optional().default(''),
        description: z.string().optional().default(''),
      })
    )
    .optional(),

  slices: z
    .array(
      z.object({
        label: z.string().optional().default(''),
        percentage: z.union([z.number(), z.string()]).transform(v => typeof v === 'number' ? v : parseFloat(v) || 0).optional().default(0),
        amount: z.string().optional().default(''),
      })
    )
    .optional(),

  chart: z
    .object({
      chartType: z.string().optional().default('vertical-bar'),
      unit: z.string().optional().default('$M ARR'),
      bars: z.array(
        z.object({
          period: z.string().optional().default(''),
          value: z.union([z.number(), z.string()]).transform(v => typeof v === 'number' ? v : parseFloat(v) || 0).optional().default(0),
        })
      ).optional().default([]),
    })
    .optional(),

  kpis: z
    .array(
      z.object({
        label: z.string().optional().default(''),
        value: z.string().optional().default(''),
      })
    )
    .optional(),

  metrics: z
    .array(
      z.object({
        primaryStat: z.string().optional().default(''),
        value: z.string().optional(),
        stat: z.string().optional(),
        secondaryPercentage: z.string().optional().default(''),
        label: z.string().optional().default(''),
        description: z.string().optional().default(''),
      })
    )
    .optional(),

  milestones: z
    .array(
      z.object({
        stepNumber: z.union([z.number(), z.string()]).transform(v => String(v)).optional().default('1'),
        timeframe: z.string().optional().default(''),
        title: z.string().optional().default(''),
        description: z.string().optional().default(''),
      })
    )
    .optional(),

  plans: z
    .array(
      z.object({
        tierName: z.string().optional().default(''),
        price: z.string().optional().default(''),
        billingCycle: z.string().optional().default('/mo'),
        features: z.array(z.string()).optional().default([]),
      })
    )
    .optional(),

  components: z
    .array(
      z.object({
        title: z.string().optional().default(''),
        description: z.string().optional().default(''),
      })
    )
    .optional(),

  pillars: z
    .array(
      z.object({
        label: z.string().optional().default(''),
        description: z.string().optional().default(''),
      })
    )
    .optional(),

  quote: z.string().optional(),
  author: z.string().optional(),
  authorRole: z.string().optional(),
  number: z.union([z.number(), z.string()]).transform(v => String(v)).optional(),
  percentage: z.union([z.number(), z.string()]).transform(v => String(v)).optional(),
  sectionNumber: z.union([z.number(), z.string()]).transform(v => String(v)).optional(),
  caption: z.string().optional(),
  label: z.string().optional(),
  questionPrompt: z.string().optional(),
  startLabel: z.string().optional(),
  outcomes: z
    .array(
      z.object({
        index: z.union([z.number(), z.string()]).optional(),
        outcomeTitle: z.string().optional().default(''),
        recommendations: z.array(z.string()).optional().default([]),
      })
    )
    .optional(),
  subsections: z
    .array(
      z.object({
        subheading: z.string().optional().default(''),
        bullets: z.array(z.string()).optional().default([]),
      })
    )
    .optional(),
  columnHeaders: z.array(z.string()).optional(),
  rows: z
    .array(
      z.object({
        rowLabel: z.string().optional().default(''),
        cells: z.array(z.string()).optional().default([]),
      })
    )
    .optional(),
});

export const GeneratedDeckSchema = z.object({
  slides: z.array(SlideContentObjectSchema),
});

const META_PURPOSE_REGEX =
  /^(?:this slide\s+(?:outlines|covers|presents|highlights|focuses|examines|explores|showcases|introduces|discusses)|(?:outlines|showcases|highlights|demonstrates|introduces|presents|explores)\s+(?:how|the|what|why)\b)/i;

function isMetaCopy(text = '') {
  return META_PURPOSE_REGEX.test(String(text || '').trim());
}

function normalizeCompare(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Resolves distinct, non-repetitive `subtitle`, `description`, and `body` strings.
 * Prefers substantive narrative body copy over planner meta-summaries and ensures
 * `subtitle` never duplicates `description` verbatim.
 */
export function resolveSubtitleAndDescription({
  subtitle = '',
  description = '',
  body = '',
  purpose = '',
  isCover = false,
} = {}) {
  const rawSub = String(subtitle || '').trim();
  const rawDesc = String(description || '').trim();
  const rawBody = String(body || '').trim();
  const rawPurpose = String(purpose || '').trim();

  // Pick richer, non-meta narrative between description & body
  let finalDesc = '';
  if (rawDesc && !isMetaCopy(rawDesc) && rawBody && !isMetaCopy(rawBody)) {
    finalDesc = rawBody.length > rawDesc.length + 12 ? rawBody : rawDesc;
  } else if (rawBody && !isMetaCopy(rawBody)) {
    finalDesc = rawBody;
  } else if (rawDesc && !isMetaCopy(rawDesc)) {
    finalDesc = rawDesc;
  } else {
    finalDesc = rawDesc || rawBody || (isCover ? '' : rawPurpose);
  }

  let finalSub = isMetaCopy(rawSub) ? '' : rawSub;

  // Prevent subtitle and description from being identical
  if (finalDesc && (!finalSub || normalizeCompare(finalSub) === normalizeCompare(finalDesc))) {
    const sentences = finalDesc
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length >= 2 && sentences[0].length <= 145) {
      const remaining = sentences.slice(1).join(' ').trim();
      if (remaining.length >= 30) {
        finalSub = sentences[0];
        finalDesc = remaining;
      } else if (normalizeCompare(finalSub) === normalizeCompare(finalDesc)) {
        finalSub = '';
      }
    } else if (normalizeCompare(finalSub) === normalizeCompare(finalDesc)) {
      finalSub = '';
    }
  }

  return {
    subtitle: finalSub,
    description: finalDesc,
    body: finalDesc,
  };
}

/**
 * Derives a clean, professional category badge from layoutId and slide purpose.
 * Avoids redundant/generic placeholders like "SLIDE" or "PAGE".
 */
export function deriveSlideTag(layoutId = '', title = '', isFirst = false, isLast = false) {
  if (isFirst || layoutId === 'cover-title') return '';
  if (isLast || layoutId === 'closing-thanks') return 'THANK YOU';

  const normLayout = (layoutId || '').toLowerCase();
  if (normLayout.includes('swot')) return 'SWOT ANALYSIS';
  if (normLayout.includes('growth') || normLayout.includes('bar-chart')) return 'GROWTH';
  if (normLayout.includes('traction') || normLayout.includes('metric') || normLayout.includes('kpi')) return 'TRACTION';
  if (normLayout.includes('investment') || normLayout.includes('pie')) return 'FINANCIALS';
  if (normLayout.includes('timing') || normLayout.includes('roadmap') || normLayout.includes('timeline')) return 'ROADMAP';
  if (normLayout.includes('problem')) return 'PROBLEM';
  if (normLayout.includes('solution')) return 'SOLUTION';
  if (normLayout.includes('product')) return 'PRODUCT';
  if (normLayout.includes('pricing') || normLayout.includes('plan')) return 'PRICING';
  if (normLayout.includes('team')) return 'OUR TEAM';
  if (normLayout.includes('agenda')) return 'AGENDA';
  if (normLayout.includes('two-column') || normLayout.includes('comparison')) return 'ANALYSIS';
  if (normLayout.includes('three-column') || normLayout.includes('three-ideas')) return 'CORE PILLARS';
  if (normLayout.includes('process')) return 'PROCESS';
  if (normLayout.includes('list')) return 'KEY TAKEAWAYS';
  if (normLayout.includes('quote')) return 'TESTIMONIAL';
  if (normLayout.includes('case-presentation') || normLayout.includes('case-study')) return 'CASE STUDY';
  if (normLayout.includes('diagnostic')) return 'DIAGNOSTIC WORKUP';
  if (normLayout.includes('deliverables') || normLayout.includes('conclusion')) return 'CONCLUSION';

  if (normLayout && normLayout !== 'default' && normLayout !== 'title-image') {
    const cleaned = normLayout
      .replace(/-(statement|overview|highlight|grid|pillars|plans|infographic)/g, '')
      .replace(/-/g, ' ')
      .trim();
    if (cleaned) return cleaned.toUpperCase();
  }

  return 'KEY INSIGHT';
}

/**
 * Creates fallback content conforming to the plan.
 */
function createFallbackContent(plan, topic) {
  return plan.map((p, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === plan.length - 1;
    const tag = deriveSlideTag(p.layoutId, p.title, isFirst, isLast);

    const baseSlide = {
      id: idx + 1,
      slideIndex: idx + 1,
      layoutId: p.layoutId,
      tag,
      title: p.title || `${topic} - Overview`,
      subtitle: isFirst ? 'Strategic Vision & Practical Execution' : 'Core Architectural Drivers',
      description: isFirst
        ? ''
        : `Detailed analysis of ${p.purpose || topic} highlighting measurable outcomes and key performance milestones.`,
      body: `Detailed analysis of ${p.purpose || topic} highlighting measurable outcomes and key performance milestones.`,
      points: [
        'Strategic alignment and workflow acceleration',
        'Data-driven insights for execution velocity',
        'Scalable components and modular design systems',
      ],
      visualType: p.visualType || 'none',
      imagePrompt: p.visualType === 'image' ? `Professional photography representing ${p.title || topic}, modern lighting, 8k, 3:2` : '',
    };

    return processVisualDecision(baseSlide);
  });
}

/**
 * Generates slide content adhering to the presentation plan and template layout constraints.
 */
export async function generateSlideContent({
  plan,
  topic,
  theme = 'auto',
  instructions = '',
  documentContent = '',
}) {
  const planItems = plan.plan || [];
  const slideCount = planItems.length;

  const planSummary = planItems
    .map(
      (p) =>
        `Slide ${p.slideIndex}: layoutId="${p.layoutId}", title="${p.title}", purpose="${p.purpose}", visualType="${p.visualType}", guidance="${p.guidance || ''}"`
    )
    .join('\n');

  const systemPrompt = `You are a world-class presentation copywriter, brand consultant, and information designer.
Your job is to generate rich, concrete, factually grounded presentation slide content based on a provided Presentation Plan.
${documentContent ? 'CRITICAL: Ground all slide titles, bullet points, statistics, metrics, and statements strictly in the facts and data provided in the SOURCE DOCUMENT.' : ''}

CONTENT CONSTRAINTS:
1. Strict Layout Adherence:
   - For "cover-title": "title" (2-4 bold words), "subtitle" (one compelling tagline), "description" (1 concise executive hook sentence distinct from subtitle).
   - For "problem-statement" or "solution-statement": "title", "subtitle" (concise 6-12 word takeaway headline), "description" (and "body": 2 concrete impact sentences distinct from subtitle).
   - For "swot-analysis": "title", "quadrants" (array of exactly 4 objects: letter S/W/O/T, label, description max 90 chars).
   - For "expected-growth" or "bar-chart-statistics": "title", "chart" (bars with 5 numeric values and periods), "kpis" (2 key metric badges).
   - For "investment-pie-chart": "title", "slices" (array of exactly 3 slices with label, percentage summing to 100, amount).
   - For "traction-metrics", "kpi-metrics-highlight", or "three-metrics-portrait": "title", "metrics" (array of 3 items with primaryStat, secondaryPercentage, label, description).
   - For "single-percentage-highlight" or "big-number-highlight": "title", "percentage" (headline number/percentage), "label", "description".
   - For "timing-roadmap", "milestones-timeline", or "roadmap-infographic": "title", "milestones" (array of 5 chronological steps with stepNumber 01-05, timeframe, title, description).
   - For "closing-thanks": "title" (e.g. "Thank You"), "subtitle" (collaborative parting thought), "points": [] (closing thank you slide MUST NOT have bullet points).
2. Distinct Subtitle & Description (CRITICAL):
   - Every content slide MUST have BOTH a short, punchy "subtitle" (6-12 words) AND a deeper "description" (1-2 factual sentences).
   - NEVER make "subtitle" and "description" identical or near-identical.
   - NEVER copy plan meta-descriptions like "This slide outlines...", "Showcases how...", or "Highlights..." into "subtitle" or "description". Always write direct, domain-specific presentation copy.
   - Every content slide MUST include a valid "points" array of 2-3 concise summary bullets. For "cover-title" and "closing-thanks", set "points": [].
3. Factual Integrity:
   Ground all statements directly in the user's topic: "${topic}". Avoid generic placeholder text or repetitive boilerplate.
4. Visual Prompts:
   For slides where visualType is "image", write a vivid, photorealistic "imagePrompt" (corporate editorial photography, architectural style, 3:2 aspect ratio). For other visualTypes, leave imagePrompt as "".
5. Semantic Section Tags:
   For each slide, output a concise 1-2 word uppercase "tag" describing its topical category (e.g. "PROBLEM", "SOLUTION", "MARKET", "ARCHITECTURE", "TRACTION", "PRODUCT", "GROWTH", "ROADMAP", "KEY TAKEAWAYS"). NEVER output the generic word "SLIDE" or "PAGE". For cover slide, leave tag empty "".
6. Clean Presentation Language:
   Write informative, domain-specific content directly on the core subject. NEVER output prompt meta-instructions (e.g. "Create A PPT", "Make a presentation", "Why pitch...", "Pitch Framework", "Create slides") in slide titles, subtitles, or body text.

Generate an array of exactly ${slideCount} slide objects corresponding to the plan.`;

  const userPrompt = `[USER PROMPT / TOPIC]: "${topic}"
[TARGET AUDIENCE]: "${plan.targetAudience || 'Decision Makers'}"
[TONE]: "${plan.tone || 'Professional & Crisp'}"
${instructions ? `[USER INSTRUCTIONS & FOCUS]: "${instructions}"` : ''}
${documentContent ? `\n[SOURCE DOCUMENT KNOWLEDGE BASE]:\n"""\n${documentContent.substring(0, 35000)}\n"""\nIMPORTANT: Use concrete facts, product features, and metrics from the SOURCE DOCUMENT above to write all slide content.` : ''}

[PLANNED SLIDES]:
${planSummary}

Generate the complete JSON object containing the "slides" array now.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const fallback = createFallbackContent(planItems, topic);

  try {
    console.log(`[SlideContentGenerator] Generating detailed content for ${slideCount} slides...`);
    const rawResult = await invokeMultiProviderAi(
      GeneratedDeckSchema,
      messages,
      'SlideContentGenerator',
      { slides: fallback }
    );

    const generatedSlides = rawResult?.slides || [];
    if (!Array.isArray(generatedSlides) || generatedSlides.length === 0) {
      console.warn('[SlideContentGenerator] Empty slides returned by LLM. Using fallback content.');
      return fallback;
    }

    // Merge and enrich with plan specifications
    const processedSlides = planItems.map((plannedItem, index) => {
      const generated = generatedSlides[index] || {};
      const layoutSpec = getLayout(plannedItem.layoutId) || {};
      const isCover = plannedItem.layoutId === 'cover-title' || index === 0;
      const isLast = index === planItems.length - 1;
      const rawTag = (generated.tag || '').trim();
      let slideTag = '';
      if (!isCover) {
        if (!rawTag || rawTag.toUpperCase() === 'SLIDE' || rawTag.toUpperCase() === 'COVER') {
          slideTag = isLast ? 'THANK YOU' : deriveSlideTag(plannedItem.layoutId, plannedItem.title, false, isLast);
        } else {
          slideTag = rawTag.toUpperCase();
        }
      }

      const copy = resolveSubtitleAndDescription({
        subtitle: generated.subtitle,
        description: generated.description,
        body: generated.body,
        purpose: plannedItem.purpose,
        isCover,
      });

      const merged = {
        ...generated,
        id: index + 1,
        slideIndex: index + 1,
        layoutId: plannedItem.layoutId,
        layout: mapTemplateLayoutToGeneric(plannedItem.layoutId),
        tag: slideTag,
        title: (generated.title || plannedItem.title || `Slide ${index + 1}`).trim(),
        subtitle: copy.subtitle,
        description: copy.description,
        body: copy.body,
        points: Array.isArray(generated.points) && generated.points.length > 0
          ? generated.points.map((p) => String(p).trim()).filter(Boolean)
          : extractPointsFromLayout(generated, plannedItem.layoutId),
        visualType: plannedItem.visualType || generated.visualType || 'none',
        imagePrompt: generated.imagePrompt || '',
        visualConfig: layoutSpec.visualConfig || null,
        // Template Schema Compatibility Normalization
        metrics: normalizeGeneratedMetrics(generated, plannedItem.layoutId),
        chart: generated.chart || null,
        kpis: generated.kpis || null,
        slices: generated.slices || null,
        quadrants: generated.quadrants || null,
        milestones: generated.milestones || null,
        sections: generated.sections || generated.points || generated.pillars || null,
        columns: generated.columns || generated.points || null,
        items: generated.items || generated.quadrants || generated.points || null,
        cards: generated.cards || generated.points || generated.components || null,
      };

      // Ensure visual decision logic is strictly enforced
      return processVisualDecision(merged);
    });

    console.log(`[SlideContentGenerator] Successfully synthesized ${processedSlides.length} structured slides.`);
    return processedSlides;
  } catch (err) {
    console.error(`[SlideContentGenerator] Content generation error:`, err.message);
    return fallback;
  }
}

/**
 * Maps template layout IDs (freesia, case study, client review) to closest generic layout strings
 * for backwards compatibility with SlideCanvas.jsx and code.ts.
 */
function mapTemplateLayoutToGeneric(layoutId) {
  if (layoutId === 'cover-title' || layoutId === 'closing-thanks' || layoutId === 'section-divider') {
    return 'title-only';
  }
  if (layoutId === 'quote-highlight') {
    return 'quote';
  }
  if (layoutId === 'timing-roadmap' || layoutId === 'roadmap-infographic' || layoutId === 'milestones-timeline') {
    return 'process';
  }
  if (
    layoutId === 'swot-analysis' ||
    layoutId === 'case-study-pillars' ||
    layoutId === 'business-model' ||
    layoutId === 'three-ideas-grid' ||
    layoutId === 'three-column-case-overview' ||
    layoutId === 'six-ideas-grid' ||
    layoutId === 'six-card-conclusion-grid' ||
    layoutId === 'outcomes-recommendations-tree' ||
    layoutId === 'structured-discussion-narrative'
  ) {
    return 'three-column';
  }
  if (
    layoutId === 'expected-growth' ||
    layoutId === 'bar-chart-statistics' ||
    layoutId === 'investment-pie-chart' ||
    layoutId === 'traction-metrics' ||
    layoutId === 'two-column-overview' ||
    layoutId === 'four-ideas-grid' ||
    layoutId === 'four-quadrant-discussion' ||
    layoutId === 'patient-profile-findings' ||
    layoutId === 'dual-photo-showcase'
  ) {
    return 'two-column';
  }
  if (layoutId === 'table-of-contents' || layoutId === 'one-column-list' || layoutId === 'cohort-data-table') {
    return 'list';
  }
  if (
    layoutId === 'kpi-metrics-highlight' ||
    layoutId === 'big-number-highlight' ||
    layoutId === 'single-percentage-highlight' ||
    layoutId === 'three-metrics-portrait'
  ) {
    return 'stats-metric';
  }
  if (
    layoutId === 'introduction-split' ||
    layoutId === 'problem-statement' ||
    layoutId === 'solution-statement' ||
    layoutId === 'photo-showcase' ||
    layoutId === 'abstract-summary-split' ||
    layoutId === 'feature-image-statement'
  ) {
    return 'image-right';
  }
  if (layoutId === 'product-overview' || layoutId === 'ui-ux-close-view' || layoutId === 'team-showcase') {
    return 'image-left';
  }
  return 'title-image';
}

const METRICS_LAYOUT_IDS = new Set([
  'kpi-metrics-highlight',
  'traction-metrics',
  'three-metrics-portrait',
]);

function normalizeMetricCard(m, idx = 0) {
  if (!m) return null;
  if (typeof m === 'string') {
    const text = m.trim();
    if (!text) return null;
    const leadingMatch = text.match(
      /^\s*([+\-~≈]?\s*[$€£₹]?\s*\d+(?:[.,]\d+)?(?:\s?(?:%|×|x|X|K|M|B|ms|s|hrs?|days?|yrs?|\+))?)\s+(.+)$/
    );
    if (leadingMatch) {
      const rest = leadingMatch[2].trim();
      return {
        primaryStat: leadingMatch[1].trim(),
        secondaryPercentage: '',
        label: rest.charAt(0).toUpperCase() + rest.slice(1),
        description: '',
      };
    }
    const parts = text.split(/\s*[:\-–]\s*/);
    if (parts.length >= 2) {
      const firstHasNum = /\d/.test(parts[0]);
      return {
        primaryStat: (firstHasNum ? parts[0] : parts[1]).trim(),
        secondaryPercentage: '',
        label: (firstHasNum ? parts.slice(1).join(' - ') : parts[0]).trim(),
        description: '',
      };
    }
    return {
      primaryStat: `#${idx + 1}`,
      secondaryPercentage: '',
      label: text,
      description: '',
    };
  }
  const primaryStat = String(m.primaryStat || m.value || m.stat || '').trim();
  const label = String(m.label || '').trim();
  const description = String(m.description || '').trim();
  const secondaryPercentage = String(m.secondaryPercentage || '').trim();
  if (!primaryStat && !label && !description) return null;
  return {
    primaryStat,
    secondaryPercentage,
    label,
    description,
  };
}

function normalizeGeneratedMetrics(generated, layoutId) {
  if (Array.isArray(generated.metrics) && generated.metrics.length > 0) {
    const normalized = generated.metrics.map((m, i) => normalizeMetricCard(m, i)).filter(Boolean);
    if (normalized.length > 0) return normalized;
  }
  const isMetricsLayout =
    METRICS_LAYOUT_IDS.has((layoutId || '').toLowerCase()) ||
    generated.chartData?.type === 'metrics';
  if (isMetricsLayout && Array.isArray(generated.points) && generated.points.length > 0) {
    const limit = layoutId === 'kpi-metrics-highlight' ? 6 : 3;
    const derived = generated.points
      .slice(0, limit)
      .map((pt, i) => normalizeMetricCard(pt, i))
      .filter(Boolean);
    if (derived.length > 0) return derived;
  }
  return null;
}

/**
 * Automatically creates fallback bullet points from layout-specific fields
 * if the LLM forgot to include points.
 */
function extractPointsFromLayout(slide, layoutId) {
  if (slide.outcomes && Array.isArray(slide.outcomes) && slide.outcomes.length > 0) {
    return slide.outcomes.map((o) => {
      const recs = Array.isArray(o.recommendations) ? o.recommendations.slice(0, 2).join('; ') : '';
      return recs ? `${o.outcomeTitle || 'Outcome'}: ${recs}` : String(o.outcomeTitle || '');
    }).filter(Boolean);
  }
  if (slide.subsections && Array.isArray(slide.subsections) && slide.subsections.length > 0) {
    return slide.subsections.map((s) => `${s.subheading}: ${(s.bullets || []).slice(0, 2).join('; ')}`);
  }
  if (slide.quadrants && Array.isArray(slide.quadrants)) {
    return slide.quadrants.map((q) => `${q.letter}: ${q.label} - ${q.description}`);
  }
  if (slide.milestones && Array.isArray(slide.milestones)) {
    return slide.milestones.map((m) => `${m.timeframe} ${m.title}: ${m.description}`);
  }
  if (slide.slices && Array.isArray(slide.slices)) {
    return slide.slices.map((s) => `${s.label}: ${s.percentage}% (${s.amount || 'allocated'})`);
  }
  if (slide.metrics && Array.isArray(slide.metrics)) {
    return slide.metrics.map((m) => `${m.label}: ${m.primaryStat} (${m.secondaryPercentage || 'growth'})`);
  }
  if (slide.plans && Array.isArray(slide.plans)) {
    return slide.plans.map((p) => `${p.tierName}: ${p.price}${p.billingCycle || ''}`);
  }
  return [
    'Strategic alignment and workflow acceleration',
    'Data-driven execution velocity',
    'Scalable component architecture',
  ];
}
