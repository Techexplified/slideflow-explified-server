/**
 * Frame AI Service: Dedicated slide generation for presentations created from
 * Figma canvas frames, screens, and design mockups.
 *
 * Handles intelligent frame prompt assembly, generic layer name sanitization,
 * visual UX context injection, and eager image generation for non-frame slides.
 */

import { z } from 'zod';
import { invokeMultiProviderAi } from './llm.js';
import { generateFallbackSlides } from '../templates/fallbackSlides.js';
import { generateImageWithRecraft, buildPollinationsUrl } from './image.service.js';

export const SlideContentSchema = z.object({
  type: z.enum(['bullets', 'stats', 'steps', 'quote']).default('bullets'),
  items: z.array(z.string()).default([]),
});

export const SlideSchema = z.object({
  id: z.number().optional(),
  tag: z.string().default('CONTENT'),
  title: z.string(),
  subtitle: z.string().optional().default(''),
  description: z.string().optional().default(''),
  layout: z.enum([
    'title-only',
    'title-image',
    'two-column',
    'image-left',
    'image-right',
    'three-column',
    'list',
    'quote',
    'process',
    'comparison',
  ]).default('two-column'),
  visual: z.enum([
    'ui-card',
    'mountain',
    'cubes',
    'waves',
    'workspace',
    'architecture',
  ]).default('ui-card'),
  content: SlideContentSchema.optional(),
  points: z.array(z.string()).default([]),
  needsImage: z.boolean().optional().default(true),
  imagePrompt: z.string().optional().default(''),
});

export const PresentationBlueprintSchema = z.object({
  presentationType: z.string().default('pitch'),
  theme: z.string().default('auto'),
  slideCount: z.number().default(6),
  slides: z.array(SlideSchema),
});

const EXPLICIT_PITCH_REGEX =
  /pitch\s*deck|investor|seed\s*round|series\s*[a-z]|fundrais|saas\s*product|our\s*startup|business\s*model|b2b\s*sales/i;

const INFORMATIONAL_TOPIC_REGEX =
  /explain|showcase|famous|top\s*\d|history|guide|overview|introduction|intro|about|best|explore|types\s*of|comparison|deep\s*dive|learn|curate|collection|anime|movie|science|art|culture/i;

const PRODUCT_TOPIC_REGEX =
  /tool|app|platform|product|startup|software|b2b/i;

function resolvePresentationMode(presentationType = 'pitch', topic = '') {
  const normType = (presentationType || 'pitch').toLowerCase().trim();
  const cleanTopic = (topic || '').trim();

  if (normType.includes('review') || normType.includes('client') || normType.includes('qbr')) {
    return { mode: 'review', label: 'Review / QBR' };
  }
  if (normType.includes('case') || normType.includes('study')) {
    return { mode: 'case', label: 'UX Case Study' };
  }
  if (normType.includes('tech') || normType.includes('demo')) {
    return { mode: 'tech', label: 'Technical Demo & Architecture' };
  }
  if (
    normType.includes('overview') ||
    normType.includes('edu') ||
    normType.includes('general') ||
    normType.includes('info')
  ) {
    return { mode: 'informational', label: 'Overview & Deep Dive' };
  }

  const isExplicitPitch = EXPLICIT_PITCH_REGEX.test(cleanTopic);
  const isInformational =
    !isExplicitPitch &&
    (INFORMATIONAL_TOPIC_REGEX.test(cleanTopic) || !PRODUCT_TOPIC_REGEX.test(cleanTopic));

  if (isInformational) {
    return { mode: 'informational', label: 'Overview & Deep Dive' };
  }

  return { mode: 'pitch', label: presentationType || 'Product Pitch' };
}

function formatSlideRange(start, end) {
  return start === end ? `Slide ${start}` : `Slides ${start} to ${end}`;
}

function buildStoryArcGuide(mode, count, topic = '') {
  const cleanTopic = (topic || '').trim();
  const lastContentSlide = count - 1;

  const startingSlide = `- Slide 1: Starting Title Slide (Presentation Title & Executive Description/Overview about the entire PPT, tag: "COVER")`;
  const closingSlide = `- Slide ${count}: Thank You Page (Dedicated closing page: genuine appreciation, Q&A invitation, and contact info. Do NOT repeat previous slide content, market problems, solutions, or roadmap milestones; no image needed, tag: "THANK YOU", layout: "title-only")`;

  if (mode === 'review') {
    const body =
      count === 3
        ? `- Slide 2: Completed Milestones, Quantitative Metrics & Key Risks`
        : count === 4
          ? `- Slide 2: Completed Milestones & Performance Highlights\n- Slide 3: Strategic Blockers, Risks & Mitigations`
          : `- Slide 2: Completed Milestones & Performance Highlights\n- ${formatSlideRange(3, count - 2)}: Deliverables Breakdown, Quantitative Metrics & Stakeholder Feedback\n- Slide ${lastContentSlide}: Strategic Blockers, Risks & Mitigations`;

    return `\nNarrative Arc (Review / QBR - ${count} slides):\n${startingSlide}\n${body}\n${closingSlide}`;
  }

  if (mode === 'case') {
    const body =
      count === 3
        ? `- Slide 2: User Research, Design Solution & Measurable Impact`
        : count === 4
          ? `- Slide 2: User Research, Problem Discovery & Design Approach\n- Slide 3: Quantitative Impact, Adoption Metrics & Key Learnings`
          : `- Slide 2: User Research, Empathy Mapping & Problem Discovery\n- ${formatSlideRange(3, count - 2)}: Persona Definition, Wireframes, Iterative Design & Usability Benchmarks\n- Slide ${lastContentSlide}: Quantitative Impact, Adoption Metrics & Key Learnings`;

    return `\nNarrative Arc (UX Case Study - ${count} slides):\n${startingSlide}\n${body}\n${closingSlide}`;
  }

  if (mode === 'tech') {
    const body =
      count === 3
        ? `- Slide 2: System Architecture, Tech Stack & Key Benchmarks`
        : count === 4
          ? `- Slide 2: High-Level System Architecture & Technology Stack\n- Slide 3: Performance Benchmarks, Scalability & Engineering Milestones`
          : `- Slide 2: High-Level System Architecture & Technology Stack\n- ${formatSlideRange(3, count - 2)}: Component Breakdown, API & Data Flow, Reliability & Scalability\n- Slide ${lastContentSlide}: Performance Benchmarks & Engineering Milestones`;

    return `\nNarrative Arc (Technical Demo / Architecture - ${count} slides):\n${startingSlide}\n${body}\n${closingSlide}`;
  }

  if (mode === 'informational') {
    const body =
      count === 3
        ? `- Slide 2: Core Explanation, Origins & Standout Real-World Examples for "${cleanTopic}"`
        : `- Slide 2: Foundational Background, Origins & Context of "${cleanTopic}"\n- ${formatSlideRange(3, lastContentSlide)}: The Core Subjects, Famous Works, Key Entities & Deep-Dive Categories explicitly requested in "${cleanTopic}". Dedicate focused explanations to 3-4 standout real-world examples per slide rather than shallow name-dropping.`;

    return `\nNarrative Arc (Topic Deep Dive & Showcase - ${count} slides):\n${startingSlide}\n${body}\n${closingSlide}`;
  }

  const body =
    count === 3
      ? `- Slide 2: The Problem, Integrated Solution & Strategic Value`
      : count === 4
        ? `- Slide 2: The Core Problem & Market Inefficiencies\n- Slide 3: The Integrated Solution, Value Proposition & Roadmap`
        : count === 5
          ? `- Slide 2: The Core Problem & Market Inefficiencies\n- Slide 3: The Integrated Solution & Value Proposition\n- Slide 4: Traction, Business Model & Strategic Execution Roadmap`
          : `- Slide 2: The Core Problem & Market Inefficiencies\n- Slide 3: The Integrated Solution & Value Proposition\n- ${formatSlideRange(4, count - 2)}: Product Capabilities, Market Traction & Business Model\n- Slide ${lastContentSlide}: Strategic Execution Roadmap & Milestones`;

  return `\nNarrative Arc (Product Pitch - ${count} slides):\n${startingSlide}\n${body}\n${closingSlide}`;
}

function getTagSuggestions(mode) {
  switch (mode) {
    case 'informational':
      return '(e.g., COVER, BACKGROUND, SPOTLIGHT, MASTERPIECES, IMPACT, LEGACY, THANK YOU)';
    case 'tech':
      return '(e.g., COVER, ARCHITECTURE, DATA FLOW, SCALABILITY, BENCHMARKS, THANK YOU)';
    case 'case':
      return '(e.g., COVER, RESEARCH, DISCOVERY, DESIGN, IMPACT, LEARNINGS, THANK YOU)';
    case 'review':
      return '(e.g., COVER, MILESTONES, DELIVERABLES, METRICS, RISKS, THANK YOU)';
    default:
      return '(e.g., COVER, PROBLEM, SOLUTION, ARCHITECTURE, METRICS, TRACTION, ROADMAP, THANK YOU)';
  }
}

function enforceExactSlideCount(slides, fallbackSlides, totalSlides) {
  const isThankYou = (s) => (s?.tag || '').toUpperCase().includes('THANK');

  let finalSlides = [...slides];

  if (finalSlides.length > totalSlides) {
    const lastSlide = finalSlides[finalSlides.length - 1];
    const closing = isThankYou(lastSlide)
      ? lastSlide
      : fallbackSlides[fallbackSlides.length - 1];
    finalSlides = [...finalSlides.slice(0, totalSlides - 1), closing];
  } else if (finalSlides.length < totalSlides) {
    const missingCount = totalSlides - finalSlides.length;
    const hasClosingAtEnd = isThankYou(finalSlides[finalSlides.length - 1]);

    if (hasClosingAtEnd) {
      const closing = finalSlides.pop();
      const fillerStart = Math.max(1, finalSlides.length);
      const fillers = fallbackSlides.slice(fillerStart, fillerStart + missingCount);
      finalSlides = [...finalSlides, ...fillers, closing].slice(0, totalSlides);
    } else {
      const fillers = fallbackSlides.slice(finalSlides.length, totalSlides);
      finalSlides = [...finalSlides, ...fillers].slice(0, totalSlides);
    }
  }

  return finalSlides.slice(0, totalSlides).map((slide, idx) => ({ ...slide, id: idx + 1 }));
}

export async function generateDeckWithLangChain({
  topic,
  presentationType = 'pitch',
  slideCount = 6,
  layout = 'auto',
  theme = 'auto',
  frames = [],
  useFrameNames = false,
}) {
  const cleanTopic = (topic || 'Modern Digital Product').trim();
  const totalSlides = Math.max(3, Math.min(parseInt(slideCount, 10) || 6, 8));
  const lastContentSlide = totalSlides - 1;
  const contentRangeLabel = formatSlideRange(2, lastContentSlide);

  let frameNamesPrompt = '';
  if (Array.isArray(frames) && frames.length > 0) {
    const maxContentFrames = Math.min(frames.length, totalSlides - 2);
    const frameDetails = frames.slice(0, maxContentFrames).map((f, idx) => {
      const rawName = (f.displayName || f.name || '').trim();
      const isGeneric = !rawName || /^(image|img|rectangle|rect|frame|group|grp|vector|layer|screen|untitled)(\s*[-_]?\s*\d+)?$/i.test(rawName);

      const textContext = f.visionContext
        ? ` [Visual Screen Analysis: "${f.visionContext}"]`
        : f.textSnippet
        ? ` [UI Text & Copy: "${f.textSnippet}"]`
        : ' [Visual Design Mockup Screen: Focus on visual hierarchy, UX layout, and user interactions]';

      if (!isGeneric) {
        return `- Slide ${idx + 2}: Dedicate to Figma screen "${rawName}". Feature this screen in the narrative and use "${rawName}" or a punchy headline reflecting it as the slide title${textContext}.`;
      } else {
        return `- Slide ${idx + 2}: Feature and analyze the design and workflow of this UI screen${textContext}. CRITICAL TITLE RULE: The canvas layer has a generic placeholder name ("${rawName || 'image'}"). You MUST NEVER use "${rawName || 'image'}" as the slide title or in imagePrompt! Instead, generate a professional, action-oriented executive headline based on the deck narrative (e.g., "Fragmented Toolchain Challenges", "Unified Design Canvas", "Core Feature Ecosystem").`;
      }
    }).join('\n');

    frameNamesPrompt = `
- FIGMA CANVAS INPUT FRAMES:
The user selected the following Figma screens directly from their canvas for this presentation:
${frameDetails}
You MUST dedicate Slide 2 through Slide ${maxContentFrames + 1} to these specific Figma screens in order, analyzing their UI elements, user experience, and value proposition.`;
  }

  const { mode, label: resolvedTypeLabel } = resolvePresentationMode(presentationType, cleanTopic);
  const storyGuide = buildStoryArcGuide(mode, totalSlides, cleanTopic);

  const isAutoLayout = !layout || layout === 'auto' || layout === 'modern';
  const isTextColumnLayout = layout === 'two-column' || layout === 'three-column';

  const layoutGuidance = isAutoLayout
    ? `- Preferred Layout: "auto". Intelligently vary the wireframe layout across slides—NEVER use the exact same layout on two consecutive content slides. For Slide 1 (Cover), choose "title-image", "image-right", "image-left", or "title-only". For content slides (${contentRangeLabel}), mix image-enabled layouts ("image-left", "image-right") with structured layouts ("two-column", "three-column", "process", "comparison") so at least half of content slides include an image. Slide ${totalSlides} (Thank You) MUST strictly be "title-only" with no image.`
    : `- Preferred Layout: "${layout}". Assign "layout": "${layout}" to content slides and Slide 1 (unless Slide 1 is better served as "title-image" or "title-only"). Slide ${totalSlides} (Thank You) MUST strictly be "title-only" with no image.`;

  const systemPrompt = `You are an elite presentation designer, brand strategist, and executive consultant.
Your job is to generate a structured, highly dynamic presentation slide deck.

Deck Specifications:
- Exact Slide Count: Exactly ${totalSlides} slides. You MUST strictly generate an array of EXACTLY ${totalSlides} slide objects in the "slides" property. Do NOT stop early or truncate the array.
- Slide 1 (Starting Title Slide): Starting Title Page. MUST have "tag": "COVER", "title": clear punchy headline, "subtitle": compelling tagline, "description": rich executive overview (80-120 words) explaining the scope, context, and goals of the entire presentation. Set "points" to [] (or 2-3 short topic preview keywords—NEVER put "Q&A Session" or "Get in Touch" on Slide 1).
- ${contentRangeLabel} (Core Narrative): In-depth content slides directly addressing the user's requested topic: "${cleanTopic}".
  CRITICAL TOPIC FIDELITY & FACTUALITY RULE:
  You MUST faithfully fulfill the user's specific request. Name real-world examples, works, historical milestones, and concrete explanations, and double-check dates/decades for factual accuracy. NEVER invent a fictional tech startup, SaaS platform, B2B software, or fake investor metrics unless the user explicitly requested a business pitch deck!
- Slide ${totalSlides} (Closing Slide): Dedicated Thank You Page. MUST have "tag": "THANK YOU", "layout": "title-only", "title": "Thank You" or "Thank You for Your Time", "subtitle": warm appreciation & collaborative parting thought (e.g. "We appreciate your time and look forward to continuing the conversation."), "description": "Open for Questions & Discussion\\n\\ncontact@example.com • www.example.com", "points": ["Q&A & Discussion", "Contact Team", "Next Steps"], "needsImage": false, "imagePrompt": "".
CRITICAL RULE FOR THANK YOU SLIDE: Do NOT copy, repeat, or summarize previous slide content on the Thank You slide. It is strictly for closing appreciation, contact details, and Q&A.
- Topic: "${cleanTopic}"
- Presentation Type: "${resolvedTypeLabel}"
- Theme: "${theme}"
${layoutGuidance}
${storyGuide}${frameNamesPrompt}

Slide Design Heuristics:
- "tag": Section category tag ${getTagSuggestions(mode)}.
- "title": Action-oriented headline, maximum 6 words. Avoid generic numbers like "Slide 3" and generic canvas layer names like "image 11".
- "subtitle": 1 punchy summary sentence (8-14 words).
- "description": 2 distinct paragraphs separated by "\\n\\n" (80-120 words total) packed with concrete specifics rather than vague filler. On Slide 1, summarize the deck's scope and goals.
- "content": { "type": "bullets" | "stats" | "steps" | "quote", "items": ["Short Highlight 1", "Short Highlight 2", "Short Highlight 3"] }. Keep "content.items" to concise scannable phrases (3-7 words each) for visual cards/callouts—do NOT copy-paste the full sentences from "points".
- "points": For content slides (${contentRangeLabel}), provide exactly 3 detailed takeaway bullets formatted as "Bold Title: Concrete explanation and impact". For Slide 1 (Cover), use [] or 2-3 short topic tags. For Slide ${totalSlides} (Thank You), use ["Q&A & Discussion", "Contact Team", "Next Steps"].
- "layout": Wireframe layout for each slide:
  ${isAutoLayout ? `["title-only", "title-image", "two-column", "image-left", "image-right", "three-column", "list", "quote", "process", "comparison"]. Slide 1 should use "title-image" or "title-only"; Slide ${totalSlides} MUST strictly be "title-only".` : `Strictly "${layout}" for content slides and Slide 1 (unless Slide 1 uses a title layout), and "title-only" for Slide ${totalSlides}.`}
- "visual": Recommended visual archetype keyword:
  ["ui-card", "mountain", "cubes", "waves", "workspace", "architecture"].
- "needsImage": ${isTextColumnLayout ? 'false (multi-column text/comparison layouts do not use images).' : `true if the layout uses an image ("title-image", "image-left", "image-right"); strictly false for Slide ${totalSlides} (Thank You) and text-column layouts ("two-column", "three-column", "title-only").`}
- "imagePrompt": ${isTextColumnLayout ? '"" (leave empty string because multi-column text layouts do not use images).' : 'Leave "" when needsImage is false. When needsImage is true, write a vivid visual art direction prompt describing original, copyright-safe atmospheric scenes, art styles, lighting, and composition (avoid naming trademarked characters or cluttered multi-character collages).'}`;

  const userPrompt =
    mode === 'informational'
      ? `Create a complete ${totalSlides}-slide presentation thoroughly covering, explaining, and showcasing:\n"${cleanTopic}"\nTheme: ${theme}`
      : `Create a complete ${totalSlides}-slide ${resolvedTypeLabel} presentation about:\n"${cleanTopic}"\nTheme: ${theme}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  console.log(`\n======================================================`);
  console.log(`[FrameSlideDeckGenerator] >>> PROMPT SENT TO AI <<<`);
  console.log(`[Topic]: "${cleanTopic}"`);
  console.log(
    `[Presentation Type]: "${resolvedTypeLabel}" (raw: "${presentationType}") | [Slide Count]: ${totalSlides} | [Layout]: "${layout}" | [Theme]: "${theme}"`
  );
  console.log(`--- [SYSTEM PROMPT] ---\n${systemPrompt}\n`);
  console.log(`--- [USER PROMPT] ---\n${userPrompt}`);
  console.log(`======================================================\n`);

  const fallbackDeck = {
    presentationType: resolvedTypeLabel,
    theme,
    slideCount: totalSlides,
    slides: generateFallbackSlides({
      topic: cleanTopic,
      presentationType: resolvedTypeLabel,
      totalSlides,
      theme,
      layout,
      frames,
      useFrameNames,
    }),
  };

  try {
    console.log(
      `[FrameAIService] Generating ${totalSlides} slides via Multi-Tier AI Cascade (OpenRouter -> Groq -> NVIDIA -> Gemini)...`
    );

    const result = await invokeMultiProviderAi(
      PresentationBlueprintSchema,
      messages,
      'FrameSlideDeckGenerator',
      fallbackDeck
    );

    console.log(`\n======================================================`);
    console.log(`[FrameSlideDeckGenerator] <<< RESPONSE GENERATED BY AI >>>`);
    console.log(JSON.stringify(result, null, 2));
    console.log(`======================================================\n`);

    if (result && Array.isArray(result.slides) && result.slides.length > 0) {
      if (result.slides.length !== totalSlides) {
        console.warn(
          `[FrameAIService] LLM produced ${result.slides.length} slides, but ${totalSlides} were requested. Adjusting while preserving Cover & Thank You...`
        );
      }

      const finalSlides = enforceExactSlideCount(result.slides, fallbackDeck.slides, totalSlides);
      console.log(`[FrameAIService] Successfully produced ${finalSlides.length} slides.`);
      return finalSlides;
    }
  } catch (err) {
    console.warn('[FrameAIService] Multi-Tier AI invocation failed, using fallback templates:', err.message);
  }

  return fallbackDeck.slides;
}

export async function generateImagesForSlides(normalizedSlides, theme = 'auto') {
  if (!Array.isArray(normalizedSlides) || normalizedSlides.length === 0) {
    return normalizedSlides;
  }

  const TEXT_ONLY_LAYOUTS = new Set(['title-only', 'two-column', 'three-column']);

  const imageTasks = normalizedSlides.map(async (slide, idx) => {
    const prompt = (slide.imagePrompt || '').trim();
    const isThankYou = (slide.tag || '').toUpperCase().includes('THANK');
    const shouldSkip =
      !prompt ||
      slide.needsImage === false ||
      isThankYou ||
      TEXT_ONLY_LAYOUTS.has(slide.layout);

    if (shouldSkip) {
      return { idx, imageUrl: '', fallbackImageUrl: '' };
    }

    // Preserve canvas frame screenshot
    if (slide.imageUrl && slide.imageUrl.startsWith('data:')) {
      return { idx, imageUrl: slide.imageUrl, fallbackImageUrl: slide.fallbackImageUrl || '' };
    }

    const fallbackImageUrl = buildPollinationsUrl({ prompt, theme, seed: idx });

    try {
      console.log(
        `[FrameAIService] [Image ${idx + 1}/${normalizedSlides.length}] Generating image for: "${prompt.substring(0, 50)}..."`
      );
      const result = await generateImageWithRecraft({ prompt, theme, timeoutMs: 10000 });

      if (result && result.buffer && result.buffer.length > 0) {
        const base64 = result.buffer.toString('base64');
        const imageUrl = `data:${result.contentType};base64,${base64}`;
        console.log(
          `[FrameAIService] [Image ${idx + 1}] ✅ Recraft generated (${result.buffer.length} bytes)`
        );
        return { idx, imageUrl, fallbackImageUrl };
      }
    } catch (err) {
      console.warn(
        `[FrameAIService] [Image ${idx + 1}] Recraft failed: ${err.message}. Using Pollinations fallback.`
      );
    }

    return { idx, imageUrl: fallbackImageUrl, fallbackImageUrl };
  });

  const results = await Promise.allSettled(imageTasks);

  const enrichedSlides = [...normalizedSlides];
  let generatedCount = 0;

  for (const settled of results) {
    if (settled.status === 'fulfilled' && settled.value?.imageUrl) {
      const { idx, imageUrl, fallbackImageUrl } = settled.value;
      generatedCount++;
      enrichedSlides[idx] = {
        ...enrichedSlides[idx],
        imageUrl,
        fallbackImageUrl,
      };
    }
  }

  console.log(
    `[FrameAIService] Image generation complete. ${generatedCount}/${normalizedSlides.length} slides have images.`
  );
  return enrichedSlides;
}
