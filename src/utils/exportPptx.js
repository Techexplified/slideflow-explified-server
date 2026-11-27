/**
 * exportPptx.js
 *
 * Client-side editable PPTX export using pptxgenjs.
 * Matches SlideCanvas template styling, 480x270 -> 13.33x7.5 proportions,
 * vertical centering, rounded-PNG cover visuals, AND renders 100% of
 * AI-generated content (subtitle, description, body, all points/cards/metrics/tables)
 * without truncation.
 */

import { fetchProxyImageBytes } from './imageDegradation.js';
import { triggerFileDownload } from './fileDownloader.js';
import {
  detectImageMimeType,
  detectTemplateKind,
  extractRichItems,
  extractSlideCopy,
  getCuratedSlidePhoto,
  normalizeSlideMetrics,
  parseCardPoint,
  resolveExportPalette,
  resolveFontOption,
  uint8ToBase64,
} from './exportSlideHelpers.js';

const SLIDE_W = 13.333;
const SLIDE_H = 7.5;
const PAD_X = 0.68;
const CONTENT_W = SLIDE_W - PAD_X * 2; // ~11.97 in
const MAX_CONTENT_H = 6.55; // safe usable vertical area inside 7.5" slide

function getCleanTag(tag, fallback = '') {
  if (tag === undefined || tag === null) return fallback;
  const trimmed = String(tag).trim();
  return trimmed ? trimmed.toUpperCase() : fallback;
}

function centerY(totalH) {
  return Math.max(0.38, (SLIDE_H - totalH) / 2);
}

/**
 * Computes conservative wrapped line count and height in inches WITHOUT truncating text.
 */
function measureFullText(text, fontSizePt, boxWIn, lineMult = 1.2, isBold = false) {
  const clean = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return { text: '', lines: 0, h: 0 };

  const widthFactor = isBold ? 0.56 : 0.52;
  const charsPerLine = Math.max(8, Math.floor((boxWIn * 72) / (fontSizePt * widthFactor)));

  let totalLines = 0;
  for (const para of clean.split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      totalLines += 1;
      continue;
    }
    let lines = 1;
    let currLen = 0;
    for (const w of words) {
      const wordChunks = Math.ceil(w.length / charsPerLine);
      if (wordChunks > 1) {
        if (currLen > 0) lines += 1;
        lines += wordChunks - 1;
        currLen = w.length % charsPerLine || charsPerLine;
        continue;
      }
      const nextLen = currLen ? currLen + 1 + w.length : w.length;
      if (nextLen > charsPerLine) {
        lines += 1;
        currLen = w.length;
      } else {
        currLen = nextLen;
      }
    }
    totalLines += lines;
  }

  totalLines = Math.max(1, totalLines);
  const h = totalLines * (fontSizePt / 72) * lineMult + 0.06;
  return { text: clean, lines: totalLines, h };
}

/**
 * Finds the largest scale step in `scales` whose measured height fits `maxH`.
 */
function fitLayoutScale(measureAtScale, maxH = MAX_CONTENT_H, scales = [1, 0.9, 0.82, 0.74, 0.66, 0.58]) {
  let chosen = measureAtScale(scales[scales.length - 1]);
  for (const s of scales) {
    const candidate = measureAtScale(s);
    if (candidate.totalH <= maxH) {
      chosen = candidate;
      break;
    }
  }
  return chosen;
}

function addTagPill(pSlide, pptx, palette, fontFace, text, x = PAD_X, y = 0.5, centered = false, scale = 1) {
  if (!text) return 0;
  const label = String(text).trim().toUpperCase();
  const fontSize = Math.max(10, Math.round(12.5 * scale * 2) / 2);
  const pillH = Math.max(0.3, 0.38 * scale);
  const pillW = Math.min(4.8, Math.max(1.25, label.length * (0.14 * scale) + 0.56));
  const pillX = centered ? (SLIDE_W - pillW) / 2 : x;

  pSlide.addShape(pptx.ShapeType.roundRect, {
    x: pillX,
    y,
    w: pillW,
    h: pillH,
    fill: { color: palette.tagBg },
    line: { color: palette.tagBg, transparency: 100 },
    rectRadius: pillH / 2,
  });
  pSlide.addText(label, {
    x: pillX,
    y,
    w: pillW,
    h: pillH,
    fontSize,
    bold: true,
    color: palette.tagText,
    fontFace,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
  return pillH + 0.12 * scale;
}

/**
 * Measures ALL distinct AI header copy (`tag`, `title`, `subtitle`, `description`, `body`) cleanly.
 */
function buildFullHeaderSpec({
  tag = '',
  title = '',
  copy = { subtitle: '', description: '', body: '' },
  maxW = CONTENT_W,
  titleSize = 33,
  subSize = 17.5,
  descSize = 15.5,
  bodySize = 14.5,
  scale = 1,
  showTag = true,
  centered = false,
}) {
  const cleanTitle = String(title || '').replace(/\n/g, ' ').trim();
  const tSize = Math.max(18, Math.round(titleSize * scale * 2) / 2);
  const sSize = Math.max(12, Math.round(subSize * scale * 2) / 2);
  const dSize = Math.max(11, Math.round(descSize * scale * 2) / 2);
  const bSize = Math.max(10.5, Math.round(bodySize * scale * 2) / 2);

  const tagH = showTag && tag ? Math.max(0.3, 0.38 * scale) + 0.12 * scale : 0;
  const titleM = measureFullText(cleanTitle, tSize, maxW, 1.15, true);
  const subM = copy.subtitle ? measureFullText(copy.subtitle, sSize, maxW, 1.2, true) : { text: '', lines: 0, h: 0 };
  const descM = copy.description ? measureFullText(copy.description, dSize, maxW, 1.22, false) : { text: '', lines: 0, h: 0 };
  const bodyM = copy.body ? measureFullText(copy.body, bSize, maxW, 1.22, false) : { text: '', lines: 0, h: 0 };

  const gap = 0.06 * scale;
  const totalH =
    tagH +
    (titleM.h ? titleM.h + gap : 0) +
    (subM.h ? subM.h + gap : 0) +
    (descM.h ? descM.h + gap : 0) +
    (bodyM.h ? bodyM.h + gap : 0);

  return {
    tag,
    showTag,
    centered,
    scale,
    titleM,
    tSize,
    subM,
    sSize,
    descM,
    dSize,
    bodyM,
    bSize,
    gap,
    totalH,
  };
}

function drawFullHeaderSpec(pSlide, pptx, palette, fontFace, spec, x, y, maxW) {
  let currY = y;
  const align = spec.centered ? 'center' : 'left';
  if (spec.showTag && spec.tag) {
    currY += addTagPill(pSlide, pptx, palette, fontFace, spec.tag, x, currY, spec.centered, spec.scale);
  }
  if (spec.titleM.text) {
    pSlide.addText(spec.titleM.text, {
      x,
      y: currY,
      w: maxW,
      h: spec.titleM.h,
      fontSize: spec.tSize,
      bold: true,
      color: palette.title,
      fontFace,
      align,
      valign: 'top',
      margin: 0,
    });
    currY += spec.titleM.h + spec.gap;
  }
  if (spec.subM.text) {
    pSlide.addText(spec.subM.text, {
      x,
      y: currY,
      w: maxW,
      h: spec.subM.h,
      fontSize: spec.sSize,
      bold: true,
      color: palette.accentSubtitle,
      fontFace,
      align,
      valign: 'top',
      margin: 0,
    });
    currY += spec.subM.h + spec.gap;
  }
  if (spec.descM.text) {
    pSlide.addText(spec.descM.text, {
      x,
      y: currY,
      w: maxW,
      h: spec.descM.h,
      fontSize: spec.dSize,
      color: palette.subtitle,
      fontFace,
      align,
      valign: 'top',
      margin: 0,
    });
    currY += spec.descM.h + spec.gap;
  }
  if (spec.bodyM.text) {
    pSlide.addText(spec.bodyM.text, {
      x,
      y: currY,
      w: maxW,
      h: spec.bodyM.h,
      fontSize: spec.bSize,
      color: palette.body || palette.subtitle,
      fontFace,
      align,
      valign: 'top',
      margin: 0,
    });
    currY += spec.bodyM.h + spec.gap;
  }
  return currY;
}

function addCaptionFooter(pSlide, palette, fontFace, caption) {
  if (!caption) return;
  pSlide.addText(caption, {
    x: PAD_X,
    y: 7.04,
    w: CONTENT_W,
    h: 0.34,
    fontSize: 10.5,
    italic: true,
    color: palette.subtitle,
    fontFace,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
}

function renderSlideBackdrop(pSlide, pptx, palette, designMatch = true) {
  pSlide.background = { color: palette.background };

  if (palette.backgroundEnd && palette.backgroundEnd !== palette.background && !palette.isMinimal) {
    pSlide.addShape(pptx.ShapeType.ellipse, {
      x: 4.5,
      y: 1.5,
      w: 11.5,
      h: 9.0,
      fill: { color: palette.backgroundEnd, transparency: palette.isDark ? 35 : 42 },
      line: { color: palette.backgroundEnd, transparency: 100 },
    });
  }

  if (palette.kind === 'pitch') {
    pSlide.addShape(pptx.ShapeType.ellipse, {
      x: 10.9,
      y: -1.15,
      w: 3.4,
      h: 2.75,
      fill: { color: palette.accent, transparency: 24 },
      line: { color: palette.accent, transparency: 100 },
    });
    pSlide.addShape(pptx.ShapeType.ellipse, {
      x: 11.85,
      y: -0.45,
      w: 2.5,
      h: 2.6,
      fill: { color: palette.accentSecondary, transparency: 28 },
      line: { color: palette.accentSecondary, transparency: 100 },
    });
    for (let s = 0; s < 9; s += 1) {
      pSlide.addShape(pptx.ShapeType.rect, {
        x: -0.25 + s * 0.25,
        y: 5.55,
        w: 0.05,
        h: 2.35,
        rotate: 45,
        fill: { color: palette.accent, transparency: 80 },
        line: { color: palette.accent, transparency: 100 },
      });
    }
    return;
  }

  if (palette.kind === 'case') {
    pSlide.addShape(pptx.ShapeType.ellipse, {
      x: 11.72,
      y: 0.36,
      w: 0.16,
      h: 0.16,
      fill: { color: palette.accent, transparency: 35 },
      line: { color: palette.accent, transparency: 100 },
    });
    pSlide.addShape(pptx.ShapeType.roundRect, {
      x: 11.98,
      y: 0.4,
      w: 0.78,
      h: 0.08,
      fill: { color: palette.accentSecondary, transparency: 35 },
      line: { color: palette.accentSecondary, transparency: 100 },
      rectRadius: 0.04,
    });
    pSlide.addShape(pptx.ShapeType.ellipse, {
      x: -1.45,
      y: 5.3,
      w: 3.4,
      h: 3.4,
      fill: { color: palette.accentSecondary, transparency: 80 },
      line: { color: palette.accentSecondary, transparency: 100 },
    });
    return;
  }

  if (palette.kind === 'client') {
    ['A694FF', 'FFFFFF', '1E1B4B'].forEach((hex, idx) => {
      pSlide.addShape(pptx.ShapeType.ellipse, {
        x: 11.96 + idx * 0.24,
        y: 0.38,
        w: 0.16,
        h: 0.16,
        fill: { color: hex, transparency: 15 },
        line: { color: '1E1B4B', width: 0.9, transparency: 25 },
      });
    });
    pSlide.addShape(pptx.ShapeType.roundRect, {
      x: 0.34,
      y: 6.96,
      w: 0.32,
      h: 0.32,
      rotate: -6,
      fill: { color: 'FEF08A', transparency: 25 },
      line: { color: '1E1B4B', width: 0.85, transparency: 45 },
      rectRadius: 0.05,
    });
    pSlide.addShape(pptx.ShapeType.roundRect, {
      x: 0.72,
      y: 6.98,
      w: 0.32,
      h: 0.32,
      rotate: 3,
      fill: { color: 'DDD6FE', transparency: 25 },
      line: { color: '1E1B4B', width: 0.85, transparency: 45 },
      rectRadius: 0.05,
    });
    return;
  }

  if (!palette.isMinimal && !palette.hasCustomBg && designMatch) {
    pSlide.addShape(pptx.ShapeType.ellipse, {
      x: 10.0,
      y: -1.35,
      w: 4.5,
      h: 4.5,
      fill: { color: palette.isDark ? '7C3AED' : 'A78BFA', transparency: palette.isDark ? 55 : 42 },
      line: { color: palette.accent, transparency: 100 },
    });
    pSlide.addShape(pptx.ShapeType.ellipse, {
      x: 8.6,
      y: 4.95,
      w: 4.8,
      h: 3.55,
      fill: { color: palette.isDark ? '6D28D9' : '8B5CF6', transparency: palette.isDark ? 55 : 35 },
      line: { color: palette.accentSecondary, transparency: 100 },
    });
  }
}

async function loadBlobFromSourceUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:')) {
    try {
      const commaIdx = trimmed.indexOf(',');
      const meta = commaIdx !== -1 ? trimmed.slice(5, commaIdx) : '';
      const mimeMatch = meta.match(/^[^;]+/);
      const mime = mimeMatch ? mimeMatch[0] : 'image/png';
      const payload = commaIdx !== -1 ? trimmed.slice(commaIdx + 1) : trimmed;
      if (meta.includes('base64')) {
        const bin = globalThis.atob(payload.replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) {
          bytes[i] = bin.charCodeAt(i);
        }
        return { bytes, mime };
      }
      const utf8 = new globalThis.TextEncoder().encode(decodeURIComponent(payload));
      return { bytes: utf8, mime };
    } catch {
      return null;
    }
  }

  try {
    const bytes = await fetchProxyImageBytes(trimmed, 3800);
    if (bytes && bytes.length > 0) {
      return { bytes, mime: detectImageMimeType(bytes) };
    }
  } catch {
    // ignore fetch error
  }
  return null;
}

async function renderCoverRoundedPng(slide, targetWIn, targetHIn, options = {}) {
  const { allowCuratedFallback = false, borderHex = 'FFFFFF', borderAlpha = 0.65, radiusRatio = 0.04 } = options;

  const explicitUrl = slide.customImageUrl || slide.imageUrl || slide.fallbackImageUrl || '';
  const candidateUrls = [];
  if (slide.customImageUrl) candidateUrls.push(slide.customImageUrl);
  if (slide.imageUrl && slide.imageUrl !== slide.customImageUrl) candidateUrls.push(slide.imageUrl);
  if (slide.fallbackImageUrl && slide.fallbackImageUrl !== slide.imageUrl) {
    candidateUrls.push(slide.fallbackImageUrl);
  }
  if (!explicitUrl && allowCuratedFallback) {
    candidateUrls.push(getCuratedSlidePhoto(slide.imagePrompt || slide.title || String(slide.id || '1')));
  }

  let loaded = null;
  for (const url of candidateUrls) {
    loaded = await loadBlobFromSourceUrl(url);
    if (loaded) break;
  }
  if (!loaded) return null;

  if (typeof document === 'undefined' || typeof globalThis.Image === 'undefined') {
    return `data:${loaded.mime};base64,${uint8ToBase64(loaded.bytes)}`;
  }

  let objectUrl = '';
  try {
    const blob = new globalThis.Blob([loaded.bytes], { type: loaded.mime });
    objectUrl = globalThis.URL.createObjectURL(blob);

    const img = await new Promise((resolve, reject) => {
      const el = new globalThis.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const pxPerIn = 150;
    const outW = Math.max(120, Math.round(targetWIn * pxPerIn));
    const outH = Math.max(80, Math.round(targetHIn * pxPerIn));
    const rad = Math.max(12, Math.round(Math.min(outW, outH) * radiusRatio));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return `data:${loaded.mime};base64,${uint8ToBase64(loaded.bytes)}`;
    }

    const traceRoundRect = (inset) => {
      const x = inset;
      const y = inset;
      const w = outW - inset * 2;
      const h = outH - inset * 2;
      const r = Math.max(4, rad - inset);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    ctx.save();
    traceRoundRect(1);
    ctx.clip();

    const srcW = img.naturalWidth || img.width || outW;
    const srcH = img.naturalHeight || img.height || outH;
    const scale = Math.max(outW / srcW, outH / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const dx = (outW - drawW) / 2;
    const dy = (outH - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();

    const r = parseInt(borderHex.slice(0, 2), 16) || 255;
    const g = parseInt(borderHex.slice(2, 4), 16) || 255;
    const b = parseInt(borderHex.slice(4, 6), 16) || 255;
    ctx.save();
    traceRoundRect(1.5);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${borderAlpha})`;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    return canvas.toDataURL('image/png');
  } catch (err) {
    console.warn(`[PPTX] Canvas cover render failed for "${slide.title}":`, err.message);
    return loaded.mime === 'image/webp' ? null : `data:${loaded.mime};base64,${uint8ToBase64(loaded.bytes)}`;
  } finally {
    if (objectUrl) {
      try {
        globalThis.URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    }
  }
}

function drawVectorVisualMockup(pSlide, pptx, slide, palette, x, y, w, h) {
  const visual = String(slide.visual || 'ui-card').toLowerCase();

  if (visual === 'waves') {
    pSlide.addShape(pptx.ShapeType.roundRect, { x, y, w, h, fill: { color: 'DDD6FE' }, line: { color: 'FFFFFF', width: 1.2 }, rectRadius: 0.18 });
    pSlide.addShape(pptx.ShapeType.ellipse, { x: x + w * 0.14, y: y + h * 0.14, w: w * 0.3, h: w * 0.3, fill: { color: 'FFFFFF', transparency: 55 }, line: { color: 'FFFFFF', transparency: 100 } });
    pSlide.addShape(pptx.ShapeType.roundRect, { x: x + 0.15, y: y + h * 0.56, w: w - 0.3, h: h * 0.38, fill: { color: '8B5CF6', transparency: 30 }, line: { color: '7C3AED', transparency: 100 }, rectRadius: 0.14 });
    return;
  }

  pSlide.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rotate: 2.5, fill: { color: 'FFFFFF' }, line: { color: 'EDE9FE', width: 1.5 }, rectRadius: 0.22 });
  pSlide.addShape(pptx.ShapeType.roundRect, { x: x + w * 0.08, y: y + h * 0.11, w: w * 0.44, h: 0.22, fill: { color: '2E256F' }, line: { color: '2E256F', transparency: 100 }, rectRadius: 0.11 });

  [0, 1, 2].forEach((rowIdx) => {
    const lineW = rowIdx === 0 ? w * 0.32 : rowIdx === 1 ? w * 0.26 : w * 0.22;
    pSlide.addShape(pptx.ShapeType.roundRect, { x: x + w * 0.08, y: y + h * 0.44 + rowIdx * 0.3, w: lineW, h: 0.14, fill: { color: rowIdx === 0 ? 'DDD6FE' : 'E5E7EB' }, line: { color: 'E5E7EB', transparency: 100 }, rectRadius: 0.07 });
  });

  pSlide.addShape(pptx.ShapeType.roundRect, { x: x + w * 0.46, y: y + h * 0.28, w: w * 0.46, h: h * 0.58, fill: { color: 'F5F3FF' }, line: { color: 'EDE9FE', transparency: 100 }, rectRadius: 0.14 });
  pSlide.addShape(pptx.ShapeType.ellipse, { x: x + w * 0.56, y: y + h * 0.38, w: 0.34, h: 0.34, fill: { color: 'C4B5FD' }, line: { color: 'C4B5FD', transparency: 100 } });
  pSlide.addShape(pptx.ShapeType.triangle, { x: x + w * 0.52, y: y + h * 0.54, w: w * 0.34, h: h * 0.24, fill: { color: 'C4B5FD' }, line: { color: 'C4B5FD', transparency: 100 } });
  pSlide.addShape(pptx.ShapeType.triangle, { x: x + w - 0.55, y: y + h - 0.42, w: 0.42, h: 0.46, rotate: -24, fill: { color: palette.kind === 'pitch' || palette.hasCustomBg ? palette.accent : '7C3AED' }, line: { color: 'FFFFFF', width: 1.5 } });
}

/**
 * Measures a vertical list of bullet/card rows displaying BOTH full `title` and full `detail`.
 */
function measureFullBulletList(items, boxW, scale = 1) {
  const titleFont = Math.max(10.5, Math.round(14 * scale * 2) / 2);
  const detailFont = Math.max(9.5, Math.round(12 * scale * 2) / 2);
  const textInnerW = boxW - 0.62;
  const padY = 0.14 * scale;
  const gap = 0.12 * scale;

  const measured = items.map((item) => {
    const parsed = parseCardPoint(item);
    const titleStr = parsed.title || String(item || '');
    const tM = measureFullText(titleStr, titleFont, textInnerW, 1.15, true);
    const dM = parsed.detail ? measureFullText(parsed.detail, detailFont, textInnerW, 1.18, false) : { text: '', h: 0 };
    const rowH = Math.max(0.44 * scale, tM.h + (dM.h ? dM.h + 0.03 : 0) + padY * 2);
    return { tM, dM, titleFont, detailFont, padY, rowH };
  });

  const totalH = measured.reduce((sum, r) => sum + r.rowH, 0) + Math.max(0, measured.length - 1) * gap;
  return { rows: measured, gap, totalH };
}

function drawFullBulletList(pSlide, pptx, palette, fontFace, listLayout, x, startY, boxW, badgeMode = 'dot') {
  let currY = startY;
  listLayout.rows.forEach((row, idx) => {
    pSlide.addShape(pptx.ShapeType.roundRect, {
      x,
      y: currY,
      w: boxW,
      h: row.rowH,
      fill: { color: palette.card },
      line: { color: palette.cardBorder, width: 1.1 },
      rectRadius: 0.12,
    });

    if (badgeMode === 'check' || badgeMode === 'number') {
      const bSize = 0.34;
      pSlide.addShape(pptx.ShapeType.ellipse, {
        x: x + 0.16,
        y: currY + (row.rowH - bSize) / 2,
        w: bSize,
        h: bSize,
        fill: { color: palette.badgeBg },
        line: { color: palette.badgeBg, transparency: 100 },
      });
      pSlide.addText(badgeMode === 'check' ? '✓' : String(idx + 1), {
        x: x + 0.16,
        y: currY + (row.rowH - bSize) / 2,
        w: bSize,
        h: bSize,
        fontSize: 11,
        bold: true,
        color: palette.badgeText,
        align: 'center',
        valign: 'middle',
        fontFace,
        margin: 0,
      });
    } else {
      pSlide.addShape(pptx.ShapeType.ellipse, {
        x: x + 0.2,
        y: currY + row.padY + 0.09,
        w: 0.15,
        h: 0.15,
        fill: { color: palette.accent },
        line: { color: palette.accent, transparency: 100 },
      });
    }

    const tx = x + (badgeMode === 'dot' ? 0.46 : 0.62);
    const tw = boxW - (tx - x) - 0.16;
    if (row.dM.text) {
      pSlide.addText(row.tM.text, {
        x: tx,
        y: currY + row.padY,
        w: tw,
        h: row.tM.h,
        fontSize: row.titleFont,
        bold: true,
        color: palette.title,
        valign: 'top',
        fontFace,
        margin: 0,
      });
      pSlide.addText(row.dM.text, {
        x: tx,
        y: currY + row.padY + row.tM.h + 0.03,
        w: tw,
        h: row.dM.h,
        fontSize: row.detailFont,
        color: palette.subtitle,
        valign: 'top',
        fontFace,
        margin: 0,
      });
    } else {
      pSlide.addText(row.tM.text, {
        x: tx,
        y: currY,
        w: tw,
        h: row.rowH,
        fontSize: row.titleFont,
        bold: true,
        color: palette.title,
        valign: 'middle',
        fontFace,
        margin: 0,
      });
    }
    currY += row.rowH + listLayout.gap;
  });
}

/**
 * Download a SlideFlow deck as an editable .pptx rendering full AI-generated content
 * with matching Preview design templates and styling.
 */
export async function downloadAsPptx(
  rawSlides,
  theme = 'dark',
  presentationType = 'pitch',
  options = {}
) {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    throw new Error('No slides to export.');
  }

  const { uiMode = 'dark', designMatch = true } = options || {};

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
  pptx.author = 'SlideFlow v2.0';
  pptx.company = 'SlideFlow';
  pptx.subject = presentationType;
  pptx.title = (rawSlides[0]?.title || 'SlideFlow Presentation').replace(/\n/g, ' ');
  pptx.layout = 'LAYOUT_WIDE';

  const deckDefaultSlide = rawSlides.find(
    (s) => detectTemplateKind(s, rawSlides, presentationType) === 'default' && resolveFontOption(s?.fontFamily)
  );
  const deckCustomFont = deckDefaultSlide ? resolveFontOption(deckDefaultSlide.fontFamily) : null;
  const deckFallbackFace = rawSlides.some((s) => detectTemplateKind(s, rawSlides, presentationType) === 'client')
    ? 'Arial'
    : 'Segoe UI';
  const deckThemeFace = deckCustomFont ? deckCustomFont.pptxFace : deckFallbackFace;
  pptx.theme = { headFontFace: deckThemeFace, bodyFontFace: deckThemeFace };

  for (let idx = 0; idx < rawSlides.length; idx += 1) {
    const slide = rawSlides[idx] || {};
    const kind = detectTemplateKind(slide, rawSlides, presentationType);
    const palette = resolveExportPalette(kind, theme, uiMode, slide?.backgroundColor);
    const customFontMeta = kind === 'default' ? resolveFontOption(slide?.fontFamily) : null;
    const fontFace = customFontMeta ? customFontMeta.pptxFace : kind === 'client' ? 'Arial' : 'Segoe UI';

    const pSlide = pptx.addSlide();
    renderSlideBackdrop(pSlide, pptx, palette, designMatch);

    const layout = String(slide.layout || 'title-image').toLowerCase();
    const lid = String(slide.layoutId || '').toLowerCase();
    const title = (slide.title || '').replace(/\n/g, ' ').trim();
    const copy = extractSlideCopy(slide);
    const rawBullets = extractRichItems(slide, []);
    const hasExplicitVisual = Boolean(slide.customImageUrl || slide.imageUrl || slide.fallbackImageUrl);

    // ─── 1. Cover Slide ──────────────────────────────────────────
    if (lid === 'cover-title' || layout === 'cover') {
      if (kind === 'client') {
        const leftW = 7.35;
        const fitted = fitLayoutScale((scale) => {
          const sM = copy.subtitle ? measureFullText(copy.subtitle.toUpperCase(), Math.max(12, 18 * scale), leftW, 1.18, true) : { text: '', h: 0 };
          const tM = measureFullText(title || 'Client Review', Math.max(24, 44 * scale), leftW, 1.12, true);
          const dM = copy.description ? measureFullText(copy.description, Math.max(11.5, 16.5 * scale), leftW, 1.22, false) : { text: '', h: 0 };
          const bM = copy.body ? measureFullText(copy.body, Math.max(11, 15.5 * scale), leftW, 1.22, false) : { text: '', h: 0 };
          const leftH = (sM.h ? sM.h + 0.12 : 0) + tM.h + (dM.h ? dM.h + 0.12 : 0) + (bM.h ? bM.h + 0.12 : 0);
          return { scale, sM, tM, dM, bM, leftH, totalH: Math.max(leftH, 3.25) };
        });

        let ly = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
        if (fitted.sM.text) {
          pSlide.addText(fitted.sM.text, { x: PAD_X, y: ly, w: leftW, h: fitted.sM.h, fontSize: Math.max(12, 18 * fitted.scale), bold: true, color: palette.accentSubtitle, fontFace, margin: 0 });
          ly += fitted.sM.h + 0.12;
        }
        pSlide.addText(fitted.tM.text, { x: PAD_X, y: ly, w: leftW, h: fitted.tM.h, fontSize: Math.max(24, 44 * fitted.scale), bold: true, color: palette.coverTitle, fontFace, margin: 0 });
        ly += fitted.tM.h + 0.12;
        if (fitted.dM.text) {
          pSlide.addText(fitted.dM.text, { x: PAD_X, y: ly, w: leftW, h: fitted.dM.h, fontSize: Math.max(11.5, 16.5 * fitted.scale), color: palette.subtitle, fontFace, margin: 0 });
          ly += fitted.dM.h + 0.12;
        }
        if (fitted.bM.text) {
          pSlide.addText(fitted.bM.text, { x: PAD_X, y: ly, w: leftW, h: fitted.bM.h, fontSize: Math.max(11, 15.5 * fitted.scale), color: palette.body || palette.subtitle, fontFace, margin: 0 });
        }

        const cardX = 8.4;
        const cardW = 4.25;
        const cardH = 3.25;
        const cardY = centerY(fitted.totalH) + (fitted.totalH - cardH) / 2;
        pSlide.addShape(pptx.ShapeType.roundRect, { x: cardX, y: cardY, w: cardW, h: cardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.5 }, rectRadius: 0.18 });
        pSlide.addText('EXECUTIVE SUMMARY', { x: cardX + 0.25, y: cardY + 0.22, w: cardW - 0.85, h: 0.34, fontSize: 14, bold: true, color: palette.title, fontFace, margin: 0 });
        pSlide.addShape(pptx.ShapeType.ellipse, { x: cardX + cardW - 0.45, y: cardY + 0.31, w: 0.16, h: 0.16, fill: { color: '10B981' }, line: { color: '10B981', transparency: 100 } });
        pSlide.addShape(pptx.ShapeType.line, { x: cardX + 0.25, y: cardY + 0.64, w: cardW - 0.5, h: 0, line: { color: palette.cardBorder, width: 0.9 } });

        const tileW = (cardW - 0.65) / 2;
        [
          { label: 'Focus', val: 'Strategic', fill: palette.isDark ? '3B337A' : 'E5E0FE', tx: 0 },
          { label: 'Status', val: 'Active', fill: palette.isDark ? '3B337A' : 'FEF4A4', tx: 1 },
        ].forEach((tile) => {
          const rx = cardX + 0.25 + tile.tx * (tileW + 0.15);
          const ry = cardY + 0.84;
          pSlide.addShape(pptx.ShapeType.roundRect, { x: rx, y: ry, w: tileW, h: 1.15, fill: { color: tile.fill }, line: { color: palette.cardBorder, width: 1 }, rectRadius: 0.1 });
          pSlide.addText(tile.label, { x: rx + 0.14, y: ry + 0.18, w: tileW - 0.28, h: 0.32, fontSize: 14, bold: true, color: palette.title, fontFace, margin: 0 });
          pSlide.addText(tile.val, { x: rx + 0.14, y: ry + 0.56, w: tileW - 0.28, h: 0.32, fontSize: 13, color: palette.subtitle, fontFace, margin: 0 });
        });
        const botY = cardY + 2.18;
        pSlide.addShape(pptx.ShapeType.roundRect, { x: cardX + 0.25, y: botY, w: cardW - 0.5, h: 0.8, fill: { color: palette.isDark ? '3B337A' : 'FFFFFF' }, line: { color: palette.cardBorder, width: 1 }, rectRadius: 0.1 });
        pSlide.addText('Priority', { x: cardX + 0.4, y: botY, w: 1.8, h: 0.8, fontSize: 14, bold: true, color: palette.title, valign: 'middle', fontFace, margin: 0 });
        pSlide.addText('Top Tier', { x: cardX + 2.1, y: botY, w: cardW - 2.5, h: 0.8, fontSize: 14.5, bold: true, color: palette.title, align: 'right', valign: 'middle', fontFace, margin: 0 });
      } else {
        const isPitch = kind === 'pitch';
        const isCase = kind === 'case';
        const coverTag = !isPitch && !isCase ? getCleanTag(slide.tag) : '';
        const boxW = isPitch ? 9.8 : 10.6;
        const boxX = isPitch ? 1.05 : (SLIDE_W - boxW) / 2;
        const align = isPitch ? 'left' : 'center';

        const fitted = fitLayoutScale((scale) => {
          const baseTitle = isPitch ? 50 : isCase ? 42 : 46;
          const tM = measureFullText(isCase ? (title || 'CLINICAL CASE REPORT').toUpperCase() : title || 'Presentation', Math.max(24, baseTitle * scale), boxW, 1.13, true);
          const sM = copy.subtitle ? measureFullText(copy.subtitle, Math.max(13, 21 * scale), boxW, 1.2, true) : { text: '', h: 0 };
          const dM = copy.description ? measureFullText(copy.description, Math.max(11.5, 16.5 * scale), boxW, 1.24, false) : { text: '', h: 0 };
          const bM = copy.body ? measureFullText(copy.body, Math.max(11, 16 * scale), boxW, 1.24, false) : { text: '', h: 0 };
          const totalH = (coverTag ? 0.54 : 0) + tM.h + (sM.h ? sM.h + 0.14 : 0) + (dM.h ? dM.h + 0.12 : 0) + (bM.h ? bM.h + 0.12 : 0);
          return { scale, tM, sM, dM, bM, baseTitle, totalH };
        });

        let currY = centerY(fitted.totalH);
        if (coverTag) currY += addTagPill(pSlide, pptx, palette, fontFace, coverTag, boxX, currY, align === 'center', fitted.scale);
        pSlide.addText(fitted.tM.text, { x: boxX, y: currY, w: boxW, h: fitted.tM.h, fontSize: Math.max(24, fitted.baseTitle * fitted.scale), bold: true, color: palette.coverTitle || palette.title, align, fontFace, margin: 0 });
        currY += fitted.tM.h + 0.14;
        if (fitted.sM.text) {
          pSlide.addText(fitted.sM.text, { x: boxX, y: currY, w: boxW, h: fitted.sM.h, fontSize: Math.max(13, 21 * fitted.scale), bold: true, color: palette.accentSubtitle, align, fontFace, margin: 0 });
          currY += fitted.sM.h + 0.12;
        }
        if (fitted.dM.text) {
          pSlide.addText(fitted.dM.text, { x: boxX, y: currY, w: boxW, h: fitted.dM.h, fontSize: Math.max(11.5, 16.5 * fitted.scale), color: palette.subtitle, align, fontFace, margin: 0 });
          currY += fitted.dM.h + 0.12;
        }
        if (fitted.bM.text) {
          pSlide.addText(fitted.bM.text, { x: boxX, y: currY, w: boxW, h: fitted.bM.h, fontSize: Math.max(11, 16 * fitted.scale), color: palette.body || palette.subtitle, align, fontFace, margin: 0 });
        }
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 2. Closing / Thank You Slide ────────────────────────────
    if (
      lid === 'closing-thanks' ||
      layout === 'closing' ||
      getCleanTag(slide.tag) === 'THANK YOU' ||
      /thank\s*you/i.test(title)
    ) {
      const closingTag = kind === 'client' ? '' : getCleanTag(slide.tag, 'THANK YOU');
      const promptLine = copy.questionPrompt && copy.questionPrompt !== copy.subtitle ? copy.questionPrompt : '';

      const fitted = fitLayoutScale((scale) => {
        const tM = measureFullText(title || (kind === 'client' ? 'Thanks!' : 'THANK YOU'), Math.max(28, 56 * scale), 10.6, 1.1, true);
        const sM = copy.subtitle ? measureFullText(copy.subtitle, Math.max(13, 20 * scale), 9.8, 1.2, true) : { text: '', h: 0 };
        const pM = promptLine ? measureFullText(promptLine, Math.max(12, 18 * scale), 9.6, 1.22, true) : { text: '', h: 0 };
        const dM = copy.description ? measureFullText(copy.description, Math.max(11.5, 16.5 * scale), 9.8, 1.24, false) : { text: '', h: 0 };
        const bM = copy.body ? measureFullText(copy.body, Math.max(11, 16 * scale), 9.8, 1.24, false) : { text: '', h: 0 };
        const contactsH = kind === 'client' || slide.email || slide.phone || slide.website ? 0.72 : 0;
        const totalH = (closingTag ? 0.56 : 0) + tM.h + (sM.h ? sM.h + 0.14 : 0) + (pM.h ? pM.h + 0.12 : 0) + (dM.h ? dM.h + 0.12 : 0) + (bM.h ? bM.h + 0.12 : 0) + contactsH;
        return { scale, tM, sM, pM, dM, bM, contactsH, totalH };
      });

      let currY = centerY(fitted.totalH);
      if (closingTag) currY += addTagPill(pSlide, pptx, palette, fontFace, closingTag, 0, currY, true, fitted.scale);
      pSlide.addText(fitted.tM.text, { x: 1.36, y: currY, w: 10.6, h: fitted.tM.h, fontSize: Math.max(28, 56 * fitted.scale), bold: true, color: kind === 'client' ? palette.coverTitle : palette.accent, align: 'center', fontFace, margin: 0 });
      currY += fitted.tM.h + 0.14;
      if (fitted.sM.text) {
        pSlide.addText(fitted.sM.text, { x: 1.76, y: currY, w: 9.8, h: fitted.sM.h, fontSize: Math.max(13, 20 * fitted.scale), bold: true, color: palette.accentSubtitle, align: 'center', fontFace, margin: 0 });
        currY += fitted.sM.h + 0.12;
      }
      if (fitted.pM.text) {
        pSlide.addText(fitted.pM.text, { x: 1.86, y: currY, w: 9.6, h: fitted.pM.h, fontSize: Math.max(12, 18 * fitted.scale), bold: true, color: palette.title, align: 'center', fontFace, margin: 0 });
        currY += fitted.pM.h + 0.12;
      }
      if (fitted.dM.text) {
        pSlide.addText(fitted.dM.text, { x: 1.76, y: currY, w: 9.8, h: fitted.dM.h, fontSize: Math.max(11.5, 16.5 * fitted.scale), color: palette.subtitle, align: 'center', fontFace, margin: 0 });
        currY += fitted.dM.h + 0.12;
      }
      if (fitted.bM.text) {
        pSlide.addText(fitted.bM.text, { x: 1.76, y: currY, w: 9.8, h: fitted.bM.h, fontSize: Math.max(11, 16 * fitted.scale), color: palette.body || palette.subtitle, align: 'center', fontFace, margin: 0 });
        currY += fitted.bM.h + 0.18;
      }
      if (fitted.contactsH > 0) {
        const contacts = [
          { icon: '✉', text: slide.email || (kind === 'client' ? 'team@project.com' : '') },
          { icon: '☎', text: slide.phone || (kind === 'client' ? '+1 555 0192' : '') },
          { icon: '🌐', text: slide.website || (kind === 'client' ? 'yourwebsite.com' : '') },
        ].filter((c) => Boolean(c.text));
        if (contacts.length > 0) {
          const slotW = 3.55;
          const startX = (SLIDE_W - slotW * contacts.length) / 2;
          contacts.forEach((cItem, cIdx) => {
            const cx = startX + cIdx * slotW;
            pSlide.addShape(pptx.ShapeType.ellipse, { x: cx, y: currY + 0.08, w: 0.42, h: 0.42, fill: { color: 'A694FF' }, line: { color: '1E1B4B', width: 0.9, transparency: 55 } });
            pSlide.addText(cItem.icon, { x: cx, y: currY + 0.08, w: 0.42, h: 0.42, fontSize: 12.5, bold: true, color: '1E1B4B', align: 'center', valign: 'middle', fontFace, margin: 0 });
            pSlide.addText(cItem.text, { x: cx + 0.52, y: currY + 0.08, w: slotW - 0.62, h: 0.42, fontSize: 14.5, bold: true, color: palette.isDark ? 'FFFFFF' : '1E1B4B', valign: 'middle', fontFace, margin: 0 });
          });
        }
      }
      continue;
    }

    // ─── 3. Data Table Layout (`cohort-data-table` / `rows` & `columnHeaders`) ─
    if ((Array.isArray(slide.columnHeaders) && slide.columnHeaders.length > 0 && Array.isArray(slide.rows) && slide.rows.length > 0) || lid === 'cohort-data-table') {
      const headers = slide.columnHeaders || ['Category', 'Value', 'Notes'];
      const rowsData = slide.rows || [];
      const tableColHeaders = ['Group', ...headers];
      const tableRows = [
        tableColHeaders.map((h) => ({
          text: String(h),
          options: { fill: { color: palette.badgeBg }, color: palette.badgeText, bold: true, fontSize: 13.5, fontFace, align: 'left', valign: 'middle' },
        })),
        ...rowsData.map((r, rIdx) => {
          const cells = Array.isArray(r.cells) ? r.cells : [];
          const rowFill = rIdx % 2 === 0 ? palette.card : palette.pillBg;
          return [
            { text: String(r.rowLabel || `Row ${rIdx + 1}`), options: { fill: { color: rowFill }, color: palette.title, bold: true, fontSize: 12.5, fontFace, valign: 'middle' } },
            ...headers.map((_, cIdx) => ({
              text: String(cells[cIdx] ?? ''),
              options: { fill: { color: rowFill }, color: palette.subtitle, fontSize: 12.5, fontFace, valign: 'middle' },
            })),
          ];
        }),
      ];

      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'DATA SUMMARY'), title, copy, scale });
        const rowH = Math.max(0.4, Math.min(0.65, 3.6 / Math.max(tableRows.length, 2)));
        const tblH = tableRows.length * rowH;
        return { scale, hSpec, rowH, tblH, totalH: hSpec.totalH + 0.22 + tblH };
      });

      const startY = centerY(fitted.totalH);
      const tblY = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.18;
      pSlide.addTable(tableRows, {
        x: PAD_X,
        y: tblY,
        w: CONTENT_W,
        rowH: fitted.rowH,
        border: { type: 'solid', color: palette.cardBorder, pt: 1 },
        margin: [0.06, 0.1, 0.06, 0.1],
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 4. Pricing / Tier Plans Layout (`slide.plans`) ──────────
    if (Array.isArray(slide.plans) && slide.plans.length > 0) {
      const plans = slide.plans;
      const cols = Math.min(plans.length, 3);
      const rows = Math.ceil(plans.length / cols);
      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'PLANS'), title, copy, scale });
        const gap = 0.24;
        const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
        const featTextW = cardW - 0.56;
        let maxCardH = 2.2 * scale;
        plans.forEach((p) => {
          const feats = (p.features || []).map((f) => measureFullText(`• ${f}`, Math.max(10, 12.5 * scale), featTextW, 1.18, false).h);
          const ch = 1.4 * scale + feats.reduce((s, h) => s + h + 0.04, 0) + 0.2;
          maxCardH = Math.max(maxCardH, ch);
        });
        const gridH = rows * maxCardH + (rows - 1) * gap;
        return { scale, hSpec, cols, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.22 + gridH };
      });

      const startY = centerY(fitted.totalH);
      const cardsY = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
      plans.forEach((p, pIdx) => {
        const c = pIdx % fitted.cols;
        const r = Math.floor(pIdx / fitted.cols);
        const cx = PAD_X + c * (fitted.cardW + fitted.gap);
        const cy = cardsY + r * (fitted.maxCardH + fitted.gap);
        pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.3 }, rectRadius: 0.16 });
        pSlide.addText(String(p.tierName || `Plan ${pIdx + 1}`), { x: cx + 0.24, y: cy + 0.2, w: fitted.cardW - 0.48, h: 0.4, fontSize: 17 * fitted.scale, bold: true, color: palette.title, fontFace, margin: 0 });
        pSlide.addText(`${p.price || ''}${p.billingCycle || ''}`, { x: cx + 0.24, y: cy + 0.64, w: fitted.cardW - 0.48, h: 0.52, fontSize: 24 * fitted.scale, bold: true, color: palette.accent, fontFace, margin: 0 });
        const feats = Array.isArray(p.features) ? p.features : [];
        if (feats.length > 0) {
          pSlide.addText(
            feats.map((f) => ({ text: String(f), options: { bullet: true, fontSize: Math.max(10, 12.5 * fitted.scale), color: palette.subtitle, fontFace, paraSpaceAfter: 5 } })),
            { x: cx + 0.24, y: cy + 1.24, w: fitted.cardW - 0.48, h: fitted.maxCardH - 1.38, valign: 'top', margin: 0 }
          );
        }
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 5. Structured Narrative Subsections (`slide.subsections`) ─
    if (Array.isArray(slide.subsections) && slide.subsections.length > 0 && lid !== 'table-of-contents') {
      const subs = slide.subsections;
      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'DISCUSSION'), title, copy, scale });
        const cols = subs.length <= 2 ? subs.length : Math.min(subs.length, 3);
        const rows = Math.ceil(subs.length / cols);
        const gap = 0.24;
        const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
        const innerW = cardW - 0.48;
        let maxCardH = 1.6 * scale;
        subs.forEach((s) => {
          const shM = measureFullText(s.subheading || '', Math.max(12, 16 * scale), innerW, 1.16, true);
          const bH = (s.bullets || []).reduce((sum, b) => sum + measureFullText(b, Math.max(10, 13 * scale), innerW - 0.2, 1.18, false).h + 0.05, 0);
          maxCardH = Math.max(maxCardH, shM.h + bH + 0.52);
        });
        const gridH = rows * maxCardH + (rows - 1) * gap;
        return { scale, hSpec, cols, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.22 + gridH };
      });

      const startY = centerY(fitted.totalH);
      const gridTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
      subs.forEach((s, sIdx) => {
        const c = sIdx % fitted.cols;
        const r = Math.floor(sIdx / fitted.cols);
        const cx = PAD_X + c * (fitted.cardW + fitted.gap);
        const cy = gridTop + r * (fitted.maxCardH + fitted.gap);
        const shM = measureFullText(s.subheading || `Section ${sIdx + 1}`, Math.max(12, 16 * fitted.scale), fitted.cardW - 0.48, 1.16, true);
        pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.25 }, rectRadius: 0.16 });
        pSlide.addText(shM.text, { x: cx + 0.24, y: cy + 0.2, w: fitted.cardW - 0.48, h: shM.h, fontSize: Math.max(12, 16 * fitted.scale), bold: true, color: palette.accentSubtitle, fontFace, margin: 0 });
        const bullets = Array.isArray(s.bullets) ? s.bullets : [];
        if (bullets.length > 0) {
          pSlide.addText(
            bullets.map((b) => ({ text: String(b), options: { bullet: true, fontSize: Math.max(10, 13 * fitted.scale), color: palette.title, fontFace, paraSpaceAfter: 6 } })),
            { x: cx + 0.24, y: cy + 0.24 + shM.h + 0.06, w: fitted.cardW - 0.48, h: fitted.maxCardH - shM.h - 0.36, valign: 'top', margin: 0 }
          );
        }
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 6. Table of Contents / Agenda ───────────────────────────
    if (lid === 'table-of-contents' || lid === 'agenda' || getCleanTag(slide.tag) === 'AGENDA') {
      const sections =
        rawBullets.length > 0
          ? rawBullets
          : ['Executive Summary & Overview', 'Core Framework & Strategy', 'Key Analysis & Metrics', 'Outcomes & Next Steps'];

      if (kind === 'client') {
        const leftW = 6.95;
        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ showTag: false, title: title || 'Table of contents', copy, maxW: leftW, titleSize: 32, subSize: 16, descSize: 14, bodySize: 13.5, scale });
          const rowsLayout = measureFullBulletList(sections, leftW, scale);
          const leftH = hSpec.totalH + 0.18 + rowsLayout.totalH;
          return { scale, hSpec, rowsLayout, leftH, totalH: Math.max(leftH, 4.1) };
        });

        const lyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
        const listTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, lyStart, leftW) + 0.16;
        drawFullBulletList(pSlide, pptx, palette, fontFace, fitted.rowsLayout, PAD_X, listTop, leftW, 'number');

        const rx = 8.05;
        const rw = 4.6;
        const rh = 4.1;
        const ry = centerY(fitted.totalH) + (fitted.totalH - rh) / 2;
        pSlide.addShape(pptx.ShapeType.roundRect, { x: rx, y: ry, w: rw, h: rh, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.5 }, rectRadius: 0.2 });
        pSlide.addText('AGENDA TOPICS', { x: rx + 0.28, y: ry + 0.25, w: 2.7, h: 0.36, fontSize: 15, bold: true, color: palette.title, fontFace, margin: 0 });
        pSlide.addShape(pptx.ShapeType.roundRect, { x: rx + rw - 1.15, y: ry + 0.24, w: 0.88, h: 0.36, fill: { color: '1E1B4B' }, line: { color: '1E1B4B', transparency: 100 }, rectRadius: 0.08 });
        pSlide.addText('Guide', { x: rx + rw - 1.15, y: ry + 0.24, w: 0.88, h: 0.36, fontSize: 12.5, bold: true, color: 'A694FF', align: 'center', valign: 'middle', fontFace, margin: 0 });
        pSlide.addShape(pptx.ShapeType.line, { x: rx + 0.28, y: ry + 0.72, w: rw - 0.56, h: 0, line: { color: palette.cardBorder, width: 0.9 } });
        [
          { p: 'Part 01', v: 'Foundation', bg: palette.isDark ? '3B337A' : 'E5E0FE', valColor: palette.subtitle },
          { p: 'Part 02', v: 'Analysis', bg: palette.isDark ? '3B337A' : 'FEF4A4', valColor: palette.subtitle },
          { p: 'Part 03', v: 'Outcomes', bg: palette.isDark ? '3B337A' : 'DCFCE7', valColor: palette.isDark ? '6EE7B7' : '047857' },
        ].forEach((part, pIdx) => {
          const py = ry + 0.96 + pIdx * 1.0;
          pSlide.addShape(pptx.ShapeType.roundRect, { x: rx + 0.28, y: py, w: rw - 0.56, h: 0.8, fill: { color: part.bg }, line: { color: palette.cardBorder, width: 1 }, rectRadius: 0.12 });
          pSlide.addText(part.p, { x: rx + 0.48, y: py, w: 1.7, h: 0.8, fontSize: 15, bold: true, color: palette.title, valign: 'middle', fontFace, margin: 0 });
          pSlide.addText(part.v, { x: rx + 2.1, y: py, w: rw - 2.6, h: 0.8, fontSize: 14, bold: true, color: part.valColor, align: 'right', valign: 'middle', fontFace, margin: 0 });
        });
      } else {
        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'AGENDA'), title, copy, titleSize: 32, subSize: 16, descSize: 14.5, bodySize: 13.5, scale });
          const cols = 2;
          const rows = Math.ceil(sections.length / cols);
          const gap = 0.24;
          const cardW = (CONTENT_W - gap) / 2;
          let maxCardH = 1.2 * scale;
          sections.forEach((sec) => {
            const p = parseCardPoint(sec);
            const tM = measureFullText(p.title, Math.max(12, 16 * scale), cardW - 1.4, 1.15, true);
            const dM = p.detail ? measureFullText(p.detail, Math.max(10.5, 13 * scale), cardW - 1.4, 1.18, false) : { h: 0 };
            maxCardH = Math.max(maxCardH, tM.h + dM.h + 0.46);
          });
          const gridH = rows * maxCardH + (rows - 1) * gap;
          return { scale, hSpec, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.22 + gridH };
        });

        const startY = centerY(fitted.totalH);
        const gridTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
        sections.forEach((sec, sIdx) => {
          const p = parseCardPoint(sec);
          const col = sIdx % 2;
          const row = Math.floor(sIdx / 2);
          const cx = PAD_X + col * (fitted.cardW + fitted.gap);
          const cy = gridTop + row * (fitted.maxCardH + fitted.gap);
          pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.2 }, rectRadius: 0.16 });
          const bSize = 0.72 * Math.min(1, fitted.scale + 0.08);
          pSlide.addShape(pptx.ShapeType.roundRect, { x: cx + 0.24, y: cy + (fitted.maxCardH - bSize) / 2, w: bSize, h: bSize, fill: { color: palette.badgeBg }, line: { color: palette.badgeBg, transparency: 100 }, rectRadius: 0.14 });
          pSlide.addText(`0${sIdx + 1}`, { x: cx + 0.24, y: cy + (fitted.maxCardH - bSize) / 2, w: bSize, h: bSize, fontSize: 16 * fitted.scale, bold: true, color: palette.badgeText, align: 'center', valign: 'middle', fontFace, margin: 0 });
          const tx = cx + 0.24 + bSize + 0.22;
          const tw = fitted.cardW - (tx - cx) - 0.2;
          const tM = measureFullText(p.title, Math.max(12, 16 * fitted.scale), tw, 1.15, true);
          pSlide.addText(tM.text, { x: tx, y: p.detail ? cy + 0.22 : cy, w: tw, h: p.detail ? tM.h : fitted.maxCardH, fontSize: Math.max(12, 16 * fitted.scale), bold: true, color: palette.title, valign: p.detail ? 'top' : 'middle', fontFace, margin: 0 });
          if (p.detail) {
            pSlide.addText(p.detail, { x: tx, y: cy + 0.24 + tM.h, w: tw, h: fitted.maxCardH - tM.h - 0.34, fontSize: Math.max(10.5, 13 * fitted.scale), color: palette.subtitle, valign: 'top', fontFace, margin: 0 });
          }
        });
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 7. Section Divider ──────────────────────────────────────
    if (lid === 'section-divider') {
      const numText = String(slide.sectionNumber || '01');
      const fitted = fitLayoutScale((scale) => {
        const tM = measureFullText(title || 'Section', Math.max(24, 40 * scale), 10.2, 1.15, true);
        const sM = copy.subtitle ? measureFullText(copy.subtitle, Math.max(13, 19 * scale), 9.6, 1.22, true) : { text: '', h: 0 };
        const dM = copy.description ? measureFullText(copy.description, Math.max(11.5, 16.5 * scale), 9.6, 1.22, false) : { text: '', h: 0 };
        const bM = copy.body ? measureFullText(copy.body, Math.max(11, 15.5 * scale), 9.6, 1.22, false) : { text: '', h: 0 };
        return { scale, tM, sM, dM, bM, totalH: 1.22 + tM.h + (sM.h ? sM.h + 0.14 : 0) + (dM.h ? dM.h + 0.12 : 0) + (bM.h ? bM.h + 0.12 : 0) };
      });
      let currY = centerY(fitted.totalH);
      pSlide.addText(numText, { x: 1.0, y: currY, w: 11.33, h: 1.15, fontSize: 66 * fitted.scale, bold: true, color: palette.accent, align: 'center', fontFace, margin: 0 });
      currY += 1.2;
      pSlide.addText(fitted.tM.text, { x: 1.56, y: currY, w: 10.2, h: fitted.tM.h, fontSize: Math.max(24, 40 * fitted.scale), bold: true, color: palette.title, align: 'center', fontFace, margin: 0 });
      currY += fitted.tM.h + 0.14;
      if (fitted.sM.text) {
        pSlide.addText(fitted.sM.text, { x: 1.86, y: currY, w: 9.6, h: fitted.sM.h, fontSize: Math.max(13, 19 * fitted.scale), bold: true, color: palette.accentSubtitle, align: 'center', fontFace, margin: 0 });
        currY += fitted.sM.h + 0.12;
      }
      if (fitted.dM.text) {
        pSlide.addText(fitted.dM.text, { x: 1.86, y: currY, w: 9.6, h: fitted.dM.h, fontSize: Math.max(11.5, 16.5 * fitted.scale), color: palette.subtitle, align: 'center', fontFace, margin: 0 });
        currY += fitted.dM.h + 0.12;
      }
      if (fitted.bM.text) {
        pSlide.addText(fitted.bM.text, { x: 1.86, y: currY, w: 9.6, h: fitted.bM.h, fontSize: Math.max(11, 15.5 * fitted.scale), color: palette.body || palette.subtitle, align: 'center', fontFace, margin: 0 });
      }
      continue;
    }

    // ─── 8. One Column List (Client Review & Structured List) ────
    if (lid === 'one-column-list') {
      const items =
        rawBullets.length > 0
          ? rawBullets
          : ['Strategic alignment across all cross-functional teams', 'Accelerated execution with continuous validation', 'Structured deliverables ready for stakeholder rollout'];
      const leftW = 6.95;
      const rightX = 8.05;
      const rightW = 4.6;

      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ showTag: false, title, copy, maxW: leftW, titleSize: 32, subSize: 17, descSize: 15, bodySize: 14, scale });
        const rowsLayout = measureFullBulletList(items, leftW, scale);
        const leftH = hSpec.totalH + 0.18 + rowsLayout.totalH;
        const rightH = Math.max(3.6, Math.min(4.6, leftH));
        return { scale, hSpec, rowsLayout, leftH, rightH, totalH: Math.max(leftH, rightH) };
      });

      const lyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
      const rowsTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, lyStart, leftW) + 0.14;
      drawFullBulletList(pSlide, pptx, palette, fontFace, fitted.rowsLayout, PAD_X, rowsTop, leftW, 'check');

      const ry = centerY(fitted.totalH) + (fitted.totalH - fitted.rightH) / 2;
      const rightPng = hasExplicitVisual ? await renderCoverRoundedPng(slide, rightW, fitted.rightH, { borderHex: palette.cardBorder }) : null;
      if (rightPng) {
        pSlide.addImage({ data: rightPng, x: rightX, y: ry, w: rightW, h: fitted.rightH });
      } else {
        pSlide.addShape(pptx.ShapeType.roundRect, { x: rightX, y: ry, w: rightW, h: fitted.rightH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.5 }, rectRadius: 0.2 });
        pSlide.addText('CORE FOCUS', { x: rightX + 0.28, y: ry + 0.28, w: 3.0, h: 0.36, fontSize: 15, bold: true, color: palette.title, fontFace, margin: 0 });
        pSlide.addShape(pptx.ShapeType.ellipse, { x: rightX + rightW - 0.44, y: ry + 0.36, w: 0.18, h: 0.18, fill: { color: 'A694FF' }, line: { color: 'A694FF', transparency: 100 } });
        pSlide.addShape(pptx.ShapeType.line, { x: rightX + 0.28, y: ry + 0.74, w: rightW - 0.56, h: 0, line: { color: palette.cardBorder, width: 0.9 } });
        [
          { label: 'Priority 1: Core Framework', bg: palette.isDark ? '3B337A' : 'E5E0FE' },
          { label: 'Priority 2: Execution', bg: palette.isDark ? '3B337A' : 'FEF4A4' },
        ].forEach((pItem, pIdx) => {
          const py = ry + 1.0 + pIdx * 1.02;
          pSlide.addShape(pptx.ShapeType.roundRect, { x: rightX + 0.28, y: py, w: rightW - 0.56, h: 0.82, fill: { color: pItem.bg }, line: { color: palette.cardBorder, width: 1 }, rectRadius: 0.12 });
          pSlide.addText(pItem.label, { x: rightX + 0.46, y: py, w: rightW - 0.92, h: 0.82, fontSize: 15, bold: true, color: palette.title, valign: 'middle', fontFace, margin: 0 });
        });
        pSlide.addText('Verified', { x: rightX + 0.28, y: ry + fitted.rightH - 0.48, w: rightW - 0.56, h: 0.28, fontSize: 13, bold: true, color: palette.subtitle, align: 'right', fontFace, margin: 0 });
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 9. Photo Showcase (Client Review) ───────────────────────
    if (lid === 'photo-showcase') {
      const leftW = 6.0;
      const rightX = 7.12;
      const rightW = 5.53;
      const rightH = 3.68;

      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ showTag: false, title, copy, maxW: leftW, titleSize: 32, subSize: 17.5, descSize: 15.5, bodySize: 14.5, scale });
        const rowsLayout = rawBullets.length > 0 ? measureFullBulletList(rawBullets, leftW, scale) : { rows: [], totalH: 0 };
        const leftH = hSpec.totalH + (rowsLayout.totalH ? 0.16 + rowsLayout.totalH : 0);
        return { scale, hSpec, rowsLayout, leftH, totalH: Math.max(leftH, rightH) };
      });

      const lyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
      const afterH = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, lyStart, leftW);
      if (fitted.rowsLayout.rows.length > 0) {
        drawFullBulletList(pSlide, pptx, palette, fontFace, fitted.rowsLayout, PAD_X, afterH + 0.12, leftW, 'dot');
      }

      const ry = centerY(fitted.totalH) + (fitted.totalH - rightH) / 2;
      const imgPng = await renderCoverRoundedPng(slide, rightW, rightH, {
        allowCuratedFallback: true,
        borderHex: palette.isDark ? 'C6BFEA' : '1E1B4B',
        borderAlpha: 0.45,
      });
      if (imgPng) {
        pSlide.addImage({ data: imgPng, x: rightX, y: ry, w: rightW, h: rightH });
      } else {
        drawVectorVisualMockup(pSlide, pptx, slide, palette, rightX, ry, rightW, rightH);
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 10. Multi-Column Overview / Comparison / 2- or 3-Col Cards ─
    if (
      lid === 'two-column-overview' ||
      lid === 'three-column-case-overview' ||
      lid === 'three-ideas-grid' ||
      layout === 'comparison' ||
      layout === 'two-column' ||
      layout === 'three-column'
    ) {
      const items =
        rawBullets.length > 0
          ? rawBullets
          : ['Strategic Context: Baseline criteria and market environment', 'Execution Framework: Scalable systems and delivery', 'Clinical Significance: Measurable outcome advantages'];
      const defaultCols = lid === 'three-column-case-overview' || lid === 'three-ideas-grid' || layout === 'three-column' ? 3 : 2;
      const cols = items.length >= 3 && defaultCols === 2 ? (items.length === 4 ? 2 : 3) : Math.min(defaultCols, Math.max(items.length, 1));
      const isCheckBadge = layout === 'comparison' || layout === 'two-column' || layout === 'three-column';

      const fitted = fitLayoutScale((scale) => {
        const defaultTag = lid === 'two-column-overview' ? (kind === 'case' ? 'CASE BACKGROUND' : 'OVERVIEW') : lid === 'three-column-case-overview' ? 'CASE PRESENTATION' : cols === 3 ? 'CORE PILLARS' : 'COMPARISON';
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, defaultTag), title, copy, titleSize: 31, subSize: 16.5, descSize: 15, bodySize: 14, scale });
        const rows = Math.ceil(items.length / cols);
        const gap = 0.24;
        const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
        const innerW = cardW - 0.48;
        let maxCardH = 1.45 * scale;
        items.forEach((it) => {
          const p = parseCardPoint(it);
          const tM = measureFullText(p.title, Math.max(12, 16.5 * scale), innerW - 0.65, 1.15, true);
          const dM = p.detail ? measureFullText(p.detail, Math.max(10.5, 13.5 * scale), innerW, 1.2, false) : { h: 0 };
          const headerPart = Math.max(0.52 * scale, tM.h);
          maxCardH = Math.max(maxCardH, headerPart + (dM.h ? dM.h + 0.14 : 0) + 0.44);
        });
        const gridH = rows * maxCardH + (rows - 1) * gap;
        return { scale, hSpec, cols, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.24 + gridH };
      });

      const startY = centerY(fitted.totalH);
      const cardsY = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
      items.forEach((item, cIdx) => {
        const p = parseCardPoint(item);
        const c = cIdx % fitted.cols;
        const r = Math.floor(cIdx / fitted.cols);
        const cx = PAD_X + c * (fitted.cardW + fitted.gap);
        const cy = cardsY + r * (fitted.maxCardH + fitted.gap);

        pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.25 }, rectRadius: 0.16 });
        const bSize = 0.5 * Math.min(1, fitted.scale + 0.08);
        pSlide.addShape(pptx.ShapeType.ellipse, { x: cx + 0.22, y: cy + 0.22, w: bSize, h: bSize, fill: { color: palette.badgeBg }, line: { color: palette.badgeBg, transparency: 100 } });
        pSlide.addText(isCheckBadge ? '✓' : `0${cIdx + 1}`, { x: cx + 0.22, y: cy + 0.22, w: bSize, h: bSize, fontSize: 13 * fitted.scale, bold: true, color: palette.badgeText, align: 'center', valign: 'middle', fontFace, margin: 0 });
        const tx = cx + 0.22 + bSize + 0.14;
        const tw = fitted.cardW - (tx - cx) - 0.2;
        const tM = measureFullText(p.title, Math.max(12, 16.5 * fitted.scale), tw, 1.15, true);
        const titleBoxH = Math.max(bSize, tM.h);
        pSlide.addText(tM.text, { x: tx, y: cy + 0.22, w: tw, h: p.detail ? titleBoxH : fitted.maxCardH - 0.44, fontSize: Math.max(12, 16.5 * fitted.scale), bold: true, color: palette.title, valign: p.detail ? 'middle' : 'middle', fontFace, margin: 0 });
        if (p.detail) {
          const dy = cy + 0.26 + titleBoxH + 0.08;
          pSlide.addText(p.detail, { x: cx + 0.24, y: dy, w: fitted.cardW - 0.48, h: fitted.maxCardH - (dy - cy) - 0.16, fontSize: Math.max(10.5, 13.5 * fitted.scale), color: palette.subtitle, valign: 'top', fontFace, margin: 0 });
        }
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 11. Single Percentage / Big Number Highlight ────────────
    if (
      lid === 'single-percentage-highlight' ||
      lid === 'big-number-highlight' ||
      Boolean(slide.percentage) ||
      (slide.number && !lid.includes('timing'))
    ) {
      const statVal = String(slide.percentage || slide.number || '88.5%');
      const statLabel = String(slide.label || (kind === 'case' ? 'Clinical Primary Outcome' : 'Key Performance Driver'));
      const cleanTag = getCleanTag(slide.tag, kind === 'case' ? 'CLINICAL BENCHMARK' : 'KEY METRIC');

      const fitted = fitLayoutScale((scale) => {
        const tM = measureFullText(title, Math.max(18, 30 * scale), 10.4, 1.15, true);
        const sM = copy.subtitle ? measureFullText(copy.subtitle, Math.max(12, 17 * scale), 9.8, 1.22, true) : { text: '', h: 0 };
        const dM = copy.description ? measureFullText(copy.description, Math.max(11, 15.5 * scale), 9.8, 1.22, false) : { text: '', h: 0 };
        const bM = copy.body ? measureFullText(copy.body, Math.max(10.5, 14.5 * scale), 9.8, 1.22, false) : { text: '', h: 0 };
        const totalH = (cleanTag ? 0.54 : 0) + 1.38 * scale + 0.44 + (tM.h ? tM.h + 0.12 : 0) + (sM.h ? sM.h + 0.1 : 0) + (dM.h ? dM.h + 0.1 : 0) + (bM.h ? bM.h + 0.1 : 0);
        return { scale, tM, sM, dM, bM, totalH };
      });

      let currY = centerY(fitted.totalH);
      if (cleanTag) currY += addTagPill(pSlide, pptx, palette, fontFace, cleanTag, 0, currY, true, fitted.scale);
      const bigH = 1.3 * fitted.scale;
      pSlide.addText(statVal, { x: 1.0, y: currY, w: 11.33, h: bigH, fontSize: Math.max(42, 74 * fitted.scale), bold: true, color: palette.accent, align: 'center', fontFace, margin: 0 });
      currY += bigH + 0.08;
      pSlide.addText(statLabel.toUpperCase(), { x: 1.4, y: currY, w: 10.53, h: 0.4, fontSize: Math.max(13, 17.5 * fitted.scale), bold: true, color: palette.title, align: 'center', fontFace, margin: 0 });
      currY += 0.46;
      if (fitted.tM.text) {
        pSlide.addText(fitted.tM.text, { x: 1.46, y: currY, w: 10.4, h: fitted.tM.h, fontSize: Math.max(18, 30 * fitted.scale), bold: true, color: palette.title, align: 'center', fontFace, margin: 0 });
        currY += fitted.tM.h + 0.12;
      }
      if (fitted.sM.text) {
        pSlide.addText(fitted.sM.text, { x: 1.76, y: currY, w: 9.8, h: fitted.sM.h, fontSize: Math.max(12, 17 * fitted.scale), bold: true, color: palette.accentSubtitle, align: 'center', fontFace, margin: 0 });
        currY += fitted.sM.h + 0.1;
      }
      if (fitted.dM.text) {
        pSlide.addText(fitted.dM.text, { x: 1.76, y: currY, w: 9.8, h: fitted.dM.h, fontSize: Math.max(11, 15.5 * fitted.scale), color: palette.subtitle, align: 'center', fontFace, margin: 0 });
        currY += fitted.dM.h + 0.1;
      }
      if (fitted.bM.text) {
        pSlide.addText(fitted.bM.text, { x: 1.76, y: currY, w: 9.8, h: fitted.bM.h, fontSize: Math.max(10.5, 14.5 * fitted.scale), color: palette.body || palette.subtitle, align: 'center', fontFace, margin: 0 });
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 12. 4-Quadrant / SWOT / 6-Card Grid ─────────────────────
    if (
      lid === 'four-quadrant-discussion' ||
      lid === 'four-ideas-grid' ||
      lid === 'six-card-conclusion-grid' ||
      lid === 'six-ideas-grid' ||
      lid === 'swot-analysis' ||
      (Array.isArray(slide.quadrants) && slide.quadrants.length > 0)
    ) {
      const isSix = lid === 'six-card-conclusion-grid' || lid === 'six-ideas-grid';
      const quads =
        Array.isArray(slide.quadrants) && slide.quadrants.length > 0
          ? slide.quadrants
          : rawBullets.length > 0
          ? rawBullets.map((it, qIdx) => {
              const p = parseCardPoint(it);
              return { letter: (typeof it === 'object' && it?.letter) || (isSix ? String(qIdx + 1) : `0${qIdx + 1}`), label: p.title || `Item ${qIdx + 1}`, description: p.detail || '' };
            })
          : lid === 'swot-analysis'
          ? [
              { letter: 'S', label: 'Strengths', description: 'Proprietary core technology' },
              { letter: 'W', label: 'Weaknesses', description: 'Early-stage brand distribution' },
              { letter: 'O', label: 'Opportunities', description: 'Rapidly growing market adoption' },
              { letter: 'T', label: 'Threats', description: 'Established legacy competition' },
            ]
          : [
              { letter: '01', label: 'Primary Assessment', description: 'Baseline diagnostic parameters' },
              { letter: '02', label: 'System Architecture', description: 'Execution framework mechanics' },
              { letter: '03', label: 'Operational Impact', description: 'Productivity & risk reduction' },
              { letter: '04', label: 'Strategic Rollout', description: 'Phased long-term scaling' },
            ];

      const cols = isSix || quads.length > 4 ? 3 : 2;
      const defaultTag = lid === 'swot-analysis' ? 'SWOT' : isSix ? (kind === 'case' ? 'CONCLUSIONS' : 'DELIVERABLES') : kind === 'case' ? 'DIAGNOSTIC WORKUP' : 'KEY GOALS';

      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, defaultTag), title, copy, titleSize: 30, subSize: 16, descSize: 14.5, bodySize: 13.5, scale });
        const rows = Math.ceil(quads.length / cols);
        const gap = 0.22;
        const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
        const innerW = cardW - 0.44;
        let maxCardH = (cols === 3 ? 1.4 : 1.5) * scale;
        quads.forEach((q) => {
          const labelStr = isSix ? String(q.label || '') : String(q.label || '').toUpperCase();
          const tM = measureFullText(labelStr, Math.max(11, (cols === 3 ? 14.5 : 15.5) * scale), innerW - 0.6, 1.15, true);
          const dM = q.description ? measureFullText(q.description, Math.max(10, (cols === 3 ? 12.5 : 13.5) * scale), innerW, 1.18, false) : { h: 0 };
          maxCardH = Math.max(maxCardH, Math.max(0.46, tM.h) + dM.h + 0.46);
        });
        const gridH = rows * maxCardH + (rows - 1) * gap;
        return { scale, hSpec, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.2 + gridH };
      });

      const startY = centerY(fitted.totalH);
      const gridTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.18;
      quads.forEach((q, qIdx) => {
        const c = qIdx % cols;
        const r = Math.floor(qIdx / cols);
        const cx = PAD_X + c * (fitted.cardW + fitted.gap);
        const cy = gridTop + r * (fitted.maxCardH + fitted.gap);
        const bSize = 0.46 * Math.min(1, fitted.scale + 0.08);

        pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.2 }, rectRadius: 0.16 });
        pSlide.addShape(pptx.ShapeType.ellipse, { x: cx + 0.2, y: cy + 0.2, w: bSize, h: bSize, fill: { color: palette.badgeBg }, line: { color: palette.badgeBg, transparency: 100 } });
        pSlide.addText(String(q.letter || (isSix ? qIdx + 1 : `0${qIdx + 1}`)), { x: cx + 0.2, y: cy + 0.2, w: bSize, h: bSize, fontSize: 12 * fitted.scale, bold: true, color: palette.badgeText, align: 'center', valign: 'middle', fontFace, margin: 0 });
        const labelStr = isSix ? String(q.label || '') : String(q.label || '').toUpperCase();
        const tx = cx + 0.2 + bSize + 0.12;
        const tw = fitted.cardW - (tx - cx) - 0.18;
        const tM = measureFullText(labelStr, Math.max(11, (cols === 3 ? 14.5 : 15.5) * fitted.scale), tw, 1.15, true);
        const titleH = Math.max(bSize, tM.h);
        pSlide.addText(tM.text, { x: tx, y: cy + 0.2, w: tw, h: titleH, fontSize: Math.max(11, (cols === 3 ? 14.5 : 15.5) * fitted.scale), bold: true, color: palette.title, valign: 'middle', fontFace, margin: 0 });
        if (q.description) {
          const dy = cy + 0.24 + titleH + 0.06;
          pSlide.addText(String(q.description), { x: cx + 0.22, y: dy, w: fitted.cardW - 0.44, h: fitted.maxCardH - (dy - cy) - 0.14, fontSize: Math.max(10, (cols === 3 ? 12.5 : 13.5) * fitted.scale), color: palette.subtitle, valign: 'top', fontFace, margin: 0 });
        }
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 13. Expected Growth / Bar Chart Statistics ──────────────
    if (lid === 'expected-growth' || lid === 'bar-chart-statistics' || slide.chartData?.type === 'vertical-bar' || slide.chart?.bars) {
      const bars = slide.chartData?.bars || slide.chart?.bars || [
        { period: '2024', value: 1.2 },
        { period: '2025', value: 3.5 },
        { period: '2026', value: 7.8 },
        { period: '2027', value: 15.0 },
        { period: '2028', value: 28.5 },
      ];
      const maxVal = Math.max(...bars.map((b) => Number(b.value) || 0), 1);
      const kpis = slide.kpis || slide.chartData?.kpis || [];
      const unitLabel = slide.chart?.unit || slide.chartData?.unit || '';

      const fitted = fitLayoutScale((scale) => {
        const hW = kpis.length > 0 ? 7.6 : CONTENT_W;
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, kind === 'case' ? 'STATISTICS' : 'GROWTH'), title, copy, maxW: hW, titleSize: 30, subSize: 15.5, descSize: 14, bodySize: 13.5, scale });
        const chartH = Math.max(2.6, 3.45 * scale);
        return { scale, hSpec, hW, chartH, totalH: hSpec.totalH + 0.24 + chartH };
      });

      const startY = centerY(fitted.totalH);
      const chartY = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, fitted.hW) + 0.2;

      if (kpis.length > 0) {
        const kpiCols = Math.min(kpis.length, 2);
        kpis.forEach((kpi, kIdx) => {
          const col = kIdx % kpiCols;
          const row = Math.floor(kIdx / kpiCols);
          const kw = 1.95;
          const kx = SLIDE_W - PAD_X - (kpiCols - col) * (kw + 0.12) + 0.12;
          const ky = startY + 0.15 + row * 0.62;
          pSlide.addShape(pptx.ShapeType.roundRect, { x: kx, y: ky, w: kw, h: 0.52, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.2 }, rectRadius: 0.1 });
          pSlide.addText(`${kpi.label}: ${kpi.value}`, { x: kx + 0.08, y: ky, w: kw - 0.16, h: 0.52, fontSize: 12.5, bold: true, color: palette.title, align: 'center', valign: 'middle', fontFace, margin: 0 });
        });
      }

      pSlide.addShape(pptx.ShapeType.roundRect, { x: PAD_X, y: chartY, w: CONTENT_W, h: fitted.chartH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.3 }, rectRadius: 0.18 });
      if (unitLabel) {
        pSlide.addText(String(unitLabel), { x: PAD_X + 0.26, y: chartY + 0.14, w: 3.0, h: 0.28, fontSize: 11.5, bold: true, color: palette.subtitle, fontFace, margin: 0 });
      }

      const barCount = Math.max(bars.length, 1);
      const plotW = CONTENT_W - 1.0;
      const slotW = plotW / barCount;
      const barW = Math.min(1.4, slotW * 0.62);
      const barBottomY = chartY + fitted.chartH - 0.54;
      const maxBarH = fitted.chartH - 1.2;

      bars.forEach((b, bIdx) => {
        const val = Number(b.value) || 0;
        const barH = Math.max(0.28, (val / maxVal) * maxBarH);
        const bx = PAD_X + 0.5 + bIdx * slotW + (slotW - barW) / 2;
        const by = barBottomY - barH;
        pSlide.addText(String(val), { x: bx - 0.25, y: by - 0.34, w: barW + 0.5, h: 0.3, fontSize: 13, bold: true, color: palette.subtitle, align: 'center', fontFace, margin: 0 });
        pSlide.addShape(pptx.ShapeType.roundRect, { x: bx, y: by, w: barW, h: barH, fill: { color: palette.accent }, line: { color: palette.accent, transparency: 100 }, rectRadius: 0.08 });
        pSlide.addText(String(b.period || b.label || ''), { x: bx - 0.3, y: barBottomY + 0.06, w: barW + 0.6, h: 0.36, fontSize: 13, bold: true, color: palette.title, align: 'center', fontFace, margin: 0 });
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 14. Investment Pie Chart ────────────────────────────────
    if (lid === 'investment-pie-chart' || slide.chartData?.type === 'pie' || (Array.isArray(slide.slices) && slide.slices.length > 0)) {
      const slices = slide.slices || slide.chartData?.slices || [
        { label: 'Engineering', percentage: 50, amount: '$2.5M' },
        { label: 'Growth', percentage: 30, amount: '$1.5M' },
        { label: 'Operations', percentage: 20, amount: '$1.0M' },
      ];
      const cols = Math.min(slices.length, 4);
      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'INVESTMENT'), title, copy, titleSize: 31, subSize: 16, descSize: 14.5, bodySize: 13.5, scale });
        const rows = Math.ceil(slices.length / cols);
        const gap = 0.24;
        const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
        let maxCardH = 2.15 * scale;
        slices.forEach((s) => {
          const lM = measureFullText(String(s.label || ''), Math.max(12, 17 * scale), cardW - 0.48, 1.15, true);
          maxCardH = Math.max(maxCardH, 1.1 * scale + lM.h + (s.amount ? 0.48 : 0.2));
        });
        const gridH = rows * maxCardH + (rows - 1) * gap;
        return { scale, hSpec, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.22 + gridH };
      });

      const startY = centerY(fitted.totalH);
      const cardsY = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
      slices.forEach((s, sIdx) => {
        const c = sIdx % cols;
        const r = Math.floor(sIdx / cols);
        const cx = PAD_X + c * (fitted.cardW + fitted.gap);
        const cy = cardsY + r * (fitted.maxCardH + fitted.gap);
        pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.3 }, rectRadius: 0.18 });
        pSlide.addText(`${s.percentage}%`, { x: cx + 0.26, y: cy + 0.26, w: fitted.cardW - 0.52, h: 0.82 * fitted.scale, fontSize: Math.max(24, 38 * fitted.scale), bold: true, color: palette.accent, fontFace, margin: 0 });
        const lM = measureFullText(String(s.label || ''), Math.max(12, 17 * fitted.scale), fitted.cardW - 0.52, 1.15, true);
        pSlide.addText(lM.text, { x: cx + 0.26, y: cy + 0.26 + 0.86 * fitted.scale, w: fitted.cardW - 0.52, h: lM.h, fontSize: Math.max(12, 17 * fitted.scale), bold: true, color: palette.title, fontFace, margin: 0 });
        if (s.amount) {
          pSlide.addText(String(s.amount), { x: cx + 0.26, y: cy + 0.3 + 0.86 * fitted.scale + lM.h, w: fitted.cardW - 0.52, h: 0.4, fontSize: Math.max(11, 14.5 * fitted.scale), color: palette.subtitle, fontFace, margin: 0 });
        }
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 15. Multi-Metric KPI Cards & 3-Metrics Portrait ─────────
    const isMetricsLayout =
      lid === 'traction-metrics' ||
      lid === 'kpi-metrics-highlight' ||
      lid === 'three-metrics-portrait' ||
      slide.chartData?.type === 'metrics' ||
      (Array.isArray(slide.metrics) && slide.metrics.length > 0);

    if (isMetricsLayout) {
      const metrics = normalizeSlideMetrics(slide, null);
      const isPortrait = lid === 'three-metrics-portrait' && hasExplicitVisual;

      if (isPortrait) {
        const leftW = 7.4;
        const rightX = 8.45;
        const rightW = 4.2;
        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, kind === 'case' ? 'CLINICAL METRICS' : 'TRACTION'), title, copy, maxW: leftW, titleSize: 28, subSize: 15, descSize: 13.5, bodySize: 13, scale });
          const gapY = 0.16 * scale;
          const cards = metrics.map((m) => {
            const labelW = m.secondaryPercentage ? leftW - 3.65 : leftW - 2.15;
            const lM = measureFullText(m.label, Math.max(11.5, 15.5 * scale), labelW, 1.15, true);
            const dM = m.description ? measureFullText(m.description, Math.max(10, 13 * scale), labelW, 1.18, false) : { h: 0 };
            const cardH = Math.max(0.92 * scale, lM.h + dM.h + 0.34);
            return { m, lM, dM, labelW, cardH };
          });
          const cardsH = cards.reduce((s, c) => s + c.cardH, 0) + Math.max(0, cards.length - 1) * gapY;
          const leftTotalH = hSpec.totalH + 0.16 + cardsH;
          const rightH = Math.max(3.8, Math.min(5.0, leftTotalH));
          return { scale, hSpec, cards, gapY, leftTotalH, rightH, totalH: Math.max(leftTotalH, rightH) };
        });

        const lyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.leftTotalH) / 2;
        let currY = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, lyStart, leftW) + 0.14;
        fitted.cards.forEach((c, mIdx) => {
          const { m, lM, labelW, cardH } = c;
          pSlide.addShape(pptx.ShapeType.roundRect, { x: PAD_X, y: currY, w: leftW, h: cardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.2 }, rectRadius: 0.14 });
          pSlide.addText(m.primaryStat || `#${mIdx + 1}`, { x: PAD_X + 0.22, y: currY, w: 1.72, h: cardH, fontSize: Math.max(18, 24 * fitted.scale), bold: true, color: palette.accent, valign: 'middle', fontFace, margin: 0 });
          const textX = PAD_X + 2.02;
          if (m.description) {
            pSlide.addText(lM.text, { x: textX, y: currY + 0.16, w: labelW, h: lM.h, fontSize: Math.max(11.5, 15.5 * fitted.scale), bold: true, color: palette.title, fontFace, margin: 0 });
            pSlide.addText(m.description, { x: textX, y: currY + 0.18 + lM.h, w: labelW, h: cardH - lM.h - 0.26, fontSize: Math.max(10, 13 * fitted.scale), color: palette.subtitle, valign: 'top', fontFace, margin: 0 });
          } else {
            pSlide.addText(lM.text, { x: textX, y: currY, w: labelW, h: cardH, fontSize: Math.max(11.5, 15.5 * fitted.scale), bold: true, color: palette.title, valign: 'middle', fontFace, margin: 0 });
          }
          if (m.secondaryPercentage) {
            const dW = Math.min(1.45, Math.max(0.85, m.secondaryPercentage.length * 0.11 + 0.28));
            pSlide.addShape(pptx.ShapeType.roundRect, { x: PAD_X + leftW - dW - 0.2, y: currY + (cardH - 0.36) / 2, w: dW, h: 0.36, fill: { color: palette.deltaBg }, line: { color: palette.deltaBorder, width: 0.9 }, rectRadius: 0.18 });
            pSlide.addText(m.secondaryPercentage, { x: PAD_X + leftW - dW - 0.2, y: currY + (cardH - 0.36) / 2, w: dW, h: 0.36, fontSize: 11.5, bold: true, color: palette.deltaText, align: 'center', valign: 'middle', fontFace, margin: 0 });
          }
          currY += cardH + fitted.gapY;
        });

        const ry = centerY(fitted.totalH) + (fitted.totalH - fitted.rightH) / 2;
        const portraitPng = await renderCoverRoundedPng(slide, rightW, fitted.rightH, { borderHex: palette.cardBorder });
        if (portraitPng) {
          pSlide.addImage({ data: portraitPng, x: rightX, y: ry, w: rightW, h: fitted.rightH });
        } else {
          drawVectorVisualMockup(pSlide, pptx, slide, palette, rightX, ry, rightW, fitted.rightH);
        }
      } else {
        const count = metrics.length || 1;
        const cols = count === 1 ? 1 : count === 2 || count === 4 ? 2 : 3;
        const rows = Math.ceil(count / cols);
        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, kind === 'case' ? 'CLINICAL METRICS' : kind === 'client' ? 'METRICS' : 'TRACTION'), title, copy, titleSize: rows > 1 ? 28 : 32, subSize: 15.5, descSize: 14, bodySize: 13.5, scale });
          const gap = rows > 1 ? 0.2 : 0.26;
          const cardW = (CONTENT_W - (cols - 1) * gap) / cols;
          let maxCardH = (rows > 1 ? 1.75 : 2.3) * scale;
          metrics.forEach((m) => {
            const stackDelta = Boolean(m.secondaryPercentage) && (m.secondaryPercentage.length > 7 || m.primaryStat.length > 6 || metrics.length >= 3);
            const lM = measureFullText(m.label, Math.max(11.5, 16 * scale), cardW - 0.48, 1.15, true);
            const dM = m.description ? measureFullText(m.description, Math.max(10, 13 * scale), cardW - 0.48, 1.18, false) : { h: 0 };
            const topH = (stackDelta ? 1.25 : 0.84) * scale;
            maxCardH = Math.max(maxCardH, topH + lM.h + dM.h + 0.34);
          });
          const gridH = rows * maxCardH + (rows - 1) * gap;
          return { scale, hSpec, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.22 + gridH };
        });

        const startY = centerY(fitted.totalH);
        const cardsTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
        metrics.forEach((m, mIdx) => {
          const c = mIdx % cols;
          const r = Math.floor(mIdx / cols);
          const cx = PAD_X + c * (fitted.cardW + fitted.gap);
          const cy = cardsTop + r * (fitted.maxCardH + fitted.gap);
          pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.3 }, rectRadius: 0.18 });

          const statStr = m.primaryStat || `#${mIdx + 1}`;
          const deltaStr = m.secondaryPercentage || '';
          const stackDelta = Boolean(deltaStr) && (deltaStr.length > 7 || statStr.length > 6 || metrics.length >= 3);
          const statSize = Math.max(20, (rows > 1 ? 26 : 32) * fitted.scale);
          pSlide.addText(statStr, { x: cx + 0.24, y: cy + 0.2, w: stackDelta || !deltaStr ? fitted.cardW - 0.48 : fitted.cardW - 1.7, h: 0.56 * fitted.scale, fontSize: statSize, bold: true, color: palette.accent, valign: 'top', fontFace, margin: 0 });

          let nextTop = cy + 0.84 * fitted.scale;
          if (deltaStr) {
            const dW = Math.min(fitted.cardW - 0.48, Math.max(0.9, deltaStr.length * 0.12 + 0.34));
            const dx = stackDelta ? cx + 0.24 : cx + fitted.cardW - dW - 0.22;
            const dy = stackDelta ? cy + 0.82 * fitted.scale : cy + 0.24;
            pSlide.addShape(pptx.ShapeType.roundRect, { x: dx, y: dy, w: dW, h: 0.34, fill: { color: palette.deltaBg }, line: { color: palette.deltaBorder, width: 0.9 }, rectRadius: 0.17 });
            pSlide.addText(deltaStr, { x: dx + 0.05, y: dy, w: dW - 0.1, h: 0.34, fontSize: 11.5, bold: true, color: palette.deltaText, align: 'center', valign: 'middle', fontFace, margin: 0 });
            if (stackDelta) nextTop = cy + 1.24 * fitted.scale;
          }

          const lM = measureFullText(m.label, Math.max(11.5, 16 * fitted.scale), fitted.cardW - 0.48, 1.15, true);
          pSlide.addText(lM.text, { x: cx + 0.24, y: nextTop, w: fitted.cardW - 0.48, h: lM.h, fontSize: Math.max(11.5, 16 * fitted.scale), bold: true, color: palette.title, fontFace, margin: 0 });
          if (m.description) {
            const descTop = nextTop + lM.h + 0.04;
            pSlide.addText(m.description, { x: cx + 0.24, y: descTop, w: fitted.cardW - 0.48, h: Math.max(0.32, cy + fitted.maxCardH - descTop - 0.14), fontSize: Math.max(10, 13 * fitted.scale), color: palette.subtitle, valign: 'top', fontFace, margin: 0 });
          }
        });
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 16. Roadmap / Timing / Milestones Timeline ──────────────
    if (
      lid === 'timing-roadmap' ||
      lid === 'milestones-timeline' ||
      lid === 'roadmap-infographic' ||
      slide.diagramData?.type === 'roadmap' ||
      (Array.isArray(slide.milestones) && slide.milestones.length > 0)
    ) {
      const milestones =
        slide.milestones ||
        slide.diagramData?.milestones || [
          { timeframe: 'Phase 1', title: 'Discovery', description: 'Baseline requirements' },
          { timeframe: 'Phase 2', title: 'Design', description: 'Iterative prototypes' },
          { timeframe: 'Phase 3', title: 'Execution', description: 'Core strategic rollout' },
          { timeframe: 'Phase 4', title: 'Outcome', description: 'Verification & review' },
        ];
      const cols = Math.min(milestones.length, 5);
      const rows = Math.ceil(milestones.length / cols);

      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, kind === 'case' ? 'CLINICAL TIMELINE' : kind === 'client' ? 'ROADMAP' : 'TIMING'), title, copy, titleSize: 31, subSize: 16, descSize: 14.5, bodySize: 13.5, scale });
        const gap = 0.2;
        const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
        const innerW = cardW - 0.36;
        let maxCardH = 2.0 * scale;
        milestones.forEach((m) => {
          const tM = measureFullText(m.title || '', Math.max(11, 15.5 * scale), innerW, 1.15, true);
          const dM = m.description ? measureFullText(m.description, Math.max(10, 13 * scale), innerW, 1.18, false) : { h: 0 };
          maxCardH = Math.max(maxCardH, 0.72 * scale + tM.h + dM.h + 0.36);
        });
        const gridH = rows * maxCardH + (rows - 1) * gap;
        return { scale, hSpec, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + (slide.startLabel ? 0.38 : 0) + 0.22 + gridH };
      });

      const startY = centerY(fitted.totalH);
      let cardsTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.16;
      if (slide.startLabel) {
        pSlide.addText(`Start: ${slide.startLabel}`, { x: PAD_X, y: cardsTop, w: CONTENT_W, h: 0.3, fontSize: 12.5, bold: true, color: palette.accentSubtitle, fontFace, margin: 0 });
        cardsTop += 0.36;
      }
      milestones.forEach((m, mIdx) => {
        const c = mIdx % cols;
        const r = Math.floor(mIdx / cols);
        const cx = PAD_X + c * (fitted.cardW + fitted.gap);
        const cy = cardsTop + r * (fitted.maxCardH + fitted.gap);
        pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.25 }, rectRadius: 0.16 });
        pSlide.addText(m.timeframe || `Phase ${m.stepNumber || mIdx + 1}`, { x: cx + 0.18, y: cy + 0.2, w: fitted.cardW - 0.36, h: 0.34, fontSize: Math.max(11, 14.5 * fitted.scale), bold: true, color: palette.accent, fontFace, margin: 0 });
        const tM = measureFullText(m.title || '', Math.max(11, 15.5 * fitted.scale), fitted.cardW - 0.36, 1.15, true);
        pSlide.addText(tM.text, { x: cx + 0.18, y: cy + 0.58, w: fitted.cardW - 0.36, h: tM.h, fontSize: Math.max(11, 15.5 * fitted.scale), bold: true, color: palette.title, fontFace, margin: 0 });
        if (m.description) {
          const dy = cy + 0.62 + tM.h;
          pSlide.addText(m.description, { x: cx + 0.18, y: dy, w: fitted.cardW - 0.36, h: fitted.maxCardH - (dy - cy) - 0.14, fontSize: Math.max(10, 13 * fitted.scale), color: palette.subtitle, valign: 'top', fontFace, margin: 0 });
        }
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 17. Outcomes & Recommendations Branching Diagram ─────────
    const outcomesList =
      (Array.isArray(slide.outcomes) && slide.outcomes.length > 0 && slide.outcomes) ||
      (Array.isArray(slide.diagramData?.outcomes) && slide.diagramData.outcomes.length > 0 && slide.diagramData.outcomes) ||
      null;
    if (lid === 'outcomes-recommendations-tree' && outcomesList) {
      const cols = Math.min(outcomesList.length, 3);
      const rows = Math.ceil(outcomesList.length / cols);
      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'RECOMMENDATIONS'), title, copy, titleSize: 30, subSize: 15.5, descSize: 14, bodySize: 13.5, scale });
        const gap = 0.24;
        const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
        const innerW = cardW - 0.44;
        let maxCardH = 2.2 * scale;
        outcomesList.forEach((o) => {
          const otM = measureFullText(o.outcomeTitle || 'Outcome', Math.max(11.5, 16 * scale), innerW - 0.56, 1.15, true);
          const recs = (o.recommendations || []).map((rec) => (typeof rec === 'string' ? rec : rec?.text || ''));
          const recH = recs.reduce((s, r) => s + measureFullText(r, Math.max(10, 13 * scale), innerW - 0.2, 1.18, false).h + 0.06, 0);
          maxCardH = Math.max(maxCardH, 0.34 + otM.h + recH + 0.36);
        });
        const gridH = rows * maxCardH + (rows - 1) * gap;
        return { scale, hSpec, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.22 + gridH };
      });

      const startY = centerY(fitted.totalH);
      const cardsTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
      outcomesList.forEach((o, oIdx) => {
        const c = oIdx % cols;
        const r = Math.floor(oIdx / cols);
        const cx = PAD_X + c * (fitted.cardW + fitted.gap);
        const cy = cardsTop + r * (fitted.maxCardH + fitted.gap);
        pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.25 }, rectRadius: 0.16 });
        pSlide.addShape(pptx.ShapeType.ellipse, { x: cx + 0.2, y: cy + 0.22, w: 0.48, h: 0.48, fill: { color: palette.badgeBg }, line: { color: palette.badgeBg, transparency: 100 } });
        pSlide.addText(String(o.index || oIdx + 1), { x: cx + 0.2, y: cy + 0.22, w: 0.48, h: 0.48, fontSize: 13, bold: true, color: palette.badgeText, align: 'center', valign: 'middle', fontFace, margin: 0 });
        const otM = measureFullText(o.outcomeTitle || `Scenario ${oIdx + 1}`, Math.max(11.5, 16 * fitted.scale), fitted.cardW - 0.96, 1.15, true);
        pSlide.addText(otM.text, { x: cx + 0.78, y: cy + 0.22, w: fitted.cardW - 0.96, h: Math.max(0.48, otM.h), fontSize: Math.max(11.5, 16 * fitted.scale), bold: true, color: palette.title, valign: 'middle', fontFace, margin: 0 });
        const recs = (o.recommendations || []).map((rec) => (typeof rec === 'string' ? rec : rec?.text || '')).filter(Boolean);
        if (recs.length > 0) {
          const recY = cy + 0.28 + Math.max(0.48, otM.h);
          pSlide.addText(
            recs.map((rec) => ({ text: rec, options: { bullet: true, fontSize: Math.max(10, 13 * fitted.scale), color: palette.subtitle, fontFace, paraSpaceAfter: 6 } })),
            { x: cx + 0.22, y: recY, w: fitted.cardW - 0.44, h: fitted.maxCardH - (recY - cy) - 0.16, valign: 'top', margin: 0 }
          );
        }
      });
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 18. Title-Only Centered Layout ──────────────────────────
    if (layout === 'title-only') {
      const cleanTag = getCleanTag(slide.tag);
      const fitted = fitLayoutScale((scale) => {
        const hSpec = buildFullHeaderSpec({ tag: cleanTag, title: title || 'Presentation Slide', copy, maxW: 10.4, titleSize: 40, subSize: 19, descSize: 16.5, bodySize: 15.5, scale, showTag: Boolean(cleanTag), centered: true });
        return { scale, hSpec, totalH: hSpec.totalH };
      });
      const startY = centerY(fitted.totalH);
      drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, 1.46, startY, 10.4);
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 19. Quote Highlight / Testimonial Slide ─────────────────
    if (lid === 'quote-highlight' || layout === 'quote') {
      const cleanQuote = (slide.quote || '').trim();
      const contentQuote =
        !cleanQuote && slide.content?.type === 'quote' && Array.isArray(slide.content.items) && slide.content.items[0]
          ? String(slide.content.items[0]).trim()
          : '';
      const quoteBody = cleanQuote || contentQuote || copy.subtitle || copy.description || title;
      const authorParts = [slide.author, slide.authorRole].map((v) => (v ? String(v).trim() : '')).filter(Boolean);
      const clientAttr = authorParts.length > 0 ? `— ${authorParts.join(', ')}` : '— Key Perspective';
      const defaultAttr = slide.author
        ? `— ${slide.author}`
        : slide.authorRole
        ? `— ${slide.authorRole}`
        : title || getCleanTag(slide.tag, 'TESTIMONIAL');

      if (kind === 'client') {
        const leftW = 7.15;
        const fitted = fitLayoutScale((scale) => {
          const qM = measureFullText(quoteBody, Math.max(15, 26 * scale), leftW, 1.24, true);
          const leftH = 0.68 + qM.h + 0.55;
          return { scale, qM, leftH, totalH: Math.max(leftH, 3.2) };
        });
        const ly = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
        pSlide.addText('“', { x: PAD_X, y: ly, w: 0.9, h: 0.72, fontSize: 60 * fitted.scale, bold: true, color: palette.accent, fontFace: 'Georgia', margin: 0 });
        pSlide.addText(fitted.qM.text, { x: PAD_X, y: ly + 0.66, w: leftW, h: fitted.qM.h, fontSize: Math.max(15, 26 * fitted.scale), bold: true, color: palette.title, fontFace, margin: 0 });
        pSlide.addText(clientAttr, { x: PAD_X, y: ly + 0.66 + fitted.qM.h + 0.16, w: leftW, h: 0.42, fontSize: 17 * fitted.scale, bold: true, color: palette.subtitle, fontFace, margin: 0 });

        const rx = 8.25;
        const rw = 4.4;
        const ry = centerY(fitted.totalH) + (fitted.totalH - 3.2) / 2;
        pSlide.addShape(pptx.ShapeType.roundRect, { x: rx, y: ry, w: rw, h: 3.2, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.5 }, rectRadius: 0.2 });
        pSlide.addText('KEY PERSPECTIVE', { x: rx + 0.28, y: ry + 0.28, w: 3.1, h: 0.36, fontSize: 15, bold: true, color: palette.title, fontFace, margin: 0 });
        pSlide.addText('💬', { x: rx + rw - 0.65, y: ry + 0.26, w: 0.4, h: 0.4, fontSize: 18, align: 'right', margin: 0 });
        pSlide.addShape(pptx.ShapeType.line, { x: rx + 0.28, y: ry + 0.74, w: rw - 0.56, h: 0, line: { color: palette.cardBorder, width: 0.9 } });
        pSlide.addText(copy.description || copy.body || 'Authoritative perspective and verified evaluation from key stakeholders.', { x: rx + 0.28, y: ry + 0.94, w: rw - 0.56, h: 1.55, fontSize: 14, color: palette.subtitle, fontFace, margin: 0 });
        pSlide.addText('Endorsed', { x: rx + 0.28, y: ry + 2.72, w: rw - 0.56, h: 0.3, fontSize: 14, bold: true, color: palette.accent, align: 'right', fontFace, margin: 0 });
      } else {
        const fitted = fitLayoutScale((scale) => {
          const qM = measureFullText(quoteBody, Math.max(15, 28 * scale), 10.6, 1.24, true);
          const extraNote = [copy.description, copy.body].filter((v) => v && v !== quoteBody).join(' — ');
          const eM = extraNote ? measureFullText(extraNote, Math.max(11, 14 * scale), 9.6, 1.2, false) : { text: '', h: 0 };
          return { scale, qM, eM, totalH: 0.7 + qM.h + 0.65 + (slide.author && slide.authorRole ? 0.38 : 0) + (eM.h ? eM.h + 0.12 : 0) };
        });
        let currY = centerY(fitted.totalH);
        pSlide.addText('“', { x: 1.0, y: currY, w: 11.33, h: 0.72, fontSize: 58 * fitted.scale, bold: true, color: palette.accent, align: 'center', fontFace: 'Georgia', margin: 0 });
        currY += 0.66;
        pSlide.addText(fitted.qM.text, { x: 1.36, y: currY, w: 10.6, h: fitted.qM.h, fontSize: Math.max(15, 28 * fitted.scale), bold: true, color: palette.title, align: 'center', fontFace, margin: 0 });
        currY += fitted.qM.h + 0.2;
        addTagPill(pSlide, pptx, palette, fontFace, defaultAttr.toUpperCase(), 0, currY, true, fitted.scale);
        currY += 0.46;
        if (slide.author && slide.authorRole) {
          pSlide.addText(String(slide.authorRole), { x: 1.6, y: currY, w: 10.13, h: 0.36, fontSize: 15, color: palette.subtitle, align: 'center', fontFace, margin: 0 });
          currY += 0.4;
        }
        if (fitted.eM.text) {
          pSlide.addText(fitted.eM.text, { x: 1.86, y: currY, w: 9.6, h: fitted.eM.h, fontSize: Math.max(11, 14 * fitted.scale), color: palette.subtitle, align: 'center', fontFace, margin: 0 });
        }
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 20. Process Layout (Visual Split or Multi-Card Steps) ───
    if (layout === 'process') {
      const steps = rawBullets.length > 0 ? rawBullets : ['Discover', 'Design', 'Deliver'];
      if (hasExplicitVisual) {
        const leftW = 6.45;
        const imgW = 5.15;
        const imgH = 3.45;
        const imgX = SLIDE_W - PAD_X - imgW;

        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'PROCESS'), title, copy, maxW: leftW, titleSize: 29, subSize: 16, descSize: 14.5, bodySize: 13.5, scale });
          const rowsLayout = measureFullBulletList(steps, leftW, scale);
          const leftH = hSpec.totalH + 0.16 + rowsLayout.totalH;
          return { scale, hSpec, rowsLayout, leftH, totalH: Math.max(leftH, imgH) };
        });

        const lyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
        const stepsTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, lyStart, leftW) + 0.14;
        drawFullBulletList(pSlide, pptx, palette, fontFace, fitted.rowsLayout, PAD_X, stepsTop, leftW, 'number');

        const iy = centerY(fitted.totalH) + (fitted.totalH - imgH) / 2;
        const imgPng = await renderCoverRoundedPng(slide, imgW, imgH, { borderHex: palette.cardBorder });
        if (imgPng) {
          pSlide.addImage({ data: imgPng, x: imgX, y: iy, w: imgW, h: imgH });
        } else {
          drawVectorVisualMockup(pSlide, pptx, slide, palette, imgX, iy, imgW, imgH);
        }
      } else {
        const cols = Math.min(steps.length, 3);
        const rows = Math.ceil(steps.length / cols);
        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'PROCESS'), title, copy, titleSize: 31, subSize: 16.5, descSize: 15, bodySize: 14, scale });
          const gap = 0.24;
          const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
          const innerW = cardW - 0.44;
          let maxCardH = 1.8 * scale;
          steps.forEach((st) => {
            const p = parseCardPoint(st);
            const tM = measureFullText(p.title, Math.max(12, 16.5 * scale), innerW, 1.15, true);
            const dM = measureFullText(p.detail || 'Phased rollout and milestone delivery.', Math.max(10.5, 13.5 * scale), innerW, 1.18, false);
            maxCardH = Math.max(maxCardH, 0.72 * scale + tM.h + dM.h + 0.36);
          });
          const gridH = rows * maxCardH + (rows - 1) * gap;
          return { scale, hSpec, gap, cardW, maxCardH, gridH, totalH: hSpec.totalH + 0.22 + gridH };
        });

        const startY = centerY(fitted.totalH);
        const cardsTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, startY, CONTENT_W) + 0.2;
        steps.forEach((step, sIdx) => {
          const p = parseCardPoint(step);
          const c = sIdx % cols;
          const r = Math.floor(sIdx / cols);
          const cx = PAD_X + c * (fitted.cardW + fitted.gap);
          const cy = cardsTop + r * (fitted.maxCardH + fitted.gap);
          pSlide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: fitted.cardW, h: fitted.maxCardH, fill: { color: palette.card }, line: { color: palette.cardBorder, width: 1.25 }, rectRadius: 0.18 });
          pSlide.addShape(pptx.ShapeType.roundRect, { x: cx + 0.22, y: cy + 0.22, w: 0.68, h: 0.36, fill: { color: palette.badgeBg }, line: { color: palette.badgeBg, transparency: 100 }, rectRadius: 0.18 });
          pSlide.addText(`0${sIdx + 1}`, { x: cx + 0.22, y: cy + 0.22, w: 0.68, h: 0.36, fontSize: 12.5, bold: true, color: palette.badgeText, align: 'center', valign: 'middle', fontFace, margin: 0 });
          const tM = measureFullText(p.title, Math.max(12, 16.5 * fitted.scale), fitted.cardW - 0.44, 1.15, true);
          pSlide.addText(tM.text, { x: cx + 0.22, y: cy + 0.72, w: fitted.cardW - 0.44, h: tM.h, fontSize: Math.max(12, 16.5 * fitted.scale), bold: true, color: palette.title, fontFace, margin: 0 });
          const detailText = p.detail || 'Phased rollout and milestone delivery.';
          pSlide.addText(detailText, { x: cx + 0.22, y: cy + 0.78 + tM.h, w: fitted.cardW - 0.44, h: fitted.maxCardH - 0.9 - tM.h, fontSize: Math.max(10.5, 13.5 * fitted.scale), color: palette.subtitle, valign: 'top', fontFace, margin: 0 });
        });
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 21. List Layout (With Visual vs Split Cards Right) ───────
    if (layout === 'list') {
      const points = rawBullets.length > 0 ? rawBullets : ['Design 10x faster', 'Collaborate in real-time', 'Ship with confidence'];
      if (hasExplicitVisual) {
        const leftW = 6.35;
        const imgW = 5.25;
        const imgH = 3.5;
        const imgX = SLIDE_W - PAD_X - imgW;
        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'HIGHLIGHTS'), title, copy, maxW: leftW, titleSize: 30, subSize: 16.5, descSize: 14.5, bodySize: 13.5, scale });
          const rowsLayout = measureFullBulletList(points, leftW, scale);
          const leftH = hSpec.totalH + 0.16 + rowsLayout.totalH;
          return { scale, hSpec, rowsLayout, leftH, totalH: Math.max(leftH, imgH) };
        });
        const lyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
        const rowsTop = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, lyStart, leftW) + 0.14;
        drawFullBulletList(pSlide, pptx, palette, fontFace, fitted.rowsLayout, PAD_X, rowsTop, leftW, 'dot');

        const iy = centerY(fitted.totalH) + (fitted.totalH - imgH) / 2;
        const imgPng = await renderCoverRoundedPng(slide, imgW, imgH, { borderHex: palette.cardBorder });
        if (imgPng) {
          pSlide.addImage({ data: imgPng, x: imgX, y: iy, w: imgW, h: imgH });
        } else {
          drawVectorVisualMockup(pSlide, pptx, slide, palette, imgX, iy, imgW, imgH);
        }
      } else {
        const leftW = 5.85;
        const rightX = 6.95;
        const rightW = 5.7;
        const fitted = fitLayoutScale((scale) => {
          const hSpec = buildFullHeaderSpec({ tag: getCleanTag(slide.tag, 'HIGHLIGHTS'), title, copy, maxW: leftW, titleSize: 32, subSize: 17, descSize: 15, bodySize: 14, scale });
          const rowsLayout = measureFullBulletList(points, rightW, scale);
          return { scale, hSpec, rowsLayout, totalH: Math.max(hSpec.totalH, rowsLayout.totalH) };
        });
        const lyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.hSpec.totalH) / 2;
        drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, PAD_X, lyStart, leftW);
        const ryStart = centerY(fitted.totalH) + (fitted.totalH - fitted.rowsLayout.totalH) / 2;
        drawFullBulletList(pSlide, pptx, palette, fontFace, fitted.rowsLayout, rightX, ryStart, rightW, 'dot');
      }
      addCaptionFooter(pSlide, palette, fontFace, copy.caption);
      continue;
    }

    // ─── 22. Default Split Image / Title-Image / Image-Left / Image-Right ─
    const isImageLeft = layout === 'image-left';
    const textW = 6.35;
    const imgW = 5.22;
    const imgH = 3.48;
    const textX = isImageLeft ? SLIDE_W - PAD_X - textW : PAD_X;
    const imgX = isImageLeft ? PAD_X : SLIDE_W - PAD_X - imgW;

    const fitted = fitLayoutScale((scale) => {
      const hSpec = buildFullHeaderSpec({
        tag: getCleanTag(slide.tag, 'OVERVIEW'),
        title,
        copy,
        maxW: textW,
        titleSize: 32,
        subSize: 17,
        descSize: 15,
        bodySize: 14,
        scale,
      });
      const rowsLayout = rawBullets.length > 0 ? measureFullBulletList(rawBullets, textW, scale) : { rows: [], totalH: 0 };
      const leftH = hSpec.totalH + (rowsLayout.totalH ? 0.16 + rowsLayout.totalH : 0);
      return { scale, hSpec, rowsLayout, leftH, totalH: Math.max(leftH, imgH) };
    });

    const tyStart = centerY(fitted.totalH) + (fitted.totalH - fitted.leftH) / 2;
    const afterHeaderY = drawFullHeaderSpec(pSlide, pptx, palette, fontFace, fitted.hSpec, textX, tyStart, textW);
    if (fitted.rowsLayout.rows.length > 0) {
      drawFullBulletList(pSlide, pptx, palette, fontFace, fitted.rowsLayout, textX, afterHeaderY + 0.12, textW, 'dot');
    }

    const iy = centerY(fitted.totalH) + (fitted.totalH - imgH) / 2;
    const splitPng = await renderCoverRoundedPng(slide, imgW, imgH, {
      allowCuratedFallback: true,
      borderHex: palette.isDark ? 'FFFFFF' : palette.cardBorder,
      borderAlpha: 0.7,
    });
    if (splitPng) {
      pSlide.addImage({ data: splitPng, x: imgX, y: iy, w: imgW, h: imgH });
    } else {
      drawVectorVisualMockup(pSlide, pptx, slide, palette, imgX, iy, imgW, imgH);
    }
    addCaptionFooter(pSlide, palette, fontFace, copy.caption);
  }

  try {
    const blob = await pptx.write({ outputType: 'blob' });
    triggerFileDownload(blob, 'SlideFlow-Presentation.pptx');
  } catch (err) {
    console.warn('[PPTX] pptx.write blob failed, falling back to writeFile:', err.message);
    await pptx.writeFile({ fileName: 'SlideFlow-Presentation.pptx' });
  }
}
