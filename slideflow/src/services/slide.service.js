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

export function normalizeSlideDeck(rawSlides, { theme = 'auto', v2Features = {} } = {}) {
  if (!Array.isArray(rawSlides)) {
    return [];
  }

  const autoVisuals = v2Features.autoVisuals !== false;

  return rawSlides.map((slide, index) => {
    const slideId = index + 1;
    const tag = (slide.tag || (index === 0 ? 'COVER' : 'SLIDE')).toUpperCase();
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

    // 4. Layout Validation
    let layout = slide.layout || (index === 0 ? 'title-image' : 'two-column');
    if (!VALID_LAYOUTS.includes(layout)) {
      layout = index === 0 ? 'title-image' : 'two-column';
    }

    // 5. Visual Asset Validation
    let visual = slide.visual || (index % 2 === 0 ? 'ui-card' : 'waves');
    if (!VALID_VISUALS.includes(visual)) {
      visual = 'ui-card';
    }

    // 6. Image prompt normalization
    // imageUrl is NOT set here — the controller's generateImagesForSlides()
    // fills it after all slides are normalized (backend eager generation).
    // If autoVisuals is off, imageUrl stays empty and the frontend uses SVG placeholders.
    let imagePrompt = (slide.imagePrompt || '').trim();
    if (autoVisuals && !imagePrompt) {
      // Auto-synthesize a prompt if the LLM left it blank
      imagePrompt = `${tag} concept visual for "${title}", futuristic 3D glass render, glowing violet accents, clean minimal corporate presentation style`;
    }

    // Keep fallbackImageUrl as a Pollinations CDN URL for client-side resilience
    const fallbackImageUrl = autoVisuals && imagePrompt
      ? buildPollinationsUrl({ prompt: imagePrompt, theme, seed: index })
      : '';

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
      imageUrl: '',          // filled by generateImagesForSlides() in controller
      fallbackImageUrl,      // browser fallback if data URI somehow fails
    };
  });
}
