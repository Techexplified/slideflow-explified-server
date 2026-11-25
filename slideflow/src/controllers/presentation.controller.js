/**
 * Presentation Controller: Handles slide deck generation and document parsing (DOCX, PDF, TXT).
 *
 * Workflow (single POST request):
 *   1. Parse document if provided (DOCX / PDF / TXT → extracted & compressed text)
 *   2. LLM generates full PresentationBlueprint (titles, content, layouts, imagePrompts)
 *      The LLM decides whether each slide needs an image via needsImage / imagePrompt fields
 *   3. normalizeSlideDeck() validates and enriches each slide object
 *   4. generateImagesForSlides() runs Recraft V4.1 in PARALLEL for all slides with imagePrompts
 *      Images are embedded as base64 data URIs — no second trip from the browser needed
 *   5. Final enriched slides returned in one JSON response
 */

import { generateDeckWithLangChain, generateImagesForSlides } from '../services/ai.service.js';
import { normalizeSlideDeck } from '../services/slide.service.js';
import { parseDocumentPayload } from '../services/document.service.js';

export async function parseDocument(req, res, next) {
  try {
    const { base64, mimeType, filename } = req.body;

    if (!base64) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field "base64"',
      });
    }

    console.log(`[PresentationController] Parsing document: "${filename || 'unnamed'}"`);
    const result = await parseDocumentPayload({ base64, mimeType, filename });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('[PresentationController] Document parse error:', error.message);
    next(error);
  }
}

export async function generatePresentation(req, res, next) {
  try {
    const {
      topic,
      description,
      prompt,
      document,
      presentationType = '',
      slideCount,
      frameCount,
      layout = 'auto',
      theme = 'auto',
      v2Features = {},
      useFrameNames = false,
      frames = [],
    } = req.body;

    console.log('======================================================');
    console.log('[PresentationController] 📥 INPUT RECEIVED:');
    console.log(JSON.stringify({
      topic,
      description,
      prompt,
      presentationType,
      slideCount,
      frameCount,
      layout,
      theme,
      hasDocument: Boolean(document),
      framesCount: frames?.length || 0,
    }, null, 2));

    // If a document was provided directly in generate payload, extract its text
    let documentText = '';
    if (document && document.base64) {
      try {
        const docResult = await parseDocumentPayload(document);
        documentText = docResult.text;
      } catch (docErr) {
        console.warn('[PresentationController] Could not parse inline document:', docErr.message);
      }
    }

    // Resolve unified topic/prompt
    let resolvedTopic =
      (topic && topic !== 'Modern Digital Product' && topic !== 'Product Design Showcase & Feature Walkthrough' ? topic : '') ||
      (description && description !== 'Modern Digital Product' ? description : '') ||
      prompt ||
      documentText.substring(0, 1500);

    if (!resolvedTopic && Array.isArray(frames) && frames.length > 0) {
      const detectedInfo = frames.map(f => f.detectedBrand || f.detectedHeadline).filter(Boolean);
      const frameNames = frames
        .map((f) => f.displayName || f.name)
        .filter((n) => Boolean(n) && !/^image(\s*\d+)?$/i.test(n) && !/^rectangle(\s*\d+)?$/i.test(n));

      if (detectedInfo.length > 0) {
        resolvedTopic = `${detectedInfo.slice(0, 2).join(' - ')}: Product Showcase & Design Walkthrough`;
      } else if (frameNames.length > 0) {
        resolvedTopic = `${frameNames.join(', ')}: Product Showcase & Design Walkthrough`;
      } else {
        resolvedTopic = 'Product Design Showcase & Feature Walkthrough';
      }
    }

    if (!resolvedTopic) {
      resolvedTopic = 'Product Design Showcase & Feature Walkthrough';
    }

    const shouldUseFrameNames =
      useFrameNames !== undefined
        ? Boolean(useFrameNames)
        : Array.isArray(frames) && frames.length > 0;

    const rawCount = slideCount || frameCount || 6;
    const resolvedCount = Math.max(3, Math.min(parseInt(rawCount, 10) || 6, 20));

    console.log(`[PresentationController] Generating ${resolvedCount} slides for: "${resolvedTopic.substring(0, 60)}..."`);

    // 1. Generate slide blueprint via LLM (titles, content, layouts, imagePrompts)
    const rawSlides = await generateDeckWithLangChain({
      topic: resolvedTopic,
      presentationType,
      slideCount: resolvedCount,
      layout,
      theme,
      frames: [],
      useFrameNames: false,
    });

    // 2. Normalize and validate slides
    const normalizedSlides = normalizeSlideDeck(rawSlides, {
      theme,
      v2Features,
      frames: [],
    });

    // 3. Eagerly generate images on the backend in parallel.
    //    Each slide with a non-empty imagePrompt gets a Recraft image fetched
    //    server-side. The result is a base64 data URI embedded directly in
    //    imageUrl — the browser renders it without any additional API calls.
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

    // 4. Return the complete, enriched deck in one response
    const outputPayload = {
      success: true,
      presentationType,
      theme,
      layout,
      totalSlides: finalSlides.length,
      slides: finalSlides,
      result: {
        slides: finalSlides,
      },
    };

    console.log('======================================================');
    console.log(`[PresentationController] 📤 OUTPUT GENERATED (${outputPayload.totalSlides} slides):`);
    console.log(JSON.stringify(outputPayload, (key, value) => {
      if (key === 'imageBytes' && Array.isArray(value)) {
        return `[Binary Image Data: ${value.length} bytes]`;
      }
      if ((key === 'imageUrl' || key === 'base64' || key === 'imageBytes') && typeof value === 'string' && value.length > 80) {
        return value.substring(0, 40) + `... [${value.length} chars]`;
      }
      return value;
    }, 2));
    console.log('======================================================');

    return res.status(200).json(outputPayload);
  } catch (error) {
    console.error('[PresentationController] Error:', error);
    next(error);
  }
}

