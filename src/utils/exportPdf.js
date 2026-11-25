/**
 * exportPdf.js
 *
 * Client-side high-resolution (16:9 widescreen) PDF export using jsPDF.
 * Renders complete slide decks with typography, colors, cards, and embedded visuals.
 */

import { jsPDF } from 'jspdf';
import { triggerFileDownload } from './fileDownloader.js';
import { fetchProxyImageBytes } from './imageDegradation.js';

const THEME_PALETTES = {
  dark: {
    bg: [19, 14, 46],          // #130E2E
    card: [30, 23, 70],        // #1E1746
    cardBorder: [61, 46, 124], // #3D2E7C
    title: [255, 255, 255],
    subtitle: [221, 214, 254], // #DDD6FE
    body: [196, 181, 253],     // #C4B5FD
    tagBg: [45, 30, 95],
    accent: [139, 92, 246],    // #8B5CF6
  },
  light: {
    bg: [248, 247, 255],       // #F8F7FF
    card: [255, 255, 255],
    cardBorder: [221, 214, 254],
    title: [17, 24, 39],       // Slate 900
    subtitle: [75, 85, 99],    // Slate 600
    body: [55, 65, 81],        // Slate 700
    tagBg: [237, 233, 254],
    accent: [124, 58, 237],    // Violet 600
  },
  minimal: {
    bg: [250, 248, 245],       // #FAF8F5
    card: [255, 255, 255],
    cardBorder: [231, 229, 228],
    title: [28, 25, 23],
    subtitle: [68, 64, 60],
    body: [120, 113, 108],
    tagBg: [245, 245, 244],
    accent: [99, 102, 241],
  },
  auto: {
    bg: [19, 14, 46],
    card: [30, 23, 70],
    cardBorder: [61, 46, 124],
    title: [255, 255, 255],
    subtitle: [221, 214, 254],
    body: [196, 181, 253],
    tagBg: [45, 30, 95],
    accent: [139, 92, 246],
  },
};

export async function downloadAsPdf(rawSlides, theme = 'dark', presentationType = 'pitch') {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    throw new Error('No slides to export.');
  }

  const palette = THEME_PALETTES[theme] || THEME_PALETTES.dark;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [1920, 1080],
    compress: true,
  });

  const totalSlides = rawSlides.length;

  for (let idx = 0; idx < totalSlides; idx++) {
    const slide = rawSlides[idx];
    const isFirstSlide = idx === 0;
    const isLastSlide = idx === totalSlides - 1;
    const isThankYou = slide.tag === 'THANK YOU' || /thank\s*you/i.test(slide.title);

    if (idx > 0) {
      doc.addPage([1920, 1080], 'landscape');
    }

    // 1. Slide Background
    doc.setFillColor(...palette.bg);
    doc.rect(0, 0, 1920, 1080, 'F');

    // Bottom accent indicator bar
    doc.setFillColor(...palette.accent);
    doc.rect(0, 1062, 1920, 18, 'F');

    // 2. Fetch image if slide has one
    let imageBase64 = null;
    const activeUrl = slide.customImageUrl || slide.imageUrl;
    if (activeUrl && typeof activeUrl === 'string') {
      if (activeUrl.startsWith('data:')) {
        imageBase64 = activeUrl;
      } else {
        try {
          const bytes = await fetchProxyImageBytes(activeUrl, 3000);
          if (bytes) {
            const binary = Array.from(bytes).map((b) => String.fromCharCode(b)).join('');
            imageBase64 = `data:image/png;base64,${globalThis.btoa(binary)}`;
          }
        } catch {
          // ignore image fetch error
        }
      }
    }

    const hasImage = Boolean(imageBase64);

    // 3. Render Cover or Thank You slide
    if (isFirstSlide || isLastSlide || isThankYou) {
      const tag = isFirstSlide ? (slide.tag || 'COVER') : 'THANK YOU';
      const title = (slide.title || (isFirstSlide ? 'Presentation' : 'Thank You')).replace(/\n/g, ' ');
      const subtitle = slide.subtitle || (isFirstSlide ? 'Executive Strategy & Overview' : 'Open for Discussion & Questions');
      const description = slide.description || '';

      // Tag Pill
      doc.setFillColor(...palette.tagBg);
      doc.roundedRect(160, 140, 200, 44, 22, 22, 'F');
      doc.setTextColor(...palette.accent);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(tag.toUpperCase(), 185, 168);

      // Title
      doc.setFontSize(56);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...palette.title);
      const wrappedTitle = doc.splitTextToSize(title, hasImage ? 950 : 1560);
      doc.text(wrappedTitle, 160, 240);

      const titleHeight = wrappedTitle.length * 64;

      // Subtitle
      doc.setFontSize(24);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...palette.subtitle);
      const wrappedSub = doc.splitTextToSize(subtitle, hasImage ? 950 : 1560);
      doc.text(wrappedSub, 160, 250 + titleHeight);

      const subHeight = wrappedSub.length * 32;

      // Description paragraphs
      if (description) {
        doc.setFontSize(19);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...palette.body);
        const wrappedDesc = doc.splitTextToSize(description, hasImage ? 950 : 1560);
        doc.text(wrappedDesc, 160, 270 + titleHeight + subHeight);
      }

      // If Cover has an image, render on right side
      if (isFirstSlide && hasImage) {
        try {
          doc.addImage(imageBase64, 'PNG', 1180, 200, 580, 580);
        } catch {
          // image format error fallback
        }
      }

      // If Thank You has takeaway badges / points
      if ((isLastSlide || isThankYou) && Array.isArray(slide.points) && slide.points.length > 0) {
        const cards = slide.points.slice(0, 3);
        const cardWidth = 480;
        const cardGap = 40;
        const startX = 160;
        const cardY = 700;

        cards.forEach((pt, pIdx) => {
          const cx = startX + pIdx * (cardWidth + cardGap);
          doc.setFillColor(...palette.card);
          doc.setDrawColor(...palette.cardBorder);
          doc.setLineWidth(2);
          doc.roundedRect(cx, cardY, cardWidth, 120, 16, 16, 'FD');

          doc.setFontSize(18);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...palette.accent);
          doc.text(`0${pIdx + 1}`, cx + 24, cardY + 44);

          doc.setFontSize(16);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...palette.title);
          const wrappedPt = doc.splitTextToSize(pt, cardWidth - 80);
          doc.text(wrappedPt, cx + 64, cardY + 44);
        });
      }
    } else if (slide.layout === 'quote' || slide.layoutId === 'quote-highlight') {
      // Quote Slide Layout
      const cleanQuote = (slide.quote || '').trim();
      const quoteBody = cleanQuote || slide.subtitle || slide.description || slide.title || '';
      const authorParts = [slide.author, slide.authorRole]
        .map((v) => (v ? String(v).trim() : ''))
        .filter(Boolean);
      const quoteAuthor =
        authorParts.length > 0 ? `— ${authorParts.join(', ')}` : (slide.title || '');

      doc.setFontSize(96);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...palette.accent);
      doc.text('“', 960, 260, { align: 'center' });

      doc.setFontSize(40);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...palette.title);
      const wrappedQuote = doc.splitTextToSize(quoteBody, 1440);
      doc.text(wrappedQuote, 960, 390, { align: 'center' });

      if (quoteAuthor) {
        const afterQuoteY = 390 + wrappedQuote.length * 52 + 50;
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...palette.accent);
        doc.text(quoteAuthor, 960, Math.min(afterQuoteY, 820), { align: 'center' });
      }
    } else {
      // 4. Content Slide Layout
      const tag = slide.tag || `SLIDE ${idx + 1}`;
      const title = (slide.title || `Slide ${idx + 1}`).replace(/\n/g, ' ');
      const subtitle = slide.subtitle || '';
      const description = slide.description || '';
      const points = Array.isArray(slide.points) ? slide.points : [];

      // Tag Pill
      doc.setFillColor(...palette.tagBg);
      doc.roundedRect(120, 90, 180, 38, 19, 19, 'F');
      doc.setTextColor(...palette.accent);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(tag.toUpperCase(), 142, 114);

      // Slide Title
      doc.setFontSize(44);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...palette.title);
      const titleWidth = hasImage ? 920 : 1660;
      const wrappedTitle = doc.splitTextToSize(title, titleWidth);
      doc.text(wrappedTitle, 120, 180);

      const titleHeight = wrappedTitle.length * 50;

      // Subtitle
      if (subtitle) {
        doc.setFontSize(20);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...palette.subtitle);
        const wrappedSub = doc.splitTextToSize(subtitle, titleWidth);
        doc.text(wrappedSub, 120, 190 + titleHeight);
      }

      // Content Area: Split with Image or Two-Column Cards
      if (hasImage) {
        const isImageLeft = slide.layout === 'image-left';
        const imgX = isImageLeft ? 120 : 1120;
        const textX = isImageLeft ? 840 : 120;
        const contentW = 940;

        try {
          doc.addImage(imageBase64, 'PNG', imgX, 280, 680, 580);
        } catch {
          // fallback
        }

        // Description on content side
        let currentY = 280;
        if (description) {
          doc.setFontSize(18);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...palette.body);
          const wrappedDesc = doc.splitTextToSize(description, contentW);
          doc.text(wrappedDesc, textX, currentY);
          currentY += wrappedDesc.length * 26 + 30;
        }

        // Takeaway points
        points.slice(0, 3).forEach((pt, pIdx) => {
          doc.setFillColor(...palette.card);
          doc.setDrawColor(...palette.cardBorder);
          doc.setLineWidth(1.5);
          doc.roundedRect(textX, currentY, contentW, 90, 12, 12, 'FD');

          doc.setFontSize(16);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...palette.title);

          const parts = pt.split(':');
          const heading = parts[0] ? `${parts[0]}:` : `Point ${pIdx + 1}`;
          const body = parts.slice(1).join(':').trim() || pt;

          doc.text(heading, textX + 24, currentY + 36);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...palette.body);
          const wrappedBody = doc.splitTextToSize(body, contentW - 48);
          doc.text(wrappedBody, textX + 24, currentY + 62);

          currentY += 105;
        });
      } else {
        // Full width multi-card layout
        let currentY = 270;
        if (description) {
          doc.setFontSize(19);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...palette.body);
          const wrappedDesc = doc.splitTextToSize(description, 1660);
          doc.text(wrappedDesc, 120, currentY);
          currentY += wrappedDesc.length * 28 + 40;
        }

        // 3 Takeaway Cards
        const cardCount = Math.min(points.length, 3) || 1;
        const totalW = 1680;
        const gap = 36;
        const cardW = Math.floor((totalW - (cardCount - 1) * gap) / cardCount);

        points.slice(0, 3).forEach((pt, pIdx) => {
          const cx = 120 + pIdx * (cardW + gap);
          doc.setFillColor(...palette.card);
          doc.setDrawColor(...palette.cardBorder);
          doc.setLineWidth(2);
          doc.roundedRect(cx, currentY, cardW, 260, 16, 16, 'FD');

          doc.setFontSize(18);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...palette.accent);
          doc.text(`Takeaway 0${pIdx + 1}`, cx + 28, currentY + 48);

          const parts = pt.split(':');
          const heading = parts[0] || `Key Highlight`;
          const body = parts.slice(1).join(':').trim() || pt;

          doc.setFontSize(20);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...palette.title);
          const wrappedHeading = doc.splitTextToSize(heading, cardW - 56);
          doc.text(wrappedHeading, cx + 28, currentY + 86);

          doc.setFontSize(16);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(...palette.body);
          const wrappedBody = doc.splitTextToSize(body, cardW - 56);
          doc.text(wrappedBody, cx + 28, currentY + 130);
        });
      }
    }

    // 5. Footer Pagination
    doc.setFontSize(14);
    doc.setFont('helvetica', 'medium');
    doc.setTextColor(...palette.subtitle);
    doc.text(`SlideFlow v2.0 • Slide ${idx + 1} of ${totalSlides}`, 120, 1030);
  }

  // 6. Download PDF file
  const pdfBlob = doc.output('blob');
  triggerFileDownload(pdfBlob, 'SlideFlow-Presentation.pdf');
}
