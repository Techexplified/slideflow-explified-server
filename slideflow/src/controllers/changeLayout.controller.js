/**
 * changeLayout.controller.js
 *
 * Handles POST /api/genrateChangeLayoutContent
 * Takes an existing slide and target layout, and uses multi-tier LLMs to
 * intelligently adapt and restructure the slide content to fit the target layout.
 */

import { z } from 'zod';
import { invokeMultiProviderAi } from '../services/llm.js';
import { generateImagesForSlides } from '../services/ai.service.js';

// Schema for the regenerated slide content
const changeLayoutSlideSchema = z.object({
  tag: z.string().optional().default(''),
  title: z.string().describe('Slide title adapted to the new layout'),
  subtitle: z.string().optional().default(''),
  description: z.string().optional().default(''),
  points: z.array(z.string()).optional().default([]),
  quote: z.string().optional().default(''),
  author: z.string().optional().default(''),
  authorRole: z.string().optional().default(''),
  imagePrompt: z.string().optional().default(''),
  visual: z.string().optional().default(''),
});

/**
 * Returns layout-specific structural instructions for the LLM.
 */
function getLayoutSpecificInstructions(targetLayout) {
  switch (targetLayout) {
    case 'process':
      return `Target Layout is "process":
- "points" MUST contain exactly 3 sequential chronological steps or milestone actions.
- Format each point starting with "Step 1: ...", "Step 2: ...", "Step 3: ...".
- "description" should summarize the overall journey, pipeline, or workflow.
- "title" should be action-oriented (e.g. "Implementation Roadmap", "Execution Pipeline", "3-Step Workflow").
- Do NOT include quotes or speaker attributions.`;

    case 'comparison':
      return `Target Layout is "comparison":
- "points" MUST contain 2 to 3 distinct comparison pillars or contrasting options.
- Contrast opposing aspects or alternatives (e.g., "Current Approach vs. Modern Solution" or "Tier A vs. Tier B").
- "description" should highlight the key decision criteria or comparative advantage.`;

    case 'two-column':
      return `Target Layout is "two-column":
- "points" MUST contain exactly 2 distinct pillar items or deep-dive perspectives.
- Each item should have a clear bold headline and concise explanation.
- "description" provides the narrative context that bridges the two columns.`;

    case 'three-column':
      return `Target Layout is "three-column":
- "points" MUST contain exactly 3 distinct pillars, principles, or categories.
- Each item should be crisp, informative, and balanced in length.
- "description" sets the strategic context for the 3 pillars.`;

    case 'quote':
      return `Target Layout is "quote":
- "quote" MUST contain a memorable, authoritative quotation relevant to the slide's topic.
- "author" MUST contain a credible speaker or industry executive name (e.g. "Sarah Chen", "Dr. Alex Rivera").
- "authorRole" MUST contain their professional title (e.g. "Chief Technology Officer", "Lead Architect").
- "points" MUST be [] (empty array).
- "title" or "subtitle" should provide context for the quotation.`;

    case 'title-only':
      return `Target Layout is "title-only":
- Focus on strong typographic hierarchy.
- "title" must be a bold, executive headline.
- "subtitle" must be an engaging tagline.
- "description" must be a rich 2-3 sentence paragraph providing full narrative depth.
- "points" MUST be [] (empty array).`;

    case 'list':
      return `Target Layout is "list":
- "points" MUST contain 3 to 4 high-impact takeaway bullet points.
- "description" should establish the background context for the list items.`;

    case 'title-image':
    case 'image-left':
    case 'image-right':
    default:
      return `Target Layout is "${targetLayout}":
- "title": Clear, compelling headline.
- "subtitle": Brief descriptive tagline.
- "description": 2-3 sentences explaining the core concept in depth.
- "points": 2 to 3 concise summary takeaways.
- "imagePrompt": A vivid, photorealistic visual prompt suitable for AI image generation (corporate editorial, 3:2 aspect ratio).`;
  }
}

/**
 * Deterministic fallback generator if the multi-tier LLMs are unavailable.
 */
function generateFallbackContent(slide, targetLayout) {
  const existingPoints = Array.isArray(slide.points) ? slide.points.filter(Boolean) : [];
  const existingDesc = slide.description || slide.body || slide.subtitle || '';

  if (targetLayout === 'process') {
    const steps = existingPoints.length >= 3
      ? existingPoints.slice(0, 3).map((p, i) => `Step ${i + 1}: ${p.replace(/^Step \d+:?\s*/i, '')}`)
      : [
          `Step 1: ${existingPoints[0] || 'Discovery & Assessment'}`,
          `Step 2: ${existingPoints[1] || 'Design & Implementation'}`,
          `Step 3: ${existingPoints[2] || 'Deployment & Optimization'}`,
        ];
    return {
      title: slide.title,
      subtitle: slide.subtitle || 'Step-by-step execution trajectory.',
      description: existingDesc,
      tag: 'PROCESS',
      points: steps,
      visual: 'cubes',
    };
  }

  if (targetLayout === 'quote') {
    return {
      title: slide.title,
      subtitle: slide.subtitle,
      description: existingDesc,
      tag: 'PERSPECTIVE',
      points: [],
      quote: existingDesc.length > 20 ? existingDesc : `The transition to ${slide.title.replace('\n', ' ')} represents an essential strategic priority.`,
      author: slide.author || 'Sarah Chen',
      authorRole: slide.authorRole || 'Industry Leader',
      visual: 'waves',
    };
  }

  if (targetLayout === 'title-only') {
    return {
      title: slide.title,
      subtitle: slide.subtitle || 'Strategic Overview & Direction',
      description: existingDesc || slide.title,
      tag: slide.tag || 'OVERVIEW',
      points: [],
      visual: 'ui-card',
    };
  }

  if (targetLayout === 'two-column') {
    return {
      title: slide.title,
      subtitle: slide.subtitle,
      description: existingDesc,
      tag: slide.tag || 'ANALYSIS',
      points: existingPoints.length >= 2 ? existingPoints.slice(0, 2) : [
        existingPoints[0] || 'Core Foundation & Principles',
        existingPoints[1] || 'Execution & Scalability Matrix',
      ],
      visual: 'architecture',
    };
  }

  if (targetLayout === 'three-column') {
    return {
      title: slide.title,
      subtitle: slide.subtitle,
      description: existingDesc,
      tag: slide.tag || 'FRAMEWORK',
      points: existingPoints.length >= 3 ? existingPoints.slice(0, 3) : [
        existingPoints[0] || 'Strategic Alignment',
        existingPoints[1] || 'Operational Velocity',
        existingPoints[2] || 'Measurable Outcomes',
      ],
      visual: 'cubes',
    };
  }

  if (targetLayout === 'comparison') {
    return {
      title: slide.title,
      subtitle: slide.subtitle,
      description: existingDesc,
      tag: 'COMPARISON',
      points: existingPoints.length >= 2 ? existingPoints.slice(0, 2) : [
        'Baseline Approach: Standard operational model with conventional turnaround',
        'Optimized Solution: Automated workflow acceleration delivering 3x throughput',
      ],
      visual: 'ribbons',
    };
  }

  // Standard fallback (image-left, image-right, title-image, list)
  return {
    title: slide.title,
    subtitle: slide.subtitle,
    description: existingDesc,
    tag: slide.tag || 'OVERVIEW',
    points: existingPoints.length > 0 ? existingPoints : [
      'Accelerated execution workflow',
      'Data-driven strategic precision',
      'Scalable cross-functional impact',
    ],
    imagePrompt: slide.imagePrompt || `${slide.title}, modern clean corporate photography`,
    visual: slide.visual || 'workspace',
  };
}

/**
 * Express controller for POST /api/genrateChangeLayoutContent
 */
export async function changeLayoutContent(req, res, next) {
  try {
    const {
      targetLayout,
      layout,
      slide,
      presentationType = 'pitch',
      theme = 'auto',
      topic = '',
    } = req.body;

    const resolvedLayout = targetLayout || layout;

    if (!resolvedLayout) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: "targetLayout" (or "layout").',
      });
    }

    if (!slide || typeof slide !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: "slide" object.',
      });
    }

    console.log(`[ChangeLayoutController] 🔄 Adapting slide #${slide.id || slide.slideIndex || 1} from "${slide.layout || 'unknown'}" to "${resolvedLayout}"...`);

    // 1. Prepare LLM prompt
    const layoutInstructions = getLayoutSpecificInstructions(resolvedLayout);
    const messages = [
      {
        role: 'system',
        content: `You are an expert presentation designer and executive speechwriter.
Your task is to adapt an existing slide's content into a new layout structure: "${resolvedLayout}".
Maintain the core domain knowledge, topic, and data points, but completely restructure and optimize the copy so it reads naturally and looks visually stunning in the new layout format.

${layoutInstructions}

CRITICAL RULES:
- Output valid JSON strictly conforming to the requested schema.
- Do NOT output generic placeholder boilerplate (e.g. "Lorem ipsum", "Title here"). Ground the text strictly in the slide's existing topic.
- Return executive-level, publication-quality copy.`,
      },
      {
        role: 'user',
        content: `Adapt this slide for the "${resolvedLayout}" layout:
- Topic / Context: ${topic || presentationType || 'Professional Deck'}
- Current Tag: ${slide.tag || ''}
- Current Title: ${slide.title || ''}
- Current Subtitle: ${slide.subtitle || ''}
- Current Description: ${slide.description || slide.body || ''}
- Current Points: ${JSON.stringify(slide.points || [])}
- Current Quote: ${slide.quote || ''}
- Current Author: ${slide.author || ''}

Target Layout: "${resolvedLayout}"`,
      },
    ];

    const fallbackContent = generateFallbackContent(slide, resolvedLayout);

    let generated;
    try {
      generated = await invokeMultiProviderAi(
        changeLayoutSlideSchema,
        messages,
        'ChangeLayoutContent',
        fallbackContent
      );
    } catch (err) {
      console.warn('[ChangeLayoutController] Multi-tier LLM failed, using fallback:', err.message);
      generated = fallbackContent;
    }

    // 2. Assemble updated slide
    const isImageTarget = ['image-left', 'image-right', 'title-image'].includes(resolvedLayout);
    const cleanPoints = Array.isArray(generated.points)
      ? generated.points.map((p) => String(p).trim()).filter(Boolean)
      : [];

    let updatedSlide = {
      ...slide,
      layout: resolvedLayout,
      tag: (generated.tag || slide.tag || '').toUpperCase(),
      title: (generated.title || slide.title || '').replace(/\n/g, ' '),
      subtitle: generated.subtitle || '',
      description: generated.description || slide.description || '',
      body: generated.description || slide.description || '',
      points: cleanPoints,
      cards: cleanPoints,
      columns: cleanPoints,
      sections: cleanPoints,
      quote: generated.quote || '',
      author: generated.author || '',
      authorRole: generated.authorRole || '',
      needsImage: isImageTarget,
      imagePrompt: isImageTarget
        ? (generated.imagePrompt || slide.imagePrompt || `${slide.title}, modern business visual`)
        : '',
      visual: generated.visual || slide.visual || (isImageTarget ? 'ui-card' : 'workspace'),
    };

    // 3. Image generation if switching to an image layout and no image exists
    if (isImageTarget && !updatedSlide.imageUrl && updatedSlide.imagePrompt) {
      try {
        const enriched = await generateImagesForSlides([updatedSlide], theme);
        if (enriched && enriched[0]) {
          updatedSlide = enriched[0];
        }
      } catch (imgErr) {
        console.warn('[ChangeLayoutController] Image generation error:', imgErr.message);
      }
    }

    console.log(`[ChangeLayoutController] ✅ Slide adapted successfully to "${resolvedLayout}"`);

    return res.status(200).json({
      success: true,
      slide: updatedSlide,
    });
  } catch (error) {
    console.error('[ChangeLayoutController] Error adapting layout:', error);
    next(error);
  }
}
