/**
 * Slide Service: Handles normalization, ID assignment, layout validation,
 * dynamic content formats (bullets, stats, steps, quote), and image degradation.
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
    const title = (slide.title || `Slide ${slideId}`).trim();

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
      // In Thank You page, layout is strictly title-only
      layout = 'title-only';
      tag = 'THANK YOU';

      // Check if points contain roadmap/startup boilerplate leak
      const hasBoilerplateLeak = (points || []).some(p => /beta|series\s*[a-z]|pilot|funding|roadmap|milestone|partner|investor|market\s*gap/i.test(p));
      if (!points || points.length === 0 || hasBoilerplateLeak) {
        points = ['Q&A & Discussion', 'Contact Information', 'Next Steps'];
      } else {
        // Keep badges concise
        points = points.slice(0, 3).map(p => {
          const clean = p.split(':')[0].trim();
          return clean.length > 25 ? clean.slice(0, 25) + '...' : clean;
        });
      }

      // Sanitize description if it leaks roadmap/problem/solution boilerplate
      if (!description || /outlined the market gaps|integrated solution|execution roadmap|series\s*[a-z]|seed\s*round|pitch\s*to\s*launch/i.test(description)) {
        description = 'Open for Questions & Collaborative Discussion.\n\nThank you for your time, interest, and participation.';
      }
    } else if (isFirstSlide) {
      tag = 'COVER';
      // Starting title slide: respect layout chosen by user or LLM, default to title-image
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
    // In Thank You page image is not needed; multi-column text layouts and pure title-only also don't use images
    let imagePrompt = (slide.imagePrompt || '').trim();
    const isTextColumn = layout === 'two-column' || layout === 'three-column';
    const isTitleOnly = layout === 'title-only';
    const isThankYouSlide = isLastSlide || isThankYou;

    if (isThankYouSlide || isTextColumn || isTitleOnly) {
      imagePrompt = ''; // No image for thank you page, title-only, or pure text layouts
    } else if (autoVisuals && !imagePrompt) {
      // Auto-synthesize a prompt if the slide layout uses an image (including Slide 1 if title-image, image-left, etc.)
      imagePrompt = `${tag} concept visual for "${title}", futuristic 3D glass render, glowing violet accents, clean minimal corporate presentation style`;
    }

    // Keep fallbackImageUrl as a Pollinations CDN URL for client-side resilience
    const fallbackImageUrl = autoVisuals && imagePrompt
      ? buildPollinationsUrl({ prompt: imagePrompt, theme, seed: index })
      : '';

    // If this content slide corresponds to a selected Figma frame with a thumbnail, use it
    const frameIndex = index - 1;
    const matchingFrame = !isFirstSlide && !isThankYouSlide && Array.isArray(frames) && frames[frameIndex];
    const frameThumbnail = matchingFrame && matchingFrame.thumbnail ? matchingFrame.thumbnail : '';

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
      imageUrl: frameThumbnail || '',          // filled with frame thumbnail or later by generateImagesForSlides()
      customImageUrl: frameThumbnail || '',
      fallbackImageUrl,      // browser fallback if data URI somehow fails
    };
  });
}
