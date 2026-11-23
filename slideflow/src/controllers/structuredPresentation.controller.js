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
    console.log('[StructuredPresentationController] Received generate request');
    console.log(`[InputSource]: "${inputSource}" | [Template]: "${resolvedTemplateId}" (isTemplate: ${isTemplateSource}) | [Theme]: "${theme}" | [SlideCount]: ${slideCount || 'auto'}`);

    // Step 1: Ingest and resolve document/topic
    let documentText = '';
    if (document && document.base64) {
      try {
        console.log(`[StructuredPresentationController] Parsing attached document...`);
        const docResult = await parseDocumentPayload(document);
        documentText = docResult.text;
      } catch (docErr) {
        console.warn('[StructuredPresentationController] Could not parse inline document:', docErr.message);
      }
    }

    let resolvedTopic =
      (topic && topic !== 'Modern Digital Product' && topic !== 'Product Design Showcase & Feature Walkthrough' ? topic : '') ||
      (description && description !== 'Modern Digital Product' ? description : '') ||
      prompt ||
      (documentText ? documentText.substring(0, 1500) : '') ||
      'Executive Strategy & Innovation Showcase';

    const combinedInstructions = [instructions, extraInstructions].filter(Boolean).join('. ');
    const resolvedSlideCount = Math.max(3, Math.min(parseInt(slideCount, 10) || 6, 20));

    console.log(`[StructuredPresentationController] Resolved Topic: "${resolvedTopic.substring(0, 70)}..."`);
    console.log(`[StructuredPresentationController] Planning ${resolvedSlideCount} slides for template "${resolvedTemplateId}"...`);

    // Step 2: Presentation Planning Agent
    const plan = await planPresentation({
      topic: resolvedTopic,
      slideCount: resolvedSlideCount,
      templateId: resolvedTemplateId,
      presentationType,
      theme,
      instructions: combinedInstructions,
      deckFramePreset,
    });

    // Steps 3, 4 & 5: Template-Aware Layout Selection, Content Generation & Visual Decisions
    const rawSlides = await generateSlideContent({
      plan,
      topic: resolvedTopic,
      theme,
      instructions: combinedInstructions,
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

    console.log(`[StructuredPresentationController] ✅ Successfully assembled ${responsePayload.totalSlides} slides for "${resolvedTopic.substring(0, 40)}"`);
    console.log('======================================================');

    return res.status(200).json(responsePayload);
  } catch (error) {
    console.error('[StructuredPresentationController] Error in presentation generation pipeline:', error);
    next(error);
  }
}
