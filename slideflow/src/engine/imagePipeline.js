/**
 * imagePipeline.js
 *
 * Step 6: Targeted Image Generation.
 * Generates images ONLY for slides where visualType === 'image'.
 * Completely bypasses slides marked as 'none', 'chart', or 'diagram'
 * to avoid unnecessary latency, API cost, and 429 rate limit errors.
 */

import { generateImageWithRecraft, buildPollinationsUrl } from '../services/image.service.js';

export async function processImagePipeline(slides, theme = 'auto') {
  if (!Array.isArray(slides) || slides.length === 0) {
    return [];
  }

  const imageSlides = [];
  const nonImageSlides = [];

  for (const slide of slides) {
    if (slide.visualType === 'image' && slide.imagePrompt && slide.imagePrompt.trim()) {
      imageSlides.push(slide);
    } else {
      slide.imageUrl = '';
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
          } else {
            // Tier 2: Pollinations AI CDN fallback
            const fallbackUrl = buildPollinationsUrl({
              prompt: slide.imagePrompt,
              theme,
              seed: slide.id * 100,
            });
            slide.imageUrl = fallbackUrl;
            console.log(`[ImagePipeline] 🌐 Fallback Pollinations CDN attached to slide #${slide.id}`);
          }
        } catch (err) {
          console.warn(`[ImagePipeline] Image error on slide #${slide.id}:`, err.message);
          slide.imageUrl = buildPollinationsUrl({
            prompt: slide.imagePrompt || slide.title,
            theme,
            seed: slide.id * 100,
          });
        }
      })
    );
  }

  return slides;
}
