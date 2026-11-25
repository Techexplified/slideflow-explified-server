/**
 * exportPptx.js
 *
 * Client-side PPTX export using pptxgenjs.
 * Converts a SlideFlow slides array into a downloadable .pptx file.
 * Integrates strict 3.5s image timeout and auto-layout degradation.
 */

import { degradeSlideLayoutIfImageFails, fetchProxyImageBytes } from './imageDegradation.js';
import { triggerFileDownload } from './fileDownloader.js';

// ─── Theme Colour Map ─────────────────────────────────────────────
const THEME_COLORS = {
  dark: {
    background: '130E2E',
    card: '1E1746',
    cardBorder: '3D2E7C',
    title: 'FFFFFF',
    subtitle: 'DDD6FE',
    body: 'C4B5FD',
    accent: '8B5CF6',
  },
  light: {
    background: 'F5F3FF',
    card: 'FFFFFF',
    cardBorder: 'DDD6FE',
    title: '111827',
    subtitle: '4B5563',
    body: '374151',
    accent: '7C3AED',
  },
  minimal: {
    background: 'FAF8F5',
    card: 'FFFFFF',
    cardBorder: 'E7E5E4',
    title: '1C1917',
    subtitle: '44403C',
    body: '78716C',
    accent: '6366F1',
  },
  auto: {
    background: '130E2E',
    card: '1E1746',
    cardBorder: '3D2E7C',
    title: 'FFFFFF',
    subtitle: 'DDD6FE',
    body: 'C4B5FD',
    accent: '8B5CF6',
  },
};

/**
 * Map a SlideFlow layout tag to a pptx layout descriptor.
 * @param {string} layout
 * @returns {'title-only' | 'title-content' | 'two-column' | 'three-column' | 'process' | 'quote' | 'image-right' | 'image-left'}
 */
function mapLayout(layout) {
  if (!layout) return 'title-content';
  const l = layout.toLowerCase();
  if (l === 'title-only' || l === 'cover') return 'title-only';
  if (l === 'process' || l === 'steps' || l === 'timeline' || l === 'roadmap') return 'process';
  if (l === 'three-column') return 'three-column';
  if (l === 'quote') return 'quote';
  if (l === 'two-column' || l === 'metrics-grid' || l === 'comparison') return 'two-column';
  if (l === 'image-right' || l === 'title-image') return 'image-right';
  if (l === 'image-left') return 'image-left';
  return 'title-content'; // list, default
}

/**
 * Convert content items (bullets / stats / steps / quote) to plain strings.
 * @param {object} content - { type, items }
 * @returns {string[]}
 */
function extractBullets(content) {
  if (!content) return [];
  if (Array.isArray(content.items) && content.items.length) return content.items;
  return [];
}

/**
 * Download a SlideFlow deck as a .pptx file.
 * If an image fails to load or exceeds 3.5s timeout, degradeSlideLayoutIfImageFails()
 * automatically switches the layout to two-column/list so export never fails.
 *
 * @param {Array}  rawSlides        - Normalised SlideFlow slides array
 * @param {string} theme            - 'dark' | 'light' | 'minimal' | 'auto'
 * @param {string} presentationType - e.g. 'pitch', 'case', 'client'
 * @returns {Promise<void>}
 */
export async function downloadAsPptx(rawSlides, theme = 'dark', presentationType = 'pitch') {
  // ── 1. Load pptxgenjs ──────────────────────────────────────────
  let PptxGenJS;
  try {
    const mod = await import('pptxgenjs');
    PptxGenJS = mod.default || mod;
  } catch {
    if (typeof window !== 'undefined' && window.PptxGenJS) {
      PptxGenJS = window.PptxGenJS;
    } else {
      throw new Error('pptxgenjs is not installed. Run: npm install pptxgenjs');
    }
  }

  const pptx = new PptxGenJS();
  const isClientReview =
    presentationType === 'client-review' ||
    presentationType === 'client' ||
    presentationType === 'review' ||
    rawSlides.some((s) => s.templateId === 'client-review' || s.templateId === 'client');

  const colors = isClientReview
    ? {
        background: 'C6BFEA',
        card: 'FFFFFF',
        cardBorder: '1E1B4B',
        title: '1E1B4B',
        subtitle: '434343',
        body: '434343',
        accent: '1E1B4B',
      }
    : THEME_COLORS[theme] || THEME_COLORS.dark;

  const fontFace = isClientReview ? 'Arial' : 'Calibri';

  // ── 2. Presentation metadata ───────────────────────────────────
  pptx.author = 'SlideFlow v2.0';
  pptx.company = 'SlideFlow';
  pptx.subject = presentationType;
  pptx.title = rawSlides[0]?.title?.replace(/\n/g, ' ') || 'SlideFlow Presentation';

  // ── 3. Slide dimensions: 16:9 widescreen ──────────────────────
  pptx.layout = 'LAYOUT_WIDE'; // 13.33 × 7.5 inches

  // ── 4. Build each slide ────────────────────────────────────────
  for (let slide of rawSlides) {
    const hasVisualIntent = Boolean(slide.imageUrl || slide.customImageUrl);
    let imageBase64Data = null;

    // Fetch image if present; with strict 3.5s timeout
    if (hasVisualIntent) {
      const activeUrl = slide.customImageUrl || slide.imageUrl;
      if (activeUrl && activeUrl.startsWith('data:')) {
        // Direct in-memory base64 data URI: zero network latency, no proxy bottleneck
        imageBase64Data = activeUrl;
      } else if (activeUrl) {
        try {
          const bytes = await fetchProxyImageBytes(activeUrl, 3500);
          if (bytes) {
            imageBase64Data = `data:image/png;base64,${uint8ToBase64(bytes)}`;
          }
        } catch (err) {
          console.warn(`[PPTX] Image fetch failed for slide "${slide.title}":`, err.message);
        }
      }

      // If image failed or timed out: degrade layout automatically!
      if (!imageBase64Data) {
        slide = degradeSlideLayoutIfImageFails(slide);
      }
    }

    const pSlide = pptx.addSlide();
    pSlide.background = { color: colors.background };

    const layout = mapLayout(slide.layout);
    const title = (slide.title || '').replace(/\n/g, ' ');
    const subtitle = slide.subtitle || '';
    const bullets = extractBullets(slide.content) || slide.points || [];

    // ── Layout: title-only (Cover Slide or Thank You Slide) ──────
    if (layout === 'title-only') {
      const isThankYou = slide.tag?.toUpperCase() === 'THANK YOU' || /thank\s*you/i.test(title);

      pSlide.addText(title, {
        x: 0.8,
        y: isThankYou ? 1.3 : 1.2,
        w: 11.73,
        h: 1.4,
        fontSize: 38,
        bold: true,
        color: colors.title,
        align: 'center',
        fontFace: fontFace,
      });
      if (subtitle) {
        pSlide.addText(subtitle, {
          x: 1.5,
          y: isThankYou ? 2.6 : 2.6,
          w: 10.33,
          h: 0.7,
          fontSize: 18,
          color: colors.subtitle,
          align: 'center',
          fontFace: fontFace,
        });
      }
      if (slide.description) {
        pSlide.addText(slide.description, {
          x: 1.8,
          y: isThankYou ? 3.4 : 3.4,
          w: 9.73,
          h: 1.5,
          fontSize: 14,
          color: colors.body,
          align: 'center',
          fontFace: fontFace,
        });
      }
      if (isThankYou && bullets.length) {
        const cardW = 3.6;
        const cardH = 1.5;
        const startX = 0.8;
        const gap = 0.46;
        bullets.slice(0, 3).forEach((bText, idx) => {
          const cardX = startX + idx * (cardW + gap);
          pSlide.addShape(pptx.ShapeType.roundRect, {
            x: cardX,
            y: 5.1,
            w: cardW,
            h: cardH,
            fill: { color: colors.card },
            line: { color: colors.cardBorder, width: 1 },
            rectRadius: 0.1,
          });
          pSlide.addText(bText, {
            x: cardX + 0.2,
            y: 5.2,
            w: cardW - 0.4,
            h: cardH - 0.2,
            fontSize: 11,
            color: colors.body,
            fontFace: fontFace,
            valign: 'middle',
            align: 'center',
          });
        });
      } else if (slide.tag) {
        pSlide.addText(slide.tag.toUpperCase(), {
          x: 5.0,
          y: 5.4,
          w: 3.33,
          h: 0.4,
          fontSize: 11,
          bold: true,
          color: colors.accent,
          align: 'center',
          fontFace: fontFace,
        });
      }
    }
    // ── Layout: image-right (with verified imageBase64Data) ──────
    else if (layout === 'image-right' && imageBase64Data) {
      pSlide.addText(title, {
        x: 0.6,
        y: 0.6,
        w: 6.8,
        h: 1.2,
        fontSize: 26,
        bold: true,
        color: colors.title,
        fontFace: fontFace,
      });
      if (subtitle) {
        pSlide.addText(subtitle, {
          x: 0.6,
          y: 1.8,
          w: 6.8,
          h: 0.7,
          fontSize: 14,
          color: colors.subtitle,
          fontFace: fontFace,
        });
      }
      if (bullets.length) {
        const bulletObjects = bullets.map((b) => ({
          text: b,
          options: { bullet: true, fontSize: 13, color: colors.body, fontFace: fontFace, paraSpaceAfter: 5 },
        }));
        pSlide.addText(bulletObjects, {
          x: 0.6,
          y: 2.6,
          w: 6.8,
          h: 4.2,
          valign: 'top',
        });
      }
      pSlide.addImage({ data: imageBase64Data, x: 7.8, y: 0.6, w: 5.0, h: 6.1 });
    }
    // ── Layout: image-left (with verified imageBase64Data) ───────
    else if (layout === 'image-left' && imageBase64Data) {
      pSlide.addImage({ data: imageBase64Data, x: 0.6, y: 0.6, w: 5.0, h: 6.1 });
      pSlide.addText(title, {
        x: 6.0,
        y: 0.6,
        w: 6.8,
        h: 1.2,
        fontSize: 26,
        bold: true,
        color: colors.title,
        fontFace: fontFace,
      });
      if (subtitle) {
        pSlide.addText(subtitle, {
          x: 6.0,
          y: 1.8,
          w: 6.8,
          h: 0.7,
          fontSize: 14,
          color: colors.subtitle,
          fontFace: fontFace,
        });
      }
      if (bullets.length) {
        const bulletObjects = bullets.map((b) => ({
          text: b,
          options: { bullet: true, fontSize: 13, color: colors.body, fontFace: fontFace, paraSpaceAfter: 5 },
        }));
        pSlide.addText(bulletObjects, {
          x: 6.0,
          y: 2.6,
          w: 6.8,
          h: 4.2,
          valign: 'top',
        });
      }
    }
    // ── Layout: process (Milestone Cards / Roadmap) ──────────────
    else if (layout === 'process') {
      pSlide.addText(title, {
        x: 0.6,
        y: 0.6,
        w: 12.13,
        h: 1.0,
        fontSize: 28,
        bold: true,
        color: colors.title,
        fontFace: fontFace,
      });
      if (subtitle) {
        pSlide.addText(subtitle, {
          x: 0.6,
          y: 1.6,
          w: 12.13,
          h: 0.6,
          fontSize: 15,
          color: colors.subtitle,
          fontFace: fontFace,
        });
      }
      const steps = bullets.length ? bullets.slice(0, 3) : ['Phase 1', 'Phase 2', 'Phase 3'];
      const cardW = 3.8;
      const cardH = 4.6;
      const startX = 0.6;
      const gap = 0.36;

      steps.forEach((stepText, idx) => {
        const cardX = startX + idx * (cardW + gap);
        // Step card frame
        pSlide.addShape(pptx.ShapeType.roundRect, {
          x: cardX,
          y: 2.3,
          w: cardW,
          h: cardH,
          fill: { color: colors.card },
          line: { color: colors.cardBorder, width: 1.5 },
          rectRadius: 0.1,
        });

        // Step number badge (01, 02, 03)
        pSlide.addText(`0${idx + 1}`, {
          x: cardX + 0.3,
          y: 2.5,
          w: 3.2,
          h: 0.7,
          fontSize: 24,
          bold: true,
          color: colors.accent,
          fontFace: fontFace,
        });

        // Step description content
        pSlide.addText(stepText, {
          x: cardX + 0.3,
          y: 3.3,
          w: 3.2,
          h: 3.3,
          fontSize: 13.5,
          color: colors.body,
          fontFace: fontFace,
          valign: 'top',
        });
      });
    }
    // ── Layout: three-column (3 Feature / Stat Cards) ────────────
    else if (layout === 'three-column') {
      pSlide.addText(title, {
        x: 0.6,
        y: 0.6,
        w: 12.13,
        h: 1.0,
        fontSize: 28,
        bold: true,
        color: colors.title,
        fontFace: fontFace,
      });
      if (subtitle) {
        pSlide.addText(subtitle, {
          x: 0.6,
          y: 1.6,
          w: 12.13,
          h: 0.6,
          fontSize: 15,
          color: colors.subtitle,
          fontFace: fontFace,
        });
      }
      const colItems = bullets.length ? bullets.slice(0, 3) : ['Point 1', 'Point 2', 'Point 3'];
      const cardW = 3.8;
      const cardH = 4.6;
      const startX = 0.6;
      const gap = 0.36;

      colItems.forEach((colText, idx) => {
        const cardX = startX + idx * (cardW + gap);
        pSlide.addShape(pptx.ShapeType.roundRect, {
          x: cardX,
          y: 2.3,
          w: cardW,
          h: cardH,
          fill: { color: colors.card },
          line: { color: colors.cardBorder, width: 1.5 },
          rectRadius: 0.1,
        });

        pSlide.addText(colText, {
          x: cardX + 0.3,
          y: 2.6,
          w: 3.2,
          h: 4.0,
          fontSize: 13.5,
          color: colors.body,
          fontFace: fontFace,
          valign: 'top',
        });
      });
    }
    // ── Layout: quote (Executive Quote / Highlight) ──────────────
    else if (layout === 'quote') {
      const cleanQuote = (slide.quote || '').trim();
      const quoteBody = cleanQuote || subtitle || slide.description || title;
      const authorParts = [slide.author, slide.authorRole]
        .map((v) => (v ? String(v).trim() : ''))
        .filter(Boolean);
      const quoteAttribution = authorParts.length > 0 ? authorParts.join(', ') : (subtitle || title);

      pSlide.addText('“', {
        x: 1.0,
        y: 1.2,
        w: 11.33,
        h: 1.2,
        fontSize: 72,
        bold: true,
        color: colors.accent,
        fontFace: 'Georgia',
      });
      pSlide.addText(quoteBody, {
        x: 1.2,
        y: 2.2,
        w: 10.93,
        h: 2.8,
        fontSize: 30,
        italic: true,
        color: colors.title,
        fontFace: fontFace,
        valign: 'middle',
      });
      if (quoteAttribution) {
        pSlide.addText(`— ${quoteAttribution}`, {
          x: 1.2,
          y: 5.2,
          w: 10.93,
          h: 0.8,
          fontSize: 16,
          bold: true,
          color: colors.accent,
          fontFace: fontFace,
        });
      }
    }
    // ── Layout: two-column (clean text split) ───────────────────
    else if (layout === 'two-column') {
      pSlide.addText(title, {
        x: 0.6,
        y: 0.6,
        w: 5.5,
        h: 1.2,
        fontSize: 26,
        bold: true,
        color: colors.title,
        fontFace: fontFace,
      });
      if (subtitle) {
        pSlide.addText(subtitle, {
          x: 0.6,
          y: 1.9,
          w: 5.5,
          h: 0.9,
          fontSize: 14,
          color: colors.subtitle,
          fontFace: fontFace,
        });
      }
      if (bullets.length) {
        const bulletObjects = bullets.map((b) => ({
          text: b,
          options: { bullet: true, fontSize: 13.5, color: colors.body, fontFace: fontFace, paraSpaceAfter: 8 },
        }));
        pSlide.addText(bulletObjects, {
          x: 6.8,
          y: 0.6,
          w: 6.0,
          h: 6.0,
          valign: 'top',
        });
      }
    }
    // ── Default Layout: title-content (full width list) ─────────
    else {
      pSlide.addText(title, {
        x: 0.6,
        y: 0.6,
        w: 12.13,
        h: 1.1,
        fontSize: 28,
        bold: true,
        color: colors.title,
        fontFace: fontFace,
      });
      if (subtitle) {
        pSlide.addText(subtitle, {
          x: 0.6,
          y: 1.8,
          w: 12.13,
          h: 0.6,
          fontSize: 15,
          color: colors.subtitle,
          fontFace: fontFace,
        });
      }
      if (bullets.length) {
        const bulletObjects = bullets.map((b) => ({
          text: b,
          options: { bullet: true, fontSize: 14, color: colors.body, fontFace: fontFace, paraSpaceAfter: 7 },
        }));
        pSlide.addText(bulletObjects, {
          x: 0.6,
          y: 2.6,
          w: 12.13,
          h: 4.4,
          valign: 'top',
        });
      }
    }

    // Bottom accent indicator line
    pSlide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 7.35,
      w: 13.33,
      h: 0.15,
      fill: { color: colors.accent },
      line: { color: colors.accent },
    });
  }

  // ── 5. Trigger download ────────────────────────────────────────
  try {
    const blob = await pptx.write({ outputType: 'blob' });
    triggerFileDownload(blob, 'SlideFlow-Presentation.pptx');
  } catch (err) {
    console.warn('[PPTX] pptx.write blob failed, falling back to writeFile:', err.message);
    await pptx.writeFile({ fileName: 'SlideFlow-Presentation.pptx' });
  }
}

// ─── Binary Helper ────────────────────────────────────────────────
function uint8ToBase64(uint8) {
  let binary = '';
  const len = uint8.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(uint8[i]);
  }
  return globalThis.btoa(binary);
}
