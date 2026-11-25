/**
 * exportPng.js
 *
 * High-definition 1080p (1920x1080) slide image exporter using HTML5 Canvas.
 * Generates standalone, pixel-perfect PNG images for slides in the deck.
 */

import { triggerFileDownload } from './fileDownloader.js';

const THEME_STYLES = {
  dark: {
    bg: '#130E2E',
    card: '#1E1746',
    cardBorder: '#3D2E7C',
    title: '#FFFFFF',
    subtitle: '#DDD6FE',
    body: '#C4B5FD',
    tagBg: '#2D1E5F',
    accent: '#8B5CF6',
  },
  light: {
    bg: '#F8F7FF',
    card: '#FFFFFF',
    cardBorder: '#DDD6FE',
    title: '#111827',
    subtitle: '#4B5563',
    body: '#374151',
    tagBg: '#EDE9FE',
    accent: '#7C3AED',
  },
  minimal: {
    bg: '#FAF8F5',
    card: '#FFFFFF',
    cardBorder: '#E7E5E4',
    title: '#1C1917',
    subtitle: '#44403C',
    body: '#78716C',
    tagBg: '#F5F5F4',
    accent: '#6366F1',
  },
  auto: {
    bg: '#130E2E',
    card: '#1E1746',
    cardBorder: '#3D2E7C',
    title: '#FFFFFF',
    subtitle: '#DDD6FE',
    body: '#C4B5FD',
    tagBg: '#2D1E5F',
    accent: '#8B5CF6',
  },
};

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const width = ctx.measureText(testLine).width;
    if (width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

async function loadImage(url) {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Renders a single slide onto a 1920x1080 canvas.
 */
export async function renderSlideToCanvas(slide, theme = 'dark', slideIdx = 0, totalSlides = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const style = THEME_STYLES[theme] || THEME_STYLES.dark;

  // 1. Background Fill
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, 1920, 1080);

  // Bottom Accent Line
  ctx.fillStyle = style.accent;
  ctx.fillRect(0, 1062, 1920, 18);

  const isCover = slideIdx === 0 || slide.tag === 'COVER';
  const isThankYou = slide.tag === 'THANK YOU' || /thank\s*you/i.test(slide.title);

  // Pre-load image if available
  const imgUrl = slide.customImageUrl || slide.imageUrl;
  const loadedImg = imgUrl ? await loadImage(imgUrl) : null;
  const hasImage = Boolean(loadedImg);

  if (isCover || isThankYou) {
    const tag = (slide.tag || (isCover ? 'COVER' : 'THANK YOU')).toUpperCase();
    const title = (slide.title || (isCover ? 'Presentation' : 'Thank You')).replace(/\n/g, ' ');
    const subtitle = slide.subtitle || '';
    const description = slide.description || '';

    // Tag Pill
    ctx.fillStyle = style.tagBg;
    drawRoundedRect(ctx, 160, 150, 200, 44, 22);
    ctx.fill();

    ctx.fillStyle = style.accent;
    ctx.font = 'bold 16px Inter, system-ui, sans-serif';
    ctx.fillText(tag, 185, 178);

    // Title
    ctx.fillStyle = style.title;
    ctx.font = 'bold 56px Inter, system-ui, sans-serif';
    const titleLines = wrapText(ctx, title, hasImage ? 900 : 1560);
    let currentY = 250;
    titleLines.forEach((line) => {
      ctx.fillText(line, 160, currentY);
      currentY += 66;
    });

    // Subtitle
    if (subtitle) {
      currentY += 12;
      ctx.fillStyle = style.subtitle;
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      const subLines = wrapText(ctx, subtitle, hasImage ? 900 : 1560);
      subLines.forEach((line) => {
        ctx.fillText(line, 160, currentY);
        currentY += 34;
      });
    }

    // Description
    if (description) {
      currentY += 24;
      ctx.fillStyle = style.body;
      ctx.font = '400 20px Inter, system-ui, sans-serif';
      const descLines = wrapText(ctx, description, hasImage ? 900 : 1560);
      descLines.slice(0, 5).forEach((line) => {
        ctx.fillText(line, 160, currentY);
        currentY += 30;
      });
    }

    // Cover Image on right side
    if (hasImage && loadedImg) {
      ctx.save();
      drawRoundedRect(ctx, 1140, 200, 620, 620, 24);
      ctx.clip();
      ctx.drawImage(loadedImg, 1140, 200, 620, 620);
      ctx.restore();
    }

    // Thank You 3 Cards
    if (isThankYou && Array.isArray(slide.points) && slide.points.length > 0) {
      const cards = slide.points.slice(0, 3);
      cards.forEach((pt, pIdx) => {
        const cx = 160 + pIdx * 520;
        const cy = 720;
        ctx.fillStyle = style.card;
        ctx.strokeStyle = style.cardBorder;
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, cx, cy, 480, 130, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = style.accent;
        ctx.font = 'bold 20px Inter, system-ui, sans-serif';
        ctx.fillText(`0${pIdx + 1}`, cx + 28, cy + 50);

        ctx.fillStyle = style.title;
        ctx.font = '500 18px Inter, system-ui, sans-serif';
        const ptLines = wrapText(ctx, pt, 420);
        ptLines.forEach((l, lIdx) => ctx.fillText(l, cx + 70, cy + 50 + lIdx * 26));
      });
    }
  } else if (slide.layout === 'quote' || slide.layoutId === 'quote-highlight') {
    const cleanQuote = (slide.quote || '').trim();
    const quoteBody = cleanQuote || slide.subtitle || slide.description || slide.title || '';
    const authorParts = [slide.author, slide.authorRole]
      .map((v) => (v ? String(v).trim() : ''))
      .filter(Boolean);
    const quoteAuthor =
      authorParts.length > 0 ? `— ${authorParts.join(', ')}` : (slide.title || '');

    ctx.fillStyle = style.accent;
    ctx.font = 'bold 96px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('“', 960, 300);

    ctx.fillStyle = style.title;
    ctx.font = 'bold 42px Inter, system-ui, sans-serif';
    const qLines = wrapText(ctx, quoteBody, 1440);
    let currentY = 410;
    qLines.slice(0, 5).forEach((line) => {
      ctx.fillText(line, 960, currentY);
      currentY += 56;
    });

    if (quoteAuthor) {
      ctx.fillStyle = style.accent;
      ctx.font = 'bold 24px Inter, system-ui, sans-serif';
      ctx.fillText(quoteAuthor, 960, Math.min(currentY + 45, 840));
    }
    ctx.textAlign = 'left';
  } else {
    // Content Slide
    const tag = (slide.tag || 'CONTENT').toUpperCase();
    const title = (slide.title || `Slide ${slideIdx + 1}`).replace(/\n/g, ' ');
    const subtitle = slide.subtitle || '';
    const description = slide.description || '';
    const points = Array.isArray(slide.points) ? slide.points : [];

    // Tag Pill
    ctx.fillStyle = style.tagBg;
    drawRoundedRect(ctx, 120, 90, 180, 38, 19);
    ctx.fill();

    ctx.fillStyle = style.accent;
    ctx.font = 'bold 15px Inter, system-ui, sans-serif';
    ctx.fillText(tag, 142, 115);

    // Title
    ctx.fillStyle = style.title;
    ctx.font = 'bold 44px Inter, system-ui, sans-serif';
    const titleLines = wrapText(ctx, title, hasImage ? 920 : 1660);
    let currentY = 180;
    titleLines.forEach((line) => {
      ctx.fillText(line, 120, currentY);
      currentY += 52;
    });

    // Subtitle
    if (subtitle) {
      ctx.fillStyle = style.subtitle;
      ctx.font = '500 20px Inter, system-ui, sans-serif';
      const subLines = wrapText(ctx, subtitle, hasImage ? 920 : 1660);
      subLines.forEach((line) => {
        ctx.fillText(line, 120, currentY);
        currentY += 28;
      });
    }

    if (hasImage && loadedImg) {
      const isLeft = slide.layout === 'image-left';
      const imgX = isLeft ? 120 : 1120;
      const textX = isLeft ? 840 : 120;

      // Draw image
      ctx.save();
      drawRoundedRect(ctx, imgX, 290, 680, 560, 20);
      ctx.clip();
      ctx.drawImage(loadedImg, imgX, 290, 680, 560);
      ctx.restore();

      // Draw text and bullet cards
      let textY = 290;
      if (description) {
        ctx.fillStyle = style.body;
        ctx.font = '400 18px Inter, system-ui, sans-serif';
        const descLines = wrapText(ctx, description, 940);
        descLines.slice(0, 3).forEach((line) => {
          ctx.fillText(line, textX, textY);
          textY += 26;
        });
        textY += 24;
      }

      points.slice(0, 3).forEach((pt, pIdx) => {
        ctx.fillStyle = style.card;
        ctx.strokeStyle = style.cardBorder;
        ctx.lineWidth = 1.5;
        drawRoundedRect(ctx, textX, textY, 940, 90, 14);
        ctx.fill();
        ctx.stroke();

        const parts = pt.split(':');
        const heading = parts[0] ? `${parts[0]}:` : `Point ${pIdx + 1}`;
        const body = parts.slice(1).join(':').trim() || pt;

        ctx.fillStyle = style.title;
        ctx.font = 'bold 16px Inter, system-ui, sans-serif';
        ctx.fillText(heading, textX + 24, textY + 36);

        ctx.fillStyle = style.body;
        ctx.font = '400 15px Inter, system-ui, sans-serif';
        const bodyLines = wrapText(ctx, body, 890);
        bodyLines.slice(0, 2).forEach((l, lIdx) => {
          ctx.fillText(l, textX + 24, textY + 60 + lIdx * 20);
        });

        textY += 105;
      });
    } else {
      // Full width cards
      let textY = 270;
      if (description) {
        ctx.fillStyle = style.body;
        ctx.font = '400 20px Inter, system-ui, sans-serif';
        const descLines = wrapText(ctx, description, 1660);
        descLines.slice(0, 3).forEach((line) => {
          ctx.fillText(line, 120, textY);
          textY += 28;
        });
        textY += 40;
      }

      const cardCount = Math.min(points.length, 3) || 1;
      const cardW = Math.floor((1680 - (cardCount - 1) * 36) / cardCount);

      points.slice(0, 3).forEach((pt, pIdx) => {
        const cx = 120 + pIdx * (cardW + 36);
        ctx.fillStyle = style.card;
        ctx.strokeStyle = style.cardBorder;
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, cx, textY, cardW, 260, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = style.accent;
        ctx.font = 'bold 18px Inter, system-ui, sans-serif';
        ctx.fillText(`Takeaway 0${pIdx + 1}`, cx + 28, textY + 50);

        const parts = pt.split(':');
        const heading = parts[0] || 'Key Highlight';
        const body = parts.slice(1).join(':').trim() || pt;

        ctx.fillStyle = style.title;
        ctx.font = 'bold 20px Inter, system-ui, sans-serif';
        ctx.fillText(heading, cx + 28, textY + 90);

        ctx.fillStyle = style.body;
        ctx.font = '400 16px Inter, system-ui, sans-serif';
        const bodyLines = wrapText(ctx, body, cardW - 56);
        bodyLines.slice(0, 5).forEach((l, lIdx) => {
          ctx.fillText(l, cx + 28, textY + 130 + lIdx * 24);
        });
      });
    }
  }

  // Footer Pagination
  ctx.fillStyle = style.subtitle;
  ctx.font = '500 14px Inter, system-ui, sans-serif';
  ctx.fillText(`SlideFlow v2.0 • Slide ${slideIdx + 1} of ${totalSlides}`, 120, 1030);

  return canvas;
}

/**
 * Download slide images as PNGs.
 */
export async function downloadAsPng(rawSlides, theme = 'dark') {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    throw new Error('No slides to export.');
  }

  for (let i = 0; i < rawSlides.length; i++) {
    const slide = rawSlides[i];
    const canvas = await renderSlideToCanvas(slide, theme, i, rawSlides.length);

    await new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const cleanTag = (slide.tag || `Slide-${i + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '-');
          triggerFileDownload(blob, `Slide-${String(i + 1).padStart(2, '0')}-${cleanTag}.png`);
        }
        // Small delay between downloads so browser doesn't block them
        setTimeout(resolve, 350);
      }, 'image/png');
    });
  }
}
