/**
 * exportPng.js
 *
 * Exports slides as 1920x1080 PNG images captured directly from SlideCanvas,
 * guaranteeing 1:1 visual parity with the Preview tab.
 */

import { triggerFileDownload } from './fileDownloader.js';
import { captureSlidesAsPngDataUrls } from './slideCapture.js';

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new globalThis.Blob([bytes], { type: mime });
}

/**
 * Download every slide as a 1920x1080 PNG rendering full AI-generated content.
 */
export async function downloadAsPng(rawSlides, theme = 'auto', options = {}) {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    throw new Error('No slides to export.');
  }

  const { uiMode = 'dark', designMatch = true, presentationType = 'pitch' } = options || {};
  const pngUrls = await captureSlidesAsPngDataUrls(rawSlides, {
    theme,
    uiMode,
    designMatch,
    presentationType,
    fullContent: true,
  });

  for (let i = 0; i < rawSlides.length; i += 1) {
    const slide = rawSlides[i];
    const blob = dataUrlToBlob(pngUrls[i]);
    const cleanTag = (slide.tag || `Slide-${i + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    triggerFileDownload(blob, `Slide-${String(i + 1).padStart(2, '0')}-${cleanTag}.png`);

    if (i < rawSlides.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
}
