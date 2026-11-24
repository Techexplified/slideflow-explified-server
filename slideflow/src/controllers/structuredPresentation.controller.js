/**
 * structuredPresentation.controller.js
 *
 * Isolated controller for the AI-Powered Structured PPT Generation Workflow.
 * Coordinates the 7-step pipeline:
 *   1. Understand user input & requirements
 *   2. Presentation Planning (LLM-based planner)
 *   3. Template-aware layout selection
 *   4. Structured slide content generation (adhering to ppt.json)
 *   5. Visual decision engine (none | image | chart | diagram)
 *   6. Targeted image generation (parallel Recraft only for image slides)
 *   7. Schema validation & assembly
 *
 * Completely isolated from legacy presentation.controller.js and framePresentation.controller.js.
 */

import { parseDocumentPayload } from '../services/document.service.js';
import { planPresentation } from '../engine/presentationPlanner.js';
import { generateSlideContent } from '../engine/slideContentGenerator.js';
import { processImagePipeline } from '../engine/imagePipeline.js';
import { assemblePresentationDeck } from '../engine/presentationAssembler.js';

export async function generateStructuredPresentation(req, res, next) {
  try {
    const {
      topic,
      description,
      prompt,
      document,
      templateId = null,
      presentationType = 'pitch',
      slideCount,
      theme = 'auto',
      instructions = '',
      extraInstructions = '',
      deckFramePreset = null,
      v2Features = {},
      inputSource = 'prompt',
    } = req.body;

    const isTemplateSource = inputSource === 'template';

    // Normalize template ID: only use selected template when inputSource === 'template'
    let resolvedTemplateId = 'default';
    if (isTemplateSource) {
      const selectedTpl = (templateId || presentationType || '').toLowerCase();
      if (selectedTpl.includes('case')) {
        resolvedTemplateId = 'clinical-case-study';
      } else if (selectedTpl.includes('client') || selectedTpl.includes('review')) {
        resolvedTemplateId = 'client-review';
      } else {
        resolvedTemplateId = 'freesia-pitch-deck';
      }
    }

    console.log('======================================================');
    console.log('[StructuredPresentationController] 📥 INPUT RECEIVED:');
    console.log(JSON.stringify({
      inputSource,
      templateId: templateId || null,
      resolvedTemplateId,
      isTemplatePresentation: isTemplateSource,
      theme,
      slideCount: slideCount || 'auto',
      topic: topic || null,
      description: description || null,
      prompt: prompt || null,
      instructions: instructions || null,
      extraInstructions: extraInstructions || null,
      deckFramePreset: deckFramePreset || null,
      document: document ? {
        filename: document.filename || document.name || 'document',
        type: document.type || null,
        mimeType: document.mimeType || null,
        textLength: document.text ? document.text.length : 0,
        textPreview: document.text ? document.text.substring(0, 150) + '...' : null,
        hasBase64: Boolean(document.base64),
      } : null,
    }, null, 2));

    // Step 1: Ingest and resolve document/topic
    let documentText = '';
    if (document) {
      if (typeof document.text === 'string' && document.text.trim()) {
        documentText = document.text.trim();
        console.log(`[StructuredPresentationController] Using extracted document text (${documentText.split(/\s+/).filter(Boolean).length} words)...`);
      } else if (document.base64) {
        try {
          console.log(`[StructuredPresentationController] Parsing attached document "${document.filename || document.name || 'document'}"...`);
          const docResult = await parseDocumentPayload(document);
          documentText = docResult.text || '';
        } catch (docErr) {
          console.warn('[StructuredPresentationController] Could not parse inline document:', docErr.message);
        }
      }
    }

    const isDocumentSource = inputSource === 'document' || Boolean(documentText);
    let resolvedTopic = '';
    let documentContent = '';

    if (isDocumentSource && documentText) {
      documentContent = documentText;
      // Extract document title from document text (first prominent line) or filename
      const lines = documentText.split('\n').map(l => l.replace(/^[#* \t-]+/, '').trim()).filter(Boolean);
      const docHeading = lines.find(l => l.length > 3 && l.length < 80);
      const filenameClean = (document?.filename || document?.name) ? (document.filename || document.name).replace(/\.[^/.]+$/, '') : '';
      
      const userPromptText = (prompt || topic || description || '').trim();
      const isGenericInstruction = !userPromptText || /generate|pitch|deck|ppt|presentation|create|make/i.test(userPromptText);
      
      if (!isGenericInstruction && userPromptText && userPromptText.length < 60) {
        resolvedTopic = userPromptText;
      } else {
        resolvedTopic = docHeading || filenameClean || 'Executive Presentation';
      }
    } else {
      resolvedTopic =
        (topic && topic !== 'Modern Digital Product' && topic !== 'Product Design Showcase & Feature Walkthrough' ? topic : '') ||
        (description && description !== 'Modern Digital Product' ? description : '') ||
        prompt ||
        'Executive Strategy & Innovation Showcase';
    }

    const userPrompt = (prompt || '').trim();
    const combinedInstructions = [
      userPrompt ? `User Focus: "${userPrompt}"` : '',
      instructions,
      extraInstructions,
    ].filter(Boolean).join('. ');

    const resolvedSlideCount = Math.max(3, Math.min(parseInt(slideCount, 10) || 6, 20));

    console.log(`[StructuredPresentationController] Resolved Topic: "${resolvedTopic.substring(0, 70)}..."`);
    console.log(`[StructuredPresentationController] Planning ${resolvedSlideCount} slides for template "${resolvedTemplateId}" (document content: ${documentContent ? `${documentContent.length} chars` : 'none'})...`);

    // Step 2: Presentation Planning Agent
    const plan = await planPresentation({
      topic: resolvedTopic,
      slideCount: resolvedSlideCount,
      templateId: resolvedTemplateId,
      presentationType,
      theme,
      instructions: combinedInstructions,
      deckFramePreset,
      documentContent,
    });

    // Steps 3, 4 & 5: Template-Aware Layout Selection, Content Generation & Visual Decisions
    const rawSlides = await generateSlideContent({
      plan,
      topic: resolvedTopic,
      theme,
      instructions: combinedInstructions,
      documentContent,
    });

    // Step 6: Targeted Image Generation (only runs for visualType === 'image')
    const autoVisuals = v2Features.autoVisuals !== false;
    const slidesWithImages = autoVisuals
      ? await processImagePipeline(rawSlides, theme)
      : rawSlides;

    // Step 7: Validation & Final Assembly
    const responsePayload = assemblePresentationDeck({
      slides: slidesWithImages,
      plan,
      templateId: resolvedTemplateId,
      isTemplatePresentation: isTemplateSource,
      theme,
      topic: resolvedTopic,
    });

    console.log('======================================================');
    console.log(`[StructuredPresentationController] 📤 OUTPUT GENERATED (${responsePayload.totalSlides} slides):`);
    console.log(JSON.stringify(responsePayload, (key, value) => {
      // Truncate raw byte arrays and long base64 image strings so terminal output stays clean & fast
      if (key === 'imageBytes' && Array.isArray(value)) {
        return `[Binary Image Data: ${value.length} bytes]`;
      }
      if ((key === 'imageUrl' || key === 'base64' || key === 'imageBytes') && typeof value === 'string' && value.length > 80) {
        return value.substring(0, 40) + `... [${value.length} chars]`;
      }
      return value;
    }, 2));
    console.log(`[StructuredPresentationController] ✅ Successfully assembled ${responsePayload.totalSlides} slides for "${resolvedTopic.substring(0, 40)}"`);
    console.log('======================================================');

    return res.status(200).json(responsePayload);
  } catch (error) {
    console.error('[StructuredPresentationController] Error in presentation generation pipeline:', error);
    next(error);
  }
}
