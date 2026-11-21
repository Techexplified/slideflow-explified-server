/**
 * AI Service: Dynamic slide generation using Zod schemas, adaptive story arcs,
 * and resilient multi-tier LLM fallback orchestration (OpenRouter -> Groq -> NVIDIA -> Gemini).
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

/**
 * Builds dynamic narrative arcs scaled to any presentation type and slide count
 */
function buildStoryArcGuide(presentationType, count) {
  const normType = (presentationType || 'pitch').toLowerCase();

  if (normType.includes('review') || normType.includes('client') || normType.includes('qbr')) {
    return `
Narrative Arc (Review / QBR - ${count} slides):
- Slide 1: Cover (Executive Overview & Quarter Review)
- Slide 2: Completed Milestones & Highlights
- Intermediate Slides: Deep dive on deliverables, performance indicators, and user feedback
- Slide ${count - 1}: Blockers, Risks & Mitigations
- Slide ${count}: Next Cycle Roadmap & Alignment CTA`;
  }

  if (normType.includes('case') || normType.includes('study')) {
    return `
Narrative Arc (UX Case Study - ${count} slides):
- Slide 1: Cover (Project Scope & Problem Statement)
- Slide 2: User Research & Empathy Mapping
- Intermediate Slides: Persona Definition, Wireframes, Iterative Design, Usability Testing
- Slide ${count - 1}: Quantitative Impact & Adoption Metrics
- Slide ${count}: Key Learnings & Next Steps`;
  }

  if (normType.includes('tech') || normType.includes('demo')) {
    return `
Narrative Arc (Technical Demo / Architecture - ${count} slides):
- Slide 1: Cover (System Overview & Technical Mission)
- Slide 2: High-Level Architecture & Tech Stack
- Intermediate Slides: Component Breakdown, API & Data Flow, Security/Scalability
- Slide ${count - 1}: Benchmarks & Performance Metrics
- Slide ${count}: Developer Onboarding & Next Steps`;
  }

  // Default: Product Pitch Deck
  return `
Narrative Arc (Product Pitch - ${count} slides):
- Slide 1: Cover (Punchy Headline & Subtitle Hook)
- Slide 2: The Core Problem & Market Inefficiencies
- Slide 3: The Integrated Solution & Value Proposition
- Intermediate Slides (if count > 4): Product Features, Traction Metrics, Business Model
- Slide ${count - 1}: Execution Roadmap & Milestones
- Slide ${count}: Closing Thank You & Investor/Partner CTA`;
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
  const cleanTopic = topic || 'Modern Digital Product';
  const totalSlides = Math.max(3, Math.min(parseInt(slideCount, 10) || 6, 20));

  let frameNamesPrompt = '';
  if (useFrameNames && Array.isArray(frames) && frames.length > 0) {
    const selectedNames = frames
      .slice(0, totalSlides - 2)
      .map((f, idx) => `Slide ${idx + 2}: "${f.name}"`)
      .join(', ');
    frameNamesPrompt = `\n- REQUIREMENT: Use these Figma frame names as titles for the content slides: ${selectedNames}.`;
  }

  const storyGuide = buildStoryArcGuide(presentationType, totalSlides);

  const isAutoLayout = !layout || layout === 'auto' || layout === 'modern';
  const isTextColumnLayout = layout === 'two-column' || layout === 'three-column';

  const layoutGuidance = isAutoLayout
    ? '- Preferred Layout: "auto". Intelligently decide and vary the best wireframe layout for each individual slide to maximize narrative impact and visual rhythm (e.g., Cover -> "title-only", Problem -> "two-column", Solution/Hero -> "title-image" or "image-right", Features -> "three-column", Roadmap -> "process", Conclusion -> "title-only").'
    : `- Preferred Layout: "${layout}". MANDATORY: The user explicitly selected "${layout}". You MUST assign "layout": "${layout}" to ALL content slides (Slide 1 Cover remains "title-only"). Do NOT assign "image-left", "image-right", or any other layout to content slides.`;

  const systemPrompt = `You are an elite presentation designer, brand strategist, and executive consultant.
Your job is to generate a structured, highly dynamic presentation slide deck.

Deck Specifications:
- Exact Slide Count: Exactly ${totalSlides} slides. You MUST strictly generate an array of EXACTLY ${totalSlides} slide objects in the "slides" property. Do NOT stop early or truncate the array.
- Topic: "${cleanTopic}"
- Presentation Type: "${presentationType}"
- Theme: "${theme}"
${layoutGuidance}
${storyGuide}
${frameNamesPrompt}
                                                                                                                                                                                         
Slide Design Heuristics:
- "tag": Section category tag (e.g., COVER, PROBLEM, SOLUTION, ARCHITECTURE, METRICS, TRACTION, ROADMAP, THANK YOU).
- "title": Action-oriented headline, maximum 6 words. Avoid generic numbers like "Slide 3".
- "subtitle": 1 punchy summary sentence (12-18 words).
- "description": 2 short distinct paragraphs separated by "\\n\\n" (80-120 words total).
- "points": Exactly 3 rich takeaway bullet points. Format each item as "Bold Title: Concrete explanation and impact" (e.g., "Integration Bottlenecks: Legacy middleware delays deployment cycles by 3x."). Never use 1 or 2 word fragments.
- "layout": Recommend the wireframe layout for each slide:
  ${isAutoLayout ? '["title-only", "title-image", "two-column", "image-left", "image-right", "three-column", "list", "quote", "process", "comparison"].' : `Strictly "${layout}" for all content slides, and "title-only" for Slide 1 Cover.`}
- "visual": Recommended visual archetype keyword:
  ["ui-card", "mountain", "cubes", "waves", "workspace", "architecture"].
- "content": { "type": "bullets" | "stats" | "steps" | "quote", "items": ["Item 1", "Item 2", "Item 3"] }.
- "needsImage": ${isTextColumnLayout ? 'false (multi-column text/comparison layouts do not use images).' : 'true if a visual/image meaningfully strengthens this slide (Cover, Hero, Solution, Features, Roadmap). false for text-heavy quote or pure-statistics slides that don\'t benefit from an image.'}
- "imagePrompt": ${isTextColumnLayout ? '"" (leave empty string because multi-column text layouts do not use images).' : `A vivid visual prompt tailored for AI image generation, enriched with "${theme}" theme styling (e.g., "dark mode glowing violet 3D glass render of an AI neural network"). Generate a high-quality visual prompt for slides that need images.`}`;

  const userPrompt = `Create a complete ${totalSlides}-slide ${presentationType} presentation about:
"${cleanTopic}"
Theme: ${theme}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  const fallbackDeck = {
    presentationType,
    theme,
    slideCount: totalSlides,
    slides: generateFallbackSlides({
      topic: cleanTopic,
      presentationType,
      totalSlides,
      theme,
      layout,
      frames,
      useFrameNames,
    }),
  };

  try {
    console.log(`[AIService] Generating ${totalSlides} slides via Multi-Tier AI Cascade (OpenRouter -> Groq -> NVIDIA -> Gemini)...`);

    const result = await invokeMultiProviderAi(
      PresentationBlueprintSchema,
      messages,
      'SlideDeckGenerator',
      fallbackDeck
    );

    if (result && Array.isArray(result.slides) && result.slides.length > 0) {
      let finalSlides = result.slides;

      // Ensure exact requested slide count is honored
      if (finalSlides.length < totalSlides) {
        console.warn(
          `[AIService] LLM produced ${finalSlides.length} slides, but ${totalSlides} were requested. Supplementing with narrative slides...`
        );
        const fillers = fallbackDeck.slides.slice(finalSlides.length, totalSlides);
        finalSlides = [...finalSlides, ...fillers];
      } else if (finalSlides.length > totalSlides) {
        finalSlides = finalSlides.slice(0, totalSlides);
      }

      console.log(`[AIService] Successfully produced ${finalSlides.length} slides.`);
      return finalSlides;
    }
  } catch (err) {
    console.warn('[AIService] Multi-Tier AI invocation failed, using fallback templates:', err.message);
  }

  return fallbackDeck.slides;
}

/**
 * Eagerly generates images for all slides with a non-empty imagePrompt.
 * Runs all Recraft API calls in parallel (Promise.allSettled) so the total
 * wait is bounded by the slowest single image, not sum of all images.
 *
 * @param {Array}  normalizedSlides - slides from normalizeSlideDeck()
 * @param {string} theme            - 'dark' | 'light' | 'minimal' | 'auto'
 * @returns {Promise<Array>} - same slides array with imageUrl pre-resolved
 */
export async function generateImagesForSlides(normalizedSlides, theme = 'auto') {
  if (!Array.isArray(normalizedSlides) || normalizedSlides.length === 0) {
    return normalizedSlides;
  }

  // Build a parallel task only for slides that need images
  const imageTasks = normalizedSlides.map(async (slide, idx) => {
    const prompt = (slide.imagePrompt || '').trim();

    // Skip slides with no prompt
    if (!prompt) {
      return { idx, imageUrl: '', fallbackImageUrl: '' };
    }

    // Build Tier 2 Pollinations fallback URL (always available, no API key needed)
    const fallbackImageUrl = buildPollinationsUrl({ prompt, theme, seed: idx });

    try {
      console.log(`[AIService] [Image ${idx + 1}/${normalizedSlides.length}] Generating image for: "${prompt.substring(0, 50)}..."`);
      const result = await generateImageWithRecraft({ prompt, theme, timeoutMs: 10000 });

      if (result && result.buffer && result.buffer.length > 0) {
        // Convert buffer to base64 data URI so the frontend can render it
        // without needing a second round-trip to the proxy endpoint
        const base64 = result.buffer.toString('base64');
        const imageUrl = `data:${result.contentType};base64,${base64}`;
        console.log(`[AIService] [Image ${idx + 1}] ✅ Recraft generated (${result.buffer.length} bytes)`);
        return { idx, imageUrl, fallbackImageUrl };
      }
    } catch (err) {
      console.warn(`[AIService] [Image ${idx + 1}] Recraft failed: ${err.message}. Using Pollinations fallback.`);
    }

    // Recraft unavailable → use Pollinations CDN URL as the imageUrl
    return { idx, imageUrl: fallbackImageUrl, fallbackImageUrl };
  });

  // Run all image tasks in parallel; never let one failure block others
  const results = await Promise.allSettled(imageTasks);

  // Merge resolved image URLs back into slides
  const enrichedSlides = [...normalizedSlides];
  for (const settled of results) {
    if (settled.status === 'fulfilled' && settled.value) {
      const { idx, imageUrl, fallbackImageUrl } = settled.value;
      if (imageUrl) {
        enrichedSlides[idx] = {
          ...enrichedSlides[idx],
          imageUrl,
          fallbackImageUrl,
        };
      }
    }
  }

  console.log(`[AIService] Image generation complete. ${results.filter(r => r.status === 'fulfilled' && r.value?.imageUrl).length}/${normalizedSlides.length} slides have images.`);
  return enrichedSlides;
}
