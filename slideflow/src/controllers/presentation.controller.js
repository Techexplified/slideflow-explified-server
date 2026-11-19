/**
 * Presentation Controller: Handles slide deck generation and document parsing (DOCX, PDF, TXT).
 */

import { generateDeckWithLangChain } from '../services/ai.service.js';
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
      presentationType = 'pitch',
      slideCount,
      frameCount,
      layout = 'modern',
      theme = 'auto',
      v2Features = {},
      useFrameNames = false,
      frames = [],
    } = req.body;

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
    const resolvedTopic =
      topic ||
      description ||
      prompt ||
      documentText.substring(0, 1500) ||
      'Digital Product Innovation';

    const rawCount = slideCount || frameCount || 6;
    const resolvedCount = Math.max(3, Math.min(parseInt(rawCount, 10) || 6, 20));

    console.log(`[PresentationController] Generating ${resolvedCount} slides for: "${resolvedTopic.substring(0, 60)}..."`);

    // 1. Generate slides via LangChain with Gemini models
    const rawSlides = await generateDeckWithLangChain({
      topic: resolvedTopic,
      presentationType,
      slideCount: resolvedCount,
      layout,
      theme,
      frames,
      useFrameNames,
    });

    // 2. Normalize and enrich slides
    const normalizedSlides = normalizeSlideDeck(rawSlides, {
      theme,
      v2Features,
    });

    // 3. Return structured payload compatible with v2 UI and Figma plugin canvas
    return res.status(200).json({
      success: true,
      presentationType,
      theme,
      layout,
      totalSlides: normalizedSlides.length,
      slides: normalizedSlides,
      result: {
        slides: normalizedSlides,
      },
    });
  } catch (error) {
    console.error('[PresentationController] Error:', error);
    next(error);
  }
}

