/**
 * changeImage.controller.js
 *
 * Handles POST /api/changeImage
 * Generates a replacement image for an individual slide from a user-supplied prompt
 * using OpenRouter Recraft V4.1 with Pollinations / Curated HD inline fallbacks.
 */

import {
  buildPollinationsUrl,
  fetchImageWithFallbacks,
  generateImageWithRecraft,
} from '../services/image.service.js';
import { formatPayloadForLog } from '../utils/logFormatter.js';

/**
 * Express controller for POST /api/changeImage
 */
export async function changeImage(req, res, next) {
  try {
    console.log('======================================================');
    console.log('[ChangeImageController] 📥 INPUT RECEIVED (POST /api/changeImage):');
    console.log(formatPayloadForLog(req.body || {}));
    console.log('======================================================');

    const { prompt, slide = null, theme = 'auto' } = req.body || {};
    const cleanPrompt = String(prompt || slide?.imagePrompt || '').trim();

    if (!cleanPrompt) {
      const errPayload = {
        success: false,
        error: 'Missing required field: "prompt". Please provide an image prompt.',
      };
      console.log('[ChangeImageController] 📤 OUTPUT (400):', formatPayloadForLog(errPayload));
      return res.status(400).json(errPayload);
    }

    const seed = Date.now() % 100000;
    const pollinationsUrl = buildPollinationsUrl({
      prompt: cleanPrompt,
      theme,
      seed,
    });

    let imageUrl = '';
    let imageBytes = null;
    let source = 'recraft';

    try {
      const recraftResult = await generateImageWithRecraft({
        prompt: cleanPrompt,
        theme,
        timeoutMs: 12000,
      });

      if (recraftResult && recraftResult.dataUri) {
        imageUrl = recraftResult.dataUri;
        if (recraftResult.buffer) {
          imageBytes = Array.from(recraftResult.buffer);
        }
        source = recraftResult.source || 'recraft-v4.1-flash-v2:free';
      } else {
        const fetched = await fetchImageWithFallbacks({
          url: pollinationsUrl,
          prompt: cleanPrompt,
          theme,
          fallbackUrl: pollinationsUrl,
        });
        if (fetched && fetched.buffer && fetched.buffer.length > 0) {
          const mime = fetched.contentType || 'image/jpeg';
          imageUrl = `data:${mime};base64,${fetched.buffer.toString('base64')}`;
          imageBytes = Array.from(fetched.buffer);
          source = 'fallback-inline';
        } else {
          imageUrl = pollinationsUrl;
          source = 'pollinations';
        }
      }
    } catch (imgErr) {
      console.warn('[ChangeImageController] Primary generation error, using Pollinations URL:', imgErr.message);
      imageUrl = pollinationsUrl;
      source = 'pollinations';
    }

    const updatedSlide =
      slide && typeof slide === 'object'
        ? {
            ...slide,
            imagePrompt: cleanPrompt,
            imageUrl,
            customImageUrl: '',
            fallbackImageUrl: pollinationsUrl,
            imageBytes,
            visualType: 'image',
            needsImage: true,
          }
        : undefined;

    const outputPayload = {
      success: true,
      imageUrl,
      fallbackImageUrl: pollinationsUrl,
      imageBytes,
      imagePrompt: cleanPrompt,
      source,
      ...(updatedSlide ? { slide: updatedSlide } : {}),
    };

    console.log(`[ChangeImageController] ✅ Image generated (${source}) for prompt: "${cleanPrompt.substring(0, 60)}"`);
    console.log('======================================================');
    console.log('[ChangeImageController] 📤 OUTPUT GENERATED (POST /api/changeImage):');
    console.log(formatPayloadForLog(outputPayload));
    console.log('======================================================');

    return res.status(200).json(outputPayload);
  } catch (error) {
    console.error('[ChangeImageController] Error generating image:', error);
    next(error);
  }
}
