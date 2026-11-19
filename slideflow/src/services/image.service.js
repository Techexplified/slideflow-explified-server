/**
 * Image Service: Multi-Tier Image Generation & Proxy Architecture.
 *
 * Tier 1: OpenRouter Recraft V4.1 Flash V2 (recraft/recraft-v4.1-flash-v2:free)
 *         - Fast text-to-image (~1.2s), high fidelity, crisp in-image typography.
 * Tier 2: Pollinations AI (FLUX) URL Generation
 *         - Fast public CDN with enhanced prompt engineering.
 * Tier 3: Curated Unsplash HD Visual Archetypes
 *         - Fallback cache on network timeout / rate limiting.
 * Tier 4: Auto-Layout Degradation (degradeSlideLayoutIfImageFails)
 *         - Programmatically transforms slides from image layouts to two-column/list.
 */

const RECRAFT_MODEL = 'recraft/recraft-v4.1-flash-v2:free';
const IMAGE_CACHE = new Map(); // cacheKey -> { buffer, contentType, dataUri }

const CURATED_FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
];

const PROXY_TIMEOUT_MS = 3500; // Strict 3.5s timeout prevents hanging

/**
 * Builds theme-specific art direction directives.
 */
export function getThemeArtDirection(theme = 'auto') {
  if (theme === 'dark') {
    return 'dark mode background, glowing violet and purple neon accents, 3D futuristic glass render, 8k octane render';
  }
  if (theme === 'minimal') {
    return 'minimalist editorial style, clean typography, spacious layout, soft neutral tones';
  }
  if (theme === 'light') {
    return 'clean lavender and soft lilac theme, bright lighting, modern tech mockup';
  }
  return 'clean modern presentation visual, high quality, digital art';
}

/**
 * Builds Pollinations AI URL with theme enrichment (Tier 2).
 */
export function buildPollinationsUrl({ prompt, theme = 'auto', seed = 0 }) {
  if (!prompt || !prompt.trim()) return '';

  const themeStyles = getThemeArtDirection(theme);
  const enhancedPrompt = `${prompt.trim()}, ${themeStyles}`;
  const randomSeed = Math.floor(Math.random() * 1000000) + seed;

  return `https://image.pollinations.ai/prompt/${encodeURIComponent(
    enhancedPrompt
  )}?width=1024&height=768&seed=${randomSeed}&model=flux&nologo=true`;
}

/**
 * Tier 1: Generate an image using OpenRouter recraft/recraft-v4.1-flash-v2:free.
 * Returns { buffer, contentType, dataUri } or null if unavailable.
 */
export async function generateImageWithRecraft({ prompt, theme = 'auto', timeoutMs = 7000 } = {}) {
  if (!prompt || !prompt.trim()) return null;

  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const cacheKey = `${theme}:${prompt.trim().toLowerCase()}`;
  if (IMAGE_CACHE.has(cacheKey)) {
    return IMAGE_CACHE.get(cacheKey);
  }

  const themeStyles = getThemeArtDirection(theme);
  const enhancedPrompt = `${prompt.trim()}, ${themeStyles}`;

  const controller = new globalThis.AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://slideflow.app',
        'X-Title': 'SlideFlow',
      },
      body: JSON.stringify({
        model: RECRAFT_MODEL,
        messages: [{ role: 'user', content: enhancedPrompt }],
        modalities: ['image'],
      }),
    });

    clearTimeout(timer);

    if (!res.ok) {
      console.warn(`[Recraft] OpenRouter HTTP ${res.status}: ${res.statusText}`);
      return null;
    }

    const data = await res.json();
    const imgObj = data.choices?.[0]?.message?.images?.[0];
    const dataUri = imgObj?.image_url?.url || '';

    if (!dataUri || !dataUri.startsWith('data:')) {
      return null;
    }

    const [header, base64Payload] = dataUri.split(',');
    const contentType = header.replace('data:', '').replace(';base64', '') || 'image/webp';
    const buffer = Buffer.from(base64Payload, 'base64');

    const result = {
      buffer,
      contentType,
      dataUri,
      source: 'recraft-v4.1-flash-v2:free',
    };

    if (IMAGE_CACHE.size > 100) {
      const oldestKey = IMAGE_CACHE.keys().next().value;
      IMAGE_CACHE.delete(oldestKey);
    }
    IMAGE_CACHE.set(cacheKey, result);

    console.log(`[Recraft] Generated image successfully for: "${prompt.substring(0, 40)}..."`);
    return result;
  } catch (err) {
    console.warn(`[Recraft] Failed (${err.message}). Falling back to Tier 2...`);
    return null;
  }
}

/**
 * Automatically downgrades an image-dependent layout to a text layout
 * if image generation/fetching fails or times out.
 */
export function degradeSlideLayoutIfImageFails(slide) {
  if (['title-image', 'image-left', 'image-right'].includes(slide.layout)) {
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
 * Helper to fetch a remote URL with strict 3.5s timeout.
 */
async function fetchRemoteUrlWithTimeout(targetUrl) {
  if (!targetUrl) return null;
  try {
    const controller = new globalThis.AbortController();
    const timeoutId = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);

    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'SlideFlow/2.0 ImageProxy' },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const arrayBuffer = await res.arrayBuffer();
      return {
        buffer: Buffer.from(arrayBuffer),
        contentType: res.headers.get('content-type') || 'image/png',
      };
    }
  } catch (err) {
    console.warn(`[ImageProxy] Fetch failed for ${targetUrl}: ${err.message}`);
  }
  return null;
}

/**
 * Multi-Tier fetcher:
 * Tier 1: Recraft V4.1 Flash V2 (OpenRouter)
 * Tier 2: Remote URL (Pollinations FLUX)
 * Tier 3: Curated Unsplash HD Visual
 */
export async function fetchImageWithFallbacks(input) {
  // Support both object params { url, prompt, theme, fallbackUrl } and legacy string url
  let url = '';
  let prompt = '';
  let theme = 'auto';
  let fallbackUrl = '';

  if (typeof input === 'string') {
    url = input;
  } else if (input && typeof input === 'object') {
    url = input.url || '';
    prompt = input.prompt || '';
    theme = input.theme || 'auto';
    fallbackUrl = input.fallbackUrl || '';
  }

  // Tier 1: Try OpenRouter recraft/recraft-v4.1-flash-v2:free if prompt is provided
  if (prompt && prompt.trim()) {
    const recraft = await generateImageWithRecraft({ prompt, theme });
    if (recraft && recraft.buffer && recraft.buffer.length > 0) {
      return recraft;
    }
  }

  // Tier 2: Try target URL (or fallbackUrl or Pollinations URL)
  const targetUrl = url || fallbackUrl || (prompt ? buildPollinationsUrl({ prompt, theme }) : '');
  if (targetUrl) {
    const remote = await fetchRemoteUrlWithTimeout(targetUrl);
    if (remote && remote.buffer && remote.buffer.length > 0) {
      return remote;
    }
  }

  // Tier 3: Curated Unsplash HD Image
  const seedString = prompt || url || 'slideflow';
  const hash = Math.abs(seedString.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0));
  const unsplashUrl = CURATED_FALLBACK_IMAGES[hash % CURATED_FALLBACK_IMAGES.length];
  const unsplash = await fetchRemoteUrlWithTimeout(unsplashUrl);
  if (unsplash && unsplash.buffer && unsplash.buffer.length > 0) {
    return unsplash;
  }

  // Tier 4: Empty buffer
  return {
    buffer: Buffer.alloc(0),
    contentType: 'image/png',
  };
}
