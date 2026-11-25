/**
 * imagePipeline.js
 *
 * Step 6: Targeted Image Generation.
 * Generates images ONLY for slides where visualType === 'image'.
 * Completely bypasses slides marked as 'none', 'chart', or 'diagram'
 * to avoid unnecessary latency, API cost, and 429 rate limit errors.
 */

import { generateImageWithRecraft, buildPollinationsUrl, fetchImageWithFallbacks } from '../services/image.service.js';

export async function processImagePipeline(slides, theme = 'auto') {
  if (!Array.isArray(slides) || slides.length === 0) {
    return [];
  }

  const imageSlides = [];
  const nonImageSlides = [];

  for (const slide of slides) {
    if (slide.visualType === 'image' || slide.needsImage) {
      if (!slide.imagePrompt || !slide.imagePrompt.trim()) {
        slide.imagePrompt = `High-end editorial photograph of ${slide.title || 'modern strategy'}, minimalist aesthetic, studio lighting, 3:2 aspect ratio`;
      }
      imageSlides.push(slide);
    } else {
      slide.imageUrl = '';
      slide.fallbackImageUrl = '';
      slide.imageBytes = null;
      nonImageSlides.push(slide);
    }
  }

  console.log(
    `[ImagePipeline] Total slides: ${slides.length} | Image slides to generate: ${imageSlides.length} | Skipped non-image slides: ${nonImageSlides.length}`
  );

  if (imageSlides.length === 0) {
    return slides;
  }

  // Generate images in chunks of 2 to avoid overwhelming OpenRouter rate limits
  const CHUNK_SIZE = 2;
  for (let i = 0; i < imageSlides.length; i += CHUNK_SIZE) {
    const chunk = imageSlides.slice(i, i + CHUNK_SIZE);

    await Promise.all(
      chunk.map(async (slide) => {
        const pollinationsUrl = buildPollinationsUrl({
          prompt: slide.imagePrompt,
          theme,
          seed: (slide.id || 1) * 100,
        });
        slide.fallbackImageUrl = pollinationsUrl;

        try {
          console.log(`[ImagePipeline] 🎨 Generating image for slide #${slide.id} ("${slide.title}")...`);
          const recraftResult = await generateImageWithRecraft({
            prompt: slide.imagePrompt,
            theme,
            timeoutMs: 7000,
          });

          if (recraftResult && recraftResult.dataUri) {
            slide.imageUrl = recraftResult.dataUri;
            if (recraftResult.buffer) {
              slide.imageBytes = Array.from(recraftResult.buffer);
            }
            console.log(`[ImagePipeline] ✅ Recraft image attached to slide #${slide.id}`);
            return;
          }

          // Tier 2 / Tier 3 server-side fetch -> inline dataUri (avoids browser/iframe CDN blocking)
          const fetched = await fetchImageWithFallbacks({
            url: pollinationsUrl,
            prompt: slide.imagePrompt,
            theme,
            fallbackUrl: pollinationsUrl,
          });
          if (fetched && fetched.buffer && fetched.buffer.length > 0) {
            const mime = fetched.contentType || 'image/jpeg';
            slide.imageUrl = `data:${mime};base64,${fetched.buffer.toString('base64')}`;
            slide.imageBytes = Array.from(fetched.buffer);
            console.log(`[ImagePipeline] 🌐 Resolved inline fallback image for slide #${slide.id}`);
          } else {
            slide.imageUrl = pollinationsUrl;
          }
        } catch (err) {
          console.warn(`[ImagePipeline] Image error on slide #${slide.id}:`, err.message);
          slide.imageUrl = pollinationsUrl;
        }
      })
    );
  }

  return slides;
}
