import { API_BASE_URL } from '../config/api.js';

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

async function fetchArrayBufferWithTimeout(url, timeoutMs) {
  const controller = new globalThis.AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) return null;
    return new Uint8Array(arrayBuffer);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetch image bytes via the backend proxy (with direct fetch fallback) with strict timeout.
 * Returns Uint8Array if successful, or null on timeout/error.
 *
 * @param {string} imageUrl
 * @param {number} timeoutMs
 * @returns {Promise<Uint8Array | null>}
 */
export async function fetchProxyImageBytes(imageUrl, timeoutMs = 3500) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;

  // If already a base64 data URI (e.g. from eager AI image generation), decode directly in memory
  if (imageUrl.startsWith('data:')) {
    try {
      const commaIdx = imageUrl.indexOf(',');
      const meta = commaIdx !== -1 ? imageUrl.slice(5, commaIdx) : '';
      const payload = commaIdx !== -1 ? imageUrl.slice(commaIdx + 1) : imageUrl;
      if (!meta || meta.includes('base64')) {
        const binary = globalThis.atob(payload.replace(/\s+/g, ''));
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
      }
      return new globalThis.TextEncoder().encode(decodeURIComponent(payload));
    } catch (err) {
      console.warn('[SlideFlow] Direct base64 decode failed:', err.message);
      return null;
    }
  }

  const proxyUrl = `${API_BASE_URL}/api/proxy/image?url=${encodeURIComponent(imageUrl)}`;
  try {
    const proxyBytes = await fetchArrayBufferWithTimeout(proxyUrl, timeoutMs);
    if (proxyBytes) return proxyBytes;
  } catch (err) {
    console.warn(`[SlideFlow] Image proxy fetch failed for ${imageUrl.slice(0, 60)}:`, err.message);
  }

  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    try {
      const directBytes = await fetchArrayBufferWithTimeout(imageUrl, timeoutMs);
      if (directBytes) return directBytes;
    } catch (err) {
      console.warn(`[SlideFlow] Direct image fetch failed for ${imageUrl.slice(0, 60)}:`, err.message);
    }
  }

  return null;
}

