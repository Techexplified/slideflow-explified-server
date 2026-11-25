/**
 * Frame Presentation Controller: Dedicated handler for generating slide decks
 * directly from selected Figma canvas frames / screens / image mockups.
 *
 * Workflow:
 *   1. Accept selected Figma frames (metadata + base64 thumbnails/images)
 *   2. Run VLM Vision Analysis (NVIDIA Nemotron 3.5 Super VL -> OpenRouter -> Gemini)
 *      to extract brand, headline, CTA, and visual UX context from screenshots
 *   3. Synthesize an intelligent presentation topic & narrative arc
 *   4. Call Multi-Tier LLM cascade via generateDeckWithLangChain()
 *   5. Normalize slides & bind frame thumbnails to matching slide imageUrls
 *   6. Eagerly generate AI visuals for remaining slides (preserving frame images)
 *   7. Return the complete presentation blueprint to the Figma plugin
 */

import { generateDeckWithLangChain, generateImagesForSlides } from '../services/frameAi.service.js';
import { normalizeSlideDeck } from '../services/frameSlide.service.js';
import { analyzeFrameImage } from '../services/vision.service.js';

export async function generateFromFrames(req, res, next) {
  try {
    const {
      frames = [],
      topic,
      description,
      prompt,
      presentationType = 'pitch',
      slideCount,
      frameCount,
      layout = 'auto',
      theme = 'auto',
      v2Features = {},
      useFrameNames = true,
      useFrameText = true,
    } = req.body;

    if (!Array.isArray(frames) || frames.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No frames provided. Please select at least one frame on the Figma canvas.',
      });
    }

    console.log(`\n======================================================`);
    console.log(`[FramePresentationController] Received ${frames.length} frame(s) for presentation generation`);
    console.log(`======================================================`);

    // 1. VLM Vision Pre-Pass: Analyze each frame image/thumbnail to extract rich visual context
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      const imagePayload = frame.thumbnail || frame.image;

      if (imagePayload && typeof imagePayload === 'string' && (imagePayload.startsWith('data:') || imagePayload.startsWith('http'))) {
        console.log(`[FramePresentationController] 👁️ Analyzing frame ${i + 1}/${frames.length} ("${frame.displayName || frame.name}")...`);
        try {
          const vlmResult = await analyzeFrameImage(imagePayload);
          if (vlmResult && vlmResult.success && vlmResult.summary) {
            frame.visionContext = vlmResult.summary;
            if (vlmResult.headline) frame.detectedHeadline = vlmResult.headline;
            if (vlmResult.brand) frame.detectedBrand = vlmResult.brand;
            if (vlmResult.cta) frame.detectedCta = vlmResult.cta;

            // Enrich text snippet with visual context
            frame.textSnippet = frame.textSnippet
              ? `${frame.textSnippet} • [Visual: ${vlmResult.summary}]`
              : vlmResult.summary;

            console.log(`[FramePresentationController] ✅ VLM Extracted for "${frame.name}": Brand="${vlmResult.brand || 'N/A'}", Headline="${vlmResult.headline || 'N/A'}"`);
          }
        } catch (vlmErr) {
          console.warn(`[FramePresentationController] VLM analysis skipped for frame "${frame.name}":`, vlmErr.message);
        }
      }
    }

    // 2. Synthesize unified topic / prompt
    let resolvedTopic = (topic && topic !== 'Modern Digital Product' && topic !== 'Product Design Showcase & Feature Walkthrough' ? topic : '') ||
      (description && description !== 'Modern Digital Product' ? description : '') ||
      (prompt || '').trim();

    if (!resolvedTopic) {
      // Auto-synthesize from detected brand & headline or frame names
      const detectedBrands = frames
        .map(f => f.detectedBrand)
        .filter(b => Boolean(b) && !/unknown|n\/a|none/i.test(b));
      const detectedHeadlines = frames
        .map(f => f.detectedHeadline)
        .filter(h => Boolean(h) && !/unknown|n\/a|none visible|no textual|not visible/i.test(h));
      const validNames = frames
        .map(f => f.displayName || f.name)
        .filter(n => Boolean(n) && !/^image(\s*\d+)?$/i.test(n) && !/^rectangle(\s*\d+)?$/i.test(n));

      if (detectedHeadlines.length > 0) {
        const brandPrefix = detectedBrands.length > 0 ? `${detectedBrands[0]}: ` : '';
        resolvedTopic = `${brandPrefix}${detectedHeadlines[0]} - Showcase & Product Walkthrough`;
      } else if (validNames.length > 0) {
        resolvedTopic = `${validNames.join(', ')}: Product Showcase & Design Walkthrough`;
      } else {
        resolvedTopic = 'Product Showcase & UX Design Walkthrough';
      }
    }

    // 3. Resolve slide count (ensure enough slides to house the frames plus cover and thank you)
    const rawCount = slideCount || frameCount || Math.max(4, frames.length + 2);
    const resolvedCount = Math.max(3, Math.min(parseInt(rawCount, 10) || 6, 20));

    console.log(`[FramePresentationController] Generating ${resolvedCount} slides for synthesized topic: "${resolvedTopic}"`);

    // 4. Generate presentation blueprint using LangChain / LLM cascade
    const rawSlides = await generateDeckWithLangChain({
      topic: resolvedTopic,
      presentationType,
      slideCount: resolvedCount,
      layout,
      theme,
      frames,
      useFrameNames: Boolean(useFrameNames),
    });

    // 5. Normalize and validate slides, attaching frame thumbnails directly to matching slides
    const normalizedSlides = normalizeSlideDeck(rawSlides, {
      theme,
      v2Features,
      frames,
    });

    // 6. Eagerly generate images for remaining non-frame slides that need visuals
    const autoVisuals = v2Features.autoVisuals !== false;
    const slidesWithImages = autoVisuals
      ? await generateImagesForSlides(normalizedSlides, theme)
      : normalizedSlides;

    // Ensure Thank You slides contain no bullet points and Quote slides omit category/title/subtitle/description
    const finalSlides = slidesWithImages.map((s, idx) => {
      const isThankYou =
        (s.tag && s.tag.toUpperCase() === 'THANK YOU') ||
        s.layoutId === 'closing-thanks' ||
        /thank\s*you/i.test(s.title || '') ||
        idx === slidesWithImages.length - 1;
      if (isThankYou) {
        return {
          ...s,
          points: [],
          content: { type: 'text', items: [] },
          cards: [],
          columns: [],
          sections: [],
        };
      }
      const isQuote = s.layout === 'quote' || s.layoutId === 'quote-highlight';
      if (isQuote) {
        const cleanQuote =
          (s.quote || '').trim() ||
          (s.content?.type === 'quote' && Array.isArray(s.content.items) ? s.content.items[0] : '') ||
          s.subtitle ||
          s.description ||
          s.title ||
          '';
        return {
          ...s,
          layout: 'quote',
          tag: '',
          title: '',
          subtitle: '',
          description: '',
          body: '',
          points: [],
          content: { type: 'quote', items: cleanQuote ? [cleanQuote] : [] },
          cards: [],
          columns: [],
          sections: [],
          quote: cleanQuote,
          author: s.author || '',
          authorRole: s.authorRole || '',
        };
      }
      return s;
    });

    console.log(`[FramePresentationController] ✅ Generation from frames successful (${finalSlides.length} slides produced)\n`);

    // 7. Return complete slide deck
    return res.status(200).json({
      success: true,
      presentationType,
      theme,
      layout,
      totalSlides: finalSlides.length,
      slides: finalSlides,
      result: {
        slides: finalSlides,
      },
    });
  } catch (error) {
    console.error('[FramePresentationController] Error:', error);
    next(error);
  }
}
