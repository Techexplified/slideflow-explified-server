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
  tag: z.string().optional().default('SLIDE'),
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
  caption: z.string().optional(),
  label: z.string().optional(),
});

export const GeneratedDeckSchema = z.object({
  slides: z.array(SlideContentObjectSchema),
});

/**
 * Creates fallback content conforming to the plan.
 */
function createFallbackContent(plan, topic) {
  return plan.map((p, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === plan.length - 1;
    let tag = isFirst ? 'COVER' : isLast ? 'THANK YOU' : 'KEY INSIGHT';
    if (p.layoutId.includes('swot')) tag = 'SWOT';
    if (p.layoutId.includes('growth')) tag = 'GROWTH';
    if (p.layoutId.includes('metric') || p.layoutId.includes('traction')) tag = 'TRACTION';
    if (p.layoutId.includes('timing') || p.layoutId.includes('roadmap')) tag = 'ROADMAP';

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

CONTENT CONSTRAINTS:
1. Strict Layout Adherence:
   - For "cover-title": "title" (2-4 bold words), "subtitle" (one compelling tagline).
   - For "problem-statement" or "solution-statement": "title", "body" (concise high-impact narrative, 180-240 chars).
   - For "swot-analysis": "title", "quadrants" (array of exactly 4 objects: letter S/W/O/T, label, description max 90 chars).
   - For "expected-growth": "title", "chart" (bars with 5 numeric values and periods), "kpis" (2 key metric badges).
   - For "investment-pie-chart": "title", "slices" (array of exactly 3 slices with label, percentage summing to 100, amount).
   - For "traction-metrics": "title", "metrics" (array of 3 items with primaryStat, secondaryPercentage, label, description).
   - For "timing-roadmap": "title", "milestones" (array of 5 chronological steps with stepNumber 01-05, timeframe, title, description).
   - For "closing-thanks": "title" (e.g. "Thank You"), "subtitle" (collaborative parting thought).
2. Backward Compatibility:
   Every slide MUST also include a valid "points" array of 2-3 concise summary bullets and a "description" string so legacy viewers and Figma export work seamlessly.
3. Factual Integrity:
   Ground all statements directly in the user's topic: "${topic}". Avoid generic placeholder text or repetitive boilerplate.
4. Visual Prompts:
   For slides where visualType is "image", write a vivid, photorealistic "imagePrompt" (corporate editorial photography, architectural style, 3:2 aspect ratio). For other visualTypes, leave imagePrompt as "".

Generate an array of exactly ${slideCount} slide objects corresponding to the plan.`;

  const userPrompt = `[TOPIC]: "${topic}"
[TARGET AUDIENCE]: "${plan.targetAudience || 'Decision Makers'}"
[TONE]: "${plan.tone || 'Professional & Crisp'}"
${instructions ? `[USER INSTRUCTIONS]: "${instructions}"` : ''}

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
      const isCover = plannedItem.layoutId === 'cover-title';

      const merged = {
        ...generated,
        id: index + 1,
        slideIndex: index + 1,
        layoutId: plannedItem.layoutId,
        layout: mapTemplateLayoutToGeneric(plannedItem.layoutId),
        tag: isCover ? '' : (generated.tag || (index === planItems.length - 1 ? 'THANK YOU' : 'KEY INSIGHT')),
        title: (generated.title || plannedItem.title || `${topic} - Slide ${index + 1}`).trim(),
        subtitle: (generated.subtitle || '').trim(),
        description: isCover ? '' : (generated.description || generated.body || plannedItem.purpose || '').trim(),
        body: (generated.body || generated.description || '').trim(),
        points: Array.isArray(generated.points) && generated.points.length > 0
          ? generated.points.map((p) => String(p).trim()).filter(Boolean)
          : extractPointsFromLayout(generated, plannedItem.layoutId),
        visualType: plannedItem.visualType || generated.visualType || 'none',
        imagePrompt: generated.imagePrompt || '',
        visualConfig: layoutSpec.visualConfig || null,
        // Template Schema Compatibility Normalization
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
 * Maps freesia-pitch-deck layout IDs to closest generic layout strings
 * for backwards compatibility with SlideCanvas.jsx and code.ts.
 */
function mapTemplateLayoutToGeneric(layoutId) {
  if (layoutId === 'cover-title' || layoutId === 'closing-thanks' || layoutId === 'section-divider') {
    return 'title-only';
  }
  if (layoutId === 'quote-highlight') {
    return 'quote';
  }
  if (layoutId === 'timing-roadmap') {
    return 'process';
  }
  if (layoutId === 'swot-analysis' || layoutId === 'case-study-pillars' || layoutId === 'business-model') {
    return 'three-column';
  }
  if (layoutId === 'expected-growth' || layoutId === 'investment-pie-chart' || layoutId === 'traction-metrics') {
    return 'two-column';
  }
  if (layoutId === 'introduction-split' || layoutId === 'problem-statement' || layoutId === 'solution-statement') {
    return 'image-right';
  }
  if (layoutId === 'product-overview' || layoutId === 'ui-ux-close-view' || layoutId === 'team-showcase') {
    return 'image-left';
  }
  return 'title-image';
}

/**
 * Automatically creates fallback bullet points from layout-specific fields
 * if the LLM forgot to include points.
 */
function extractPointsFromLayout(slide, layoutId) {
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
