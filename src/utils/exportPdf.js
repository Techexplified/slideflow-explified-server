/**
 * exportPdf.js
 *
 * Client-side high-resolution (1920x1080 widescreen) PDF export using jsPDF.
 * Captures SlideCanvas frames 1:1 so every template, color palette, chart, badge,
 * decorative graphic, and layout matches the live preview identically.
 */

import { jsPDF } from 'jspdf';
import { triggerFileDownload } from './fileDownloader.js';
import { captureSlidesAsPngDataUrls } from './slideCapture.js';

export async function downloadAsPdf(
  rawSlides,
  theme = 'auto',
  presentationType = 'pitch',
  options = {}
) {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    throw new Error('No slides to export.');
  }

  const { uiMode = 'dark', designMatch = true } = options || {};
  const pngUrls = await captureSlidesAsPngDataUrls(rawSlides, {
    theme,
    uiMode,
    designMatch,
    presentationType,
    fullContent: true,
  });

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [1920, 1080],
    compress: true,
  });

  pngUrls.forEach((pngDataUrl, idx) => {
    if (idx > 0) {
      doc.addPage([1920, 1080], 'landscape');
    }
    doc.addImage(pngDataUrl, 'PNG', 0, 0, 1920, 1080, undefined, 'FAST');
  });

  const pdfBlob = doc.output('blob');
  triggerFileDownload(pdfBlob, 'SlideFlow-Presentation.pdf');
}
