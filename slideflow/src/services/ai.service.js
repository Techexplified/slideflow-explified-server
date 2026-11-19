/**
 * AI Service: Dynamic slide generation using Zod schemas, adaptive story arcs,
 * and resilient multi-tier LLM fallback orchestration (OpenRouter -> Groq -> NVIDIA -> Gemini).
 */

import { z } from 'zod';
import { invokeMultiProviderAi } from './llm.js';
import { generateFallbackSlides } from '../templates/fallbackSlides.js';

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
  layout = 'modern',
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

  const systemPrompt = `You are an elite presentation designer, brand strategist, and executive consultant.
Your job is to generate a structured, highly dynamic presentation slide deck.

Deck Specifications:
- Exact Slide Count: ${totalSlides} slides (strictly generate ${totalSlides} objects in the "slides" array).
- Topic: "${cleanTopic}"
- Presentation Type: "${presentationType}"
- Theme: "${theme}"
- Preferred Layout: "${layout}"
${storyGuide}
${frameNamesPrompt}

Slide Design Heuristics:
- "tag": Section category tag (e.g., COVER, PROBLEM, SOLUTION, ARCHITECTURE, METRICS, TRACTION, ROADMAP, THANK YOU).
- "title": Action-oriented headline, maximum 6 words. Avoid generic numbers like "Slide 3".
- "subtitle": 1 punchy summary sentence (12-18 words).
- "description": 2 short distinct paragraphs separated by "\\n\\n" (80-120 words total).
- "points": Exactly 3 concise, bulleted key takeaways (6-12 words each).
- "layout": Recommend the best wireframe layout for each slide:
  ["title-only", "title-image", "two-column", "image-left", "image-right", "three-column", "list", "quote", "process", "comparison"].
- "visual": Recommended visual archetype keyword:
  ["ui-card", "mountain", "cubes", "waves", "workspace", "architecture"].
- "content": { "type": "bullets" | "stats" | "steps" | "quote", "items": ["Item 1", "Item 2", "Item 3"] }.
- "imagePrompt": Contextual visual prompt tailored to the "${theme}" theme. Generate non-empty prompts for visual slides; leave empty ("") for text-heavy or quote slides.`;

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
      console.log(`[AIService] Successfully produced ${result.slides.length} slides.`);
      return result.slides;
    }
  } catch (err) {
    console.warn('[AIService] Multi-Tier AI invocation failed, using fallback templates:', err.message);
  }

  return fallbackDeck.slides;
}
