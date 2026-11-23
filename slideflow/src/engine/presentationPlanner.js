/**
 * presentationPlanner.js
 *
 * Step 2: Presentation Planning Agent.
 * Analyzes user prompt, chosen template, target audience, and presentation goals to generate
 * a structured presentation plan BEFORE individual slide content is written.
 *
 * Selects layouts strictly from the chosen template's supported layouts in template/ folder.
 */

import { z } from 'zod';
import { invokeMultiProviderAi } from '../services/llm.js';
import { formatLayoutMenuForPrompt, getLayout, getTemplate } from './templateResolver.js';

export const PlannedSlideSchema = z.object({
  slideIndex: z.union([z.number(), z.string()]).transform(v => typeof v === 'number' ? v : parseInt(v, 10) || 1).optional().default(1),
  layoutId: z.string(),
  title: z.string(),
  purpose: z.string(),
  visualType: z.enum(['none', 'image', 'chart', 'diagram']),
  guidance: z.string().optional().default(''),
});

export const PresentationPlanSchema = z.object({
  deckTitle: z.string(),
  deckSubtitle: z.string().optional().default(''),
  targetAudience: z.string().optional().default('General Professional'),
  tone: z.string().optional().default('Professional, concise, engaging'),
  slideCount: z.number(),
  templateId: z.string().optional().default('pitch'),
  plan: z.array(PlannedSlideSchema),
});

/**
 * Deterministic fallback plan tailored to the selected template.
 */
function createFallbackPlan(topic, slideCount = 6, templateId = 'pitch') {
  const count = Math.max(3, Math.min(slideCount, 20));
  const plan = [];

  const normTpl = (templateId || 'pitch').toLowerCase().trim();
  const isCase = normTpl.includes('case');
  const isClient = normTpl.includes('client') || normTpl.includes('review');

  // Slide 1: Cover
  plan.push({
    slideIndex: 1,
    layoutId: 'cover-title',
    title: topic.length > 30 ? topic.slice(0, 30) : topic,
    purpose: isCase ? 'Clinical Case Report Introduction' : isClient ? 'Sprint & Project Implementation Review' : 'Pitch Deck Opener',
    visualType: 'none',
    guidance: 'Clear punchy headline and compelling subtitle',
  });

  const middleCount = count - 2;

  let layoutCycle;
  if (isCase) {
    layoutCycle = [
      { layoutId: 'abstract-summary-split', visualType: 'none', purpose: 'Patient presentation, history, and initial clinical assessment' },
      { layoutId: 'three-column-case-overview', visualType: 'none', purpose: 'Diagnostic workup, lab findings, and clinical observations' },
      { layoutId: 'four-quadrant-discussion', visualType: 'diagram', purpose: 'Differential diagnosis, therapeutic options, and clinical evaluation' },
      { layoutId: 'single-percentage-highlight', visualType: 'none', purpose: 'Primary outcome benchmark and clinical efficacy metric' },
      { layoutId: 'milestones-timeline', visualType: 'diagram', purpose: 'Chronological timeline of intervention, response, and follow-up' },
      { layoutId: 'feature-image-statement', visualType: 'image', purpose: 'Clinical imaging, pathology, or visual observation analysis' },
    ];
  } else if (isClient) {
    layoutCycle = [
      { layoutId: 'one-column-list', visualType: 'none', purpose: 'Sprint priorities, high-level objectives, and core achievements' },
      { layoutId: 'three-ideas-grid', visualType: 'none', purpose: 'Three key functional workstreams delivered in current cycle' },
      { layoutId: 'roadmap-infographic', visualType: 'diagram', purpose: 'Month-by-month release trajectory and milestone rollout' },
      { layoutId: 'kpi-metrics-highlight', visualType: 'chart', purpose: 'Velocity points, sprint completion rate, and budget status' },
      { layoutId: 'big-number-highlight', visualType: 'none', purpose: 'Highlight standout metric or operational milestone' },
      { layoutId: 'photo-showcase', visualType: 'image', purpose: 'Visual deliverable, product screenshot, or interactive demo' },
    ];
  } else {
    layoutCycle = [
      { layoutId: 'problem-statement', visualType: 'image', purpose: 'Define key challenges and market pain points' },
      { layoutId: 'solution-statement', visualType: 'image', purpose: 'Articulate the core value proposition and solution' },
      { layoutId: 'swot-analysis', visualType: 'diagram', purpose: 'Strategic evaluation of strengths, weaknesses, opportunities, threats' },
      { layoutId: 'traction-metrics', visualType: 'chart', purpose: 'Quantified traction and operational momentum' },
      { layoutId: 'timing-roadmap', visualType: 'diagram', purpose: 'Milestone timeline and execution phasing' },
      { layoutId: 'expected-growth', visualType: 'chart', purpose: 'Projected financial or adoption growth trajectory' },
    ];
  }

  for (let i = 0; i < middleCount; i++) {
    const template = layoutCycle[i % layoutCycle.length];
    plan.push({
      slideIndex: i + 2,
      layoutId: template.layoutId,
      title: `${topic} - Part ${i + 1}`,
      purpose: template.purpose,
      visualType: template.visualType,
      guidance: `Provide concrete facts and insights regarding "${topic}"`,
    });
  }

  // Final Slide: Closing
  plan.push({
    slideIndex: count,
    layoutId: 'closing-thanks',
    title: isClient ? 'Questions & Next Steps' : 'Thank You',
    purpose: 'Concluding slide with contact information and next steps',
    visualType: 'none',
    guidance: 'Professional closing and parting thought',
  });

  return {
    deckTitle: topic,
    deckSubtitle: isCase ? 'Comprehensive Case Analysis' : isClient ? 'Sprint Review & Delivery Status' : 'Executive Overview & Strategic Roadmap',
    targetAudience: isCase ? 'Clinical Review Board' : isClient ? 'Project Stakeholders' : 'Executive Investors',
    tone: 'Strategic, crisp, high-impact',
    slideCount: count,
    templateId,
    plan,
  };
}

/**
 * Plans a presentation using the Multi-Provider LLM cascade.
 */
export async function planPresentation({
  topic,
  slideCount = 6,
  templateId = 'pitch',
  presentationType = 'pitch',
  theme = 'auto',
  instructions = '',
  deckFramePreset = null,
}) {
  const effectiveTemplateId = templateId || presentationType || 'pitch';
  const count = Math.max(3, Math.min(Number(slideCount) || 6, 20));
  const tpl = getTemplate(effectiveTemplateId);
  const layoutMenu = formatLayoutMenuForPrompt(effectiveTemplateId);

  const systemPrompt = `You are an elite presentation strategist and master narrative architect.
Your mission is to construct a structural PRESENTATION BLUEPRINT for a deck on the given topic.
You MUST format this presentation specifically using the "${tpl.templateName || tpl.templateId}" template.

STRICT CONSTRAINTS:
1. Exact Slide Count: You MUST generate EXACTLY ${count} slides in the "plan" array. No more, no less.
2. Layout Selection: Every slide's "layoutId" MUST be strictly chosen from the following menu of supported layouts for this template:
${layoutMenu}
3. Structural Flow Rules:
   - Slide 1 (slideIndex: 1) MUST ALWAYS use "layoutId": "cover-title" with "visualType": "none".
   - Final Slide (slideIndex: ${count}) MUST ALWAYS use "layoutId": "closing-thanks" with "visualType": "none".
   - Interior slides (slides 2 to ${count - 1}) must form a compelling, logical story arc tailored to the topic.
4. Visual Type Alignment:
   - "none": text-only, quotes, numbers, lists, closing.
   - "image": photography, editorial visuals, product screens.
   - "chart": numeric data visualizations (kpi metrics, expected growth, investment).
   - "diagram": structural diagrams (roadmap, swot, timelines).
5. Ground all slide titles and purposes directly in the user's specific subject matter.

Return a valid JSON object matching the PresentationPlan schema.`;

  const userPrompt = `[TOPIC]: "${topic}"
[TEMPLATE]: "${tpl.templateName || effectiveTemplateId}" (ID: ${effectiveTemplateId})
[SLIDE COUNT]: ${count}
[THEME]: "${theme}"
${instructions ? `[USER INSTRUCTIONS]: "${instructions}"` : ''}
${deckFramePreset ? `[DECK PRESET]: "${deckFramePreset}"` : ''}

Plan the complete ${count}-slide presentation now.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const fallback = createFallbackPlan(topic, count, effectiveTemplateId);

  try {
    console.log(`[PresentationPlanner] Planning ${count}-slide deck for template "${tpl.templateName}" (topic: "${topic.substring(0, 45)}...")`);
    const result = await invokeMultiProviderAi(
      PresentationPlanSchema,
      messages,
      'PresentationPlanner',
      fallback
    );

    if (!result || !Array.isArray(result.plan) || result.plan.length !== count) {
      console.warn(`[PresentationPlanner] LLM returned plan with ${result?.plan?.length} slides instead of ${count}. Using template fallback.`);
      return fallback;
    }

    result.templateId = effectiveTemplateId;

    // Sanitize layout IDs and visual types against template capabilities
    for (let i = 0; i < result.plan.length; i++) {
      const slide = result.plan[i];
      slide.slideIndex = i + 1;
      
      if (i === 0) {
        slide.layoutId = 'cover-title';
        slide.visualType = 'none';
      } else if (i === result.plan.length - 1) {
        slide.layoutId = 'closing-thanks';
        slide.visualType = 'none';
      }

      const layoutSpec = getLayout(slide.layoutId, effectiveTemplateId);
      if (!layoutSpec) {
        slide.layoutId = fallback.plan[i]?.layoutId || 'cover-title';
        slide.visualType = fallback.plan[i]?.visualType || 'none';
      } else {
        const supported = layoutSpec.supportedVisualTypes || ['none'];
        if (!supported.includes(slide.visualType)) {
          slide.visualType = supported[0] || 'none';
        }
      }
    }

    console.log(`[PresentationPlanner] Successfully generated plan for "${result.deckTitle}" using template "${effectiveTemplateId}"`);
    return result;
  } catch (err) {
    console.error(`[PresentationPlanner] Planning failed (${err.message}). Using fallback.`);
    return fallback;
  }
}
