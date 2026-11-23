/**
 * Frame Slide Service: Handles slide deck normalization, ID assignment, layout validation,
 * dynamic content formats, generic title sanitization, and canvas frame image binding
 * specifically for presentations generated from Figma frames.
 */

import { buildPollinationsUrl } from './image.service.js';

const VALID_LAYOUTS = [
  'title-only',
  'title-image',
  'two-column',
  'image-left',
  'image-right',
  'three-column',
  'list',
  'quote',
  'process',
  'comparison',
];

const VALID_VISUALS = [
  'ui-card',
  'mountain',
  'cubes',
  'waves',
  'workspace',
  'architecture',
];

export function normalizeSlideDeck(rawSlides, { theme = 'auto', v2Features = {}, frames = [] } = {}) {
  if (!Array.isArray(rawSlides)) {
    return [];
  }

  const autoVisuals = v2Features.autoVisuals !== false;

  return rawSlides.map((slide, index) => {
    const slideId = index + 1;
    let tag = (slide.tag || (index === 0 ? 'COVER' : 'SLIDE')).toUpperCase();
    let title = (slide.title || `Slide ${slideId}`).trim();

    // 0. Sanitize generic placeholder titles like "image 11", "Rectangle 4", "Frame 1"
    const isGenericTitle = /^(image|img|rectangle|rect|frame|group|grp|vector|layer|screen|slide|untitled)(\s*[-_]?\s*\d+)?$/i.test(title);
    if (isGenericTitle) {
      if (slide.subtitle && slide.subtitle.length > 5 && slide.subtitle.length < 60) {
        title = slide.subtitle;
      } else if (tag && tag !== 'SLIDE' && tag !== 'CONTENT') {
        const cleanTag = tag.replace(/[-_]/g, ' ').toLowerCase();
        title = cleanTag.charAt(0).toUpperCase() + cleanTag.slice(1);
      }
    }

    // 1. Dynamic Content Structure (Bullets, Stats, Steps, Quote)
    let contentType = slide.content?.type || 'bullets';
    let contentItems = [];

    if (slide.content && Array.isArray(slide.content.items) && slide.content.items.length > 0) {
      contentItems = slide.content.items.map((i) => String(i).trim()).filter(Boolean);
    }

    // 2. Normalize points array (compatible with legacy callers)
    let points = [];
    if (contentItems.length > 0) {
      points = [...contentItems];
    } else if (Array.isArray(slide.points) && slide.points.length > 0) {
      points = slide.points.map((p) => String(p).trim()).filter(Boolean);
    } else if (typeof slide.points === 'string') {
      points = slide.points.split('\n').map((p) => p.replace(/^[•\-*]\s*/, '').trim()).filter(Boolean);
    }

    if (points.length === 0) {
      points = [
        'Strategic alignment and workflow acceleration',
        'Data-driven insights for execution velocity',
        'Scalable components and modular design systems',
      ];
    }

    // Auto-detect stats or steps from layout
    if (slide.layout === 'process') contentType = 'steps';
    if (slide.layout === 'quote') contentType = 'quote';

    // 3. Subtitle & Description
    let subtitle = (slide.subtitle || '').trim();
    let description = (slide.description || '').trim();

    if (!subtitle && description) {
      const firstSentence = description.split(/\.\s+/)[0];
      subtitle = firstSentence ? `${firstSentence}.` : 'Key strategic focus and architecture overview.';
    } else if (!subtitle) {
      subtitle = 'Key strategic focus and architecture overview.';
    }

    if (!description && subtitle) {
      description = `${subtitle}\n\nThis slide provides actionable insights and execution frameworks to ensure project success.`;
    }

    // 4. Layout Validation & Closing Slide Enforcement
    const isFirstSlide = index === 0;
    const isLastSlide = index === rawSlides.length - 1;
    const isThankYou = tag === 'THANK YOU' || /thank\s*you/i.test(title);

    let layout = slide.layout;
    if (isLastSlide || isThankYou) {
      layout = 'title-only';
      tag = 'THANK YOU';

      const hasBoilerplateLeak = (points || []).some(p => /beta|series\s*[a-z]|pilot|funding|roadmap|milestone|partner|investor|market\s*gap/i.test(p));
      if (!points || points.length === 0 || hasBoilerplateLeak) {
        points = ['Q&A & Discussion', 'Contact Information', 'Next Steps'];
      } else {
        points = points.slice(0, 3).map(p => {
          const clean = p.split(':')[0].trim();
          return clean.length > 25 ? clean.slice(0, 25) + '...' : clean;
        });
      }

      if (!description || /outlined the market gaps|integrated solution|execution roadmap|series\s*[a-z]|seed\s*round|pitch\s*to\s*launch/i.test(description)) {
        description = 'Open for Questions & Collaborative Discussion.\n\nThank you for your time, interest, and participation.';
      }
    } else if (isFirstSlide) {
      tag = 'COVER';
      if (!layout || !VALID_LAYOUTS.includes(layout)) {
        layout = 'title-image';
      }
    } else if (!layout || !VALID_LAYOUTS.includes(layout)) {
      layout = 'two-column';
    }

    // 5. Visual Asset Validation
    let visual = slide.visual || (index % 2 === 0 ? 'ui-card' : 'waves');
    if (!VALID_VISUALS.includes(visual)) {
      visual = 'ui-card';
    }

    // 6. Image prompt normalization
    let imagePrompt = (slide.imagePrompt || '').trim();
    const isTextColumn = layout === 'two-column' || layout === 'three-column';
    const isTitleOnly = layout === 'title-only';
    const isThankYouSlide = isLastSlide || isThankYou;

    if (isThankYouSlide || isTextColumn || isTitleOnly) {
      imagePrompt = '';
    } else if (autoVisuals && !imagePrompt) {
      imagePrompt = `${tag} concept visual for "${title}", futuristic 3D glass render, glowing violet accents, clean minimal corporate presentation style`;
    }

    // Fallback CDN URL for client-side resilience
    const fallbackImageUrl = autoVisuals && imagePrompt
      ? buildPollinationsUrl({ prompt: imagePrompt, theme, seed: index })
      : '';

    // If this content slide corresponds to a selected Figma frame with a thumbnail/image, bind it
    const frameIndex = index - 1;
    const matchingFrame = !isFirstSlide && !isThankYouSlide && Array.isArray(frames) && frames[frameIndex];
    const frameThumbnail = matchingFrame && (matchingFrame.thumbnail || matchingFrame.image) ? (matchingFrame.thumbnail || matchingFrame.image) : '';

    // If slide has a canvas frame screenshot, ensure layout displays an image
    if (frameThumbnail && (layout === 'two-column' || layout === 'title-only' || layout === 'three-column')) {
      layout = 'image-right';
    }

    return {
      id: slideId,
      tag,
      title,
      subtitle,
      description,
      content: {
        type: contentType,
        items: points,
      },
      points,
      layout,
      visual,
      imagePrompt,
      imageUrl: frameThumbnail || '',
      customImageUrl: frameThumbnail || '',
      fallbackImageUrl,
    };
  });
}
