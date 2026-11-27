/**
 * slideCapture.js
 *
 * Captures each slide at 1920x1080 PNG:
 * - Default mode (`fullContent: false`): 480x270 SlideCanvas at pixelRatio 4 (matches live Preview card 1:1).
 * - Full-content mode (`fullContent: true`): 960x540 FullExportSlide at pixelRatio 2 with automatic
 *   density fit scaling so 100% of AI-generated copy, keypoints, tables, plans, and charts render without clipping.
 */

import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { toPng } from 'html-to-image';
import SlideCanvas from '../components/preview/SlideCanvas.jsx';
import FullExportSlide from '../components/export/FullExportSlide.jsx';
import { fetchProxyImageBytes } from './imageDegradation.js';
import {
  detectImageMimeType,
  getCuratedSlidePhoto,
  getGoogleFontCssUrl,
  normalizeFontName,
  resolveFontOption,
  shouldSlideUseCuratedVisual,
  uint8ToBase64,
} from './exportSlideHelpers.js';

const embeddedFontCssCache = new Map();

function guessFontMimeType(url, headerType = '') {
  const cleanHeader = String(headerType || '').split(';')[0].trim();
  if (cleanHeader && cleanHeader.startsWith('font/')) return cleanHeader;
  const lower = String(url || '').toLowerCase();
  if (lower.includes('.woff2') || cleanHeader.includes('woff2')) return 'font/woff2';
  if (lower.includes('.woff') || cleanHeader.includes('woff')) return 'font/woff';
  if (lower.includes('.ttf') || cleanHeader.includes('ttf')) return 'font/ttf';
  if (lower.includes('.otf') || cleanHeader.includes('opentype')) return 'font/opentype';
  return 'font/woff2';
}

/**
 * Ensures the browser has loaded and activated the selected webfont weights before DOM measurement.
 */
async function ensureFontLoaded(fontName) {
  if (typeof document === 'undefined' || !document.fonts) return;
  const clean = normalizeFontName(fontName);
  const opt = resolveFontOption(clean);
  const family = opt?.figmaFamily || clean || 'Plus Jakarta Sans';
  const weights = [400, 500, 600, 700, 800];

  const loadTasks =
    !opt?.isSystem && typeof document.fonts.load === 'function'
      ? weights.map((w) => document.fonts.load(`${w} 16px "${family}"`).catch(() => []))
      : [];

  const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 2500));
  await Promise.race([
    Promise.all([
      Promise.allSettled(loadTasks),
      document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
    ]),
    timeoutPromise,
  ]);
}

async function fetchGoogleFontCssText(cssUrl, fontName) {
  if (typeof fetch !== 'function' || !cssUrl) return '';
  const urlsToTry = [cssUrl];
  const clean = normalizeFontName(fontName);
  if (clean && cssUrl.includes(':wght@')) {
    const encoded = encodeURIComponent(clean).replace(/%20/g, '+');
    urlsToTry.push(`https://fonts.googleapis.com/css2?family=${encoded}&display=swap`);
  }

  for (const url of urlsToTry) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return await res.text();
      }
    } catch {
      // Try next URL or fall back gracefully
    }
  }
  return '';
}

/**
 * Fetches Google Fonts CSS and inlines @font-face binaries as base64 data URIs so html-to-image
 * preserves webfonts inside Figma's cross-origin sandbox without hitting document.styleSheets[0].
 */
export async function buildEmbeddedFontCss(fontName) {
  const clean = normalizeFontName(fontName);
  const opt = resolveFontOption(clean);
  const cssUrl = getGoogleFontCssUrl(clean);

  await ensureFontLoaded(clean);

  if (!cssUrl && opt?.isSystem) {
    return '/* system font */';
  }
  if (!cssUrl) return '';

  const cacheKey = clean.toLowerCase() || '__default__';
  if (embeddedFontCssCache.has(cacheKey)) {
    return embeddedFontCssCache.get(cacheKey);
  }

  const pending = (async () => {
    const cssText = await fetchGoogleFontCssText(cssUrl, clean);
    if (!cssText) return '';

    const rawUrlMatches = Array.from(cssText.matchAll(/url\((['"]?)(https?:\/\/[^'")]+)\1\)/g));
    if (rawUrlMatches.length === 0) return cssText;

    const uniqueUrls = Array.from(new Set(rawUrlMatches.map((m) => m[2])));
    const dataUriMap = new Map();

    await Promise.all(
      uniqueUrls.map(async (assetUrl) => {
        try {
          const fontRes = await fetch(assetUrl);
          if (!fontRes.ok) return;
          const buf = await fontRes.arrayBuffer();
          const mime = guessFontMimeType(assetUrl, fontRes.headers?.get?.('content-type'));
          const b64 = uint8ToBase64(new Uint8Array(buf));
          if (b64) {
            dataUriMap.set(assetUrl, `data:${mime};base64,${b64}`);
          }
        } catch {
          // Leave failed subset un-replaced; other subsets still succeed
        }
      })
    );

    if (dataUriMap.size === 0) return '';

    return cssText.replace(/url\((['"]?)(https?:\/\/[^'")]+)\1\)/g, (full, _quote, url) => {
      const dataUri = dataUriMap.get(url);
      return dataUri ? `url("${dataUri}")` : full;
    });
  })();

  const result = await pending;
  if (result) {
    embeddedFontCssCache.set(cacheKey, result);
  }
  return result;
}

async function resolveImageToDataUri(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;
  try {
    const bytes = await fetchProxyImageBytes(trimmed, 3500);
    if (bytes && bytes.length > 0) {
      const mime = detectImageMimeType(bytes);
      return `data:${mime};base64,${uint8ToBase64(bytes)}`;
    }
  } catch {
    // External URL failed proxy/CORS; clear during capture so canvas never taints
  }
  return '';
}

function bytesToDataUri(rawBytes) {
  if (!rawBytes) return '';
  const bytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  if (bytes.byteLength < 4) return '';
  const mime = detectImageMimeType(bytes);
  return `data:${mime};base64,${uint8ToBase64(bytes)}`;
}

async function prepareSlideForCapture(slide) {
  const customData = await resolveImageToDataUri(slide?.customImageUrl);
  const primaryData = customData ? '' : await resolveImageToDataUri(slide?.imageUrl);
  let fallbackData =
    customData || primaryData ? '' : await resolveImageToDataUri(slide?.fallbackImageUrl);

  if (!customData && !primaryData && !fallbackData && slide?.imageBytes) {
    fallbackData = bytesToDataUri(slide.imageBytes);
  }

  if (!customData && !primaryData && !fallbackData && shouldSlideUseCuratedVisual(slide)) {
    fallbackData = await resolveImageToDataUri(
      getCuratedSlidePhoto(slide?.imagePrompt || slide?.title || String(slide?.id || '1'))
    );
  }

  return {
    ...slide,
    customImageUrl: customData,
    imageUrl: primaryData,
    fallbackImageUrl: fallbackData,
  };
}

function waitForImagesAndPaint(containerEl) {
  const imgs = Array.from(containerEl.querySelectorAll('img'));
  const imgPromises = imgs.map(
    (img) =>
      new Promise((resolve) => {
        if (img.complete) {
          if (typeof img.decode === 'function') {
            img.decode().catch(() => {}).finally(resolve);
          } else {
            resolve();
          }
          return;
        }
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 1500);
      })
  );

  return Promise.all(imgPromises).then(
    () =>
      new Promise((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => setTimeout(resolve, 40));
        });
      })
  );
}

function waitNextFrame() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setTimeout(resolve, 16));
    });
  });
}

/**
 * Captures each slide in `slides` as a 1920x1080 PNG data URI.
 */
export async function captureSlidesAsPngDataUrls(
  slides,
  { theme = 'auto', uiMode = 'dark', designMatch = true, presentationType = 'pitch', fullContent = false } = {}
) {
  if (!Array.isArray(slides) || slides.length === 0) {
    throw new Error('No slides to export.');
  }

  const stageW = fullContent ? 960 : 480;
  const stageH = fullContent ? 540 : 270;
  const pixelRatio = fullContent ? 2 : 4; // 960x540*2 = 1920x1080, 480x270*4 = 1920x1080

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = `${stageW}px`;
  host.style.height = `${stageH}px`;
  host.style.overflow = 'hidden';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  document.body.appendChild(host);

  const root = createRoot(host);
  const results = [];

  try {
    for (let i = 0; i < slides.length; i += 1) {
      const preparedSlide = await prepareSlideForCapture(slides[i]);
      const embeddedFontCss = await buildEmbeddedFontCss(preparedSlide?.fontFamily);

      if (fullContent) {
        let scale = 1;
        const maxInnerH = preparedSlide.caption ? 452 : 476;

        for (let pass = 0; pass < 6; pass += 1) {
          root.render(
            createElement(
              'div',
              { style: { width: '960px', height: '540px', overflow: 'hidden' } },
              createElement(FullExportSlide, {
                slide: preparedSlide,
                allSlides: slides,
                theme,
                uiMode,
                designMatch,
                presentationType,
                scale,
              })
            )
          );

          if (pass === 0) {
            await waitForImagesAndPaint(host);
          } else {
            await waitNextFrame();
          }

          const innerEl = host.querySelector('[data-slide-inner]');
          const renderedH = innerEl ? innerEl.getBoundingClientRect().height : 0;
          if (!renderedH || renderedH <= maxInnerH || scale <= 0.45) {
            break;
          }

          const ratioScale = scale * Math.sqrt(maxInnerH / renderedH) * 0.96;
          scale = Math.max(0.45, Math.min(scale - 0.06, Number(ratioScale.toFixed(3))));
        }
      } else {
        root.render(
          createElement(
            'div',
            { style: { width: '480px', height: '270px', overflow: 'hidden' } },
            createElement(SlideCanvas, {
              slide: preparedSlide,
              theme,
              uiMode,
              designMatch,
              compact: false,
              fullBleed: true,
              disableExternalFallback: true,
            })
          )
        );
        await waitForImagesAndPaint(host);
      }

      const targetEl = host.firstElementChild || host;
      const baseOptions = {
        width: stageW,
        height: stageH,
        pixelRatio,
        cacheBust: false,
        ...(embeddedFontCss ? { fontEmbedCSS: embeddedFontCss } : {}),
      };

      let pngDataUrl;
      try {
        pngDataUrl = await toPng(targetEl, baseOptions);
      } catch {
        // Fallback when iframe security rules block cross-origin font CSS reading
        pngDataUrl = await toPng(targetEl, { width: stageW, height: stageH, pixelRatio, cacheBust: false, skipFonts: true });
      }

      results.push(pngDataUrl);
    }

    return results;
  } finally {
    try {
      root.unmount();
    } catch {
      // ignore unmount error
    }
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
