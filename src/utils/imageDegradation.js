/**
 * imageDegradation.js
 *
 * Client-side layout degradation rules matching the backend image.service.
 * When an image fetch fails, times out (> 3.5s), or returns empty:
 * 1. Downgrades image-dependent layouts (title-image, image-left, image-right) to two-column or list.
 * 2. Sets visual to a clean vector archetype (ui-card).
 * 3. Clears broken imageUrl so exporters don't hang or show missing image icons.
 */

export function degradeSlideLayoutIfImageFails(slide) {
  if (!slide) return slide;

  const imageLayouts = ['title-image', 'image-left', 'image-right'];
  const needsDegradation = imageLayouts.includes(slide.layout);

  if (needsDegradation) {
    return {
      ...slide,
      layout: 'two-column',
      visual: slide.visual || 'ui-card',
      imageUrl: '',
      imageFailed: true,
    };
  }

  return {
    ...slide,
    imageUrl: '',
    imageFailed: true,
  };
}

/**
 * Fetch image bytes via the backend proxy with strict 3.5s timeout.
 * Returns Uint8Array if successful, or null on timeout/error.
 *
 * @param {string} imageUrl
 * @param {number} timeoutMs
 * @returns {Promise<Uint8Array | null>}
 */
export async function fetchProxyImageBytes(imageUrl, timeoutMs = 3500) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;

  try {
    const proxyUrl = `http://localhost:3000/api/proxy/image?url=${encodeURIComponent(imageUrl)}`;
    const controller = new globalThis.AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch(proxyUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) return null;

    const arrayBuffer = await res.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) return null;

    return new Uint8Array(arrayBuffer);
  } catch (err) {
    console.warn(`[SlideFlow] Image proxy fetch timed out or failed for ${imageUrl}:`, err.message);
    return null;
  }
}

