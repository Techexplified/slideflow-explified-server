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
  layoutId: z.string().optional().default('cover-title'),
  title: z.string().optional().default('Overview'),
  purpose: z.string().optional().default('Presentation narrative component and strategic insight'),
  visualType: z.union([
    z.enum(['none', 'image', 'chart', 'diagram']),
    z.string().transform(v => {
      const s = String(v).toLowerCase();
      if (s.includes('img') || s.includes('photo') || s.includes('pic')) return 'image';
      if (s.includes('chart') || s.includes('graph') || s.includes('bar') || s.includes('pie') || s.includes('metric')) return 'chart';
      if (s.includes('diag') || s.includes('map') || s.includes('flow') || s.includes('tree') || s.includes('timeline')) return 'diagram';
      return 'none';
    })
  ]).optional().default('none'),
  guidance: z.string().optional().default(''),
});

export const PresentationPlanSchema = z.object({
  deckTitle: z.string().optional().default('Presentation Plan'),
  deckSubtitle: z.string().optional().default(''),
  targetAudience: z.string().optional().default('General Professional'),
  tone: z.string().optional().default('Professional, concise, engaging'),
  slideCount: z.union([z.number(), z.string()]).transform(v => typeof v === 'number' ? v : parseInt(v, 10) || 4).optional().default(4),
  templateId: z.string().optional().default('pitch'),
  plan: z.array(PlannedSlideSchema).optional().default([]),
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
    purpose: isCase ? 'Clinical Case Report Introduction' : isClient ? 'Introduction & Presentation Overview' : 'Pitch Deck Opener',
    visualType: 'none',
    guidance: 'Clear punchy headline and compelling subtitle',
  });

  const middleCount = count - 2;

  let layoutCycle;
  if (isCase) {
    layoutCycle = [
      { layoutId: 'abstract-summary-split', visualType: 'image', purpose: 'Patient presentation, history, and initial clinical assessment' },
      { layoutId: 'three-column-case-overview', visualType: 'none', purpose: 'Diagnostic workup, lab findings, and clinical observations' },
      { layoutId: 'four-quadrant-discussion', visualType: 'diagram', purpose: 'Differential diagnosis, therapeutic options, and clinical evaluation' },
      { layoutId: 'single-percentage-highlight', visualType: 'none', purpose: 'Primary outcome benchmark and clinical efficacy metric' },
      { layoutId: 'milestones-timeline', visualType: 'diagram', purpose: 'Chronological timeline of intervention, response, and follow-up' },
      { layoutId: 'feature-image-statement', visualType: 'image', purpose: 'Clinical imaging, pathology, or visual observation analysis' },
    ];
  } else if (isClient) {
    layoutCycle = [
      { layoutId: 'one-column-list', visualType: 'none', purpose: 'Key priorities, high-level objectives, and core achievements' },
      { layoutId: 'three-ideas-grid', visualType: 'none', purpose: 'Three key pillars and core dimensions' },
      { layoutId: 'roadmap-infographic', visualType: 'diagram', purpose: 'Chronological timeline, phased rollout, and milestones' },
      { layoutId: 'kpi-metrics-highlight', visualType: 'chart', purpose: 'Key numerical metrics, performance indicators, and data benchmarks' },
      { layoutId: 'big-number-highlight', visualType: 'none', purpose: 'Highlight standout metric or key quantitative takeaway' },
      { layoutId: 'photo-showcase', visualType: 'image', purpose: 'Visual showcase, product preview, or high-impact imagery' },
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
    deckSubtitle: isCase ? 'Comprehensive Case Analysis' : isClient ? 'Key Insights & Overview' : 'Executive Overview & Strategic Roadmap',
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
  documentContent = '',
}) {
  const effectiveTemplateId = templateId || presentationType || 'pitch';
  const count = Math.max(3, Math.min(Number(slideCount) || 6, 20));
  const tpl = getTemplate(effectiveTemplateId);
  const layoutMenu = formatLayoutMenuForPrompt(effectiveTemplateId);

  const systemPrompt = `You are an elite presentation strategist and master narrative architect.
Your mission is to construct a structural PRESENTATION BLUEPRINT for a deck on the given topic.
You MUST format this presentation specifically using the "${tpl.templateName || tpl.templateId}" template.
${documentContent ? 'CRITICAL: A Source Document is provided. You MUST plan the presentation directly around the products, architecture, data, and findings in the source document.' : ''}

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
6. Topic & Title Synthesis from User Prompt:
   - The user input is a PROMPT / REQUEST (e.g. "Create A PPT To pitch java", "Petri Net model", "Make a presentation on renewable energy").
   - You MUST analyze the prompt to deduce the core subject matter, target audience, and communicative intent.
   - Synthesize a polished, professional, executive presentation title for "deckTitle" and Slide 1 (e.g. "Java Enterprise Platform", "Petri Nets: Concurrency & State Modeling").
   - NEVER copy command meta-instructions (e.g. "Create A PPT", "Make a presentation", "Why pitch...", "Pitch Framework", "Create slides") into slide titles or deckTitle.

Return a valid JSON object matching this structure:
{
  "deckTitle": "Executive Presentation Title",
  "deckSubtitle": "Strategic Overview & Delivery Trajectory",
  "targetAudience": "Decision Makers",
  "tone": "Professional & Crisp",
  "slideCount": ${count},
  "plan": [
    {
      "slideIndex": 1,
      "layoutId": "cover-title",
      "title": "Starting Title Page",
      "purpose": "Deck Opener and Title",
      "visualType": "none"
    }
  ]
}`;

  const userPrompt = `[USER PROMPT / REQUEST]: "${topic}"
[TEMPLATE]: "${tpl.templateName || effectiveTemplateId}" (ID: ${effectiveTemplateId})
[SLIDE COUNT]: ${count}
[THEME]: "${theme}"
${instructions ? `[USER INSTRUCTIONS & FOCUS]: "${instructions}"` : ''}
${documentContent ? `\n[SOURCE DOCUMENT KNOWLEDGE BASE]:\n"""\n${documentContent.substring(0, 35000)}\n"""\nIMPORTANT: The presentation MUST be planned directly from the content, data, and structure of the source document above.` : ''}
${deckFramePreset ? `[DECK PRESET]: "${deckFramePreset}"` : ''}

Plan the complete ${count}-slide presentation now. Remember: The user input is a prompt; deduce the real subject matter and synthesize an authoritative, professional presentation title.`;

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

    if (!result || !Array.isArray(result.plan) || result.plan.length === 0) {
      console.warn(`[PresentationPlanner] LLM returned invalid or empty plan. Using template fallback.`);
      return fallback;
    }

    // Ensure exact requested slide count by slicing or padding with fallback
    if (result.plan.length > count) {
      result.plan = result.plan.slice(0, count);
    } else if (result.plan.length < count) {
      for (let i = result.plan.length; i < count; i++) {
        result.plan.push(fallback.plan[i] || {
          slideIndex: i + 1,
          layoutId: i === count - 1 ? 'closing-thanks' : 'problem-statement',
          title: `${topic} - Part ${i + 1}`,
          purpose: 'Detailed strategic overview and execution milestone',
          visualType: 'none',
        });
      }
    }

    result.slideCount = count;
    result.deckTitle = result.deckTitle || topic;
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
