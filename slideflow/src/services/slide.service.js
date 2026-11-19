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

    // 6. Image URL generation (non-blocking)
    const imagePrompt = slide.imagePrompt || '';
    let imageUrl = '';
    let fallbackImageUrl = '';

    if (autoVisuals && imagePrompt && imagePrompt.trim().length > 0) {
      // Tier 2 Fallback URL
      fallbackImageUrl = buildPollinationsUrl({
        prompt: imagePrompt,
        theme,
        seed: index,
      });

      // Tier 1 Primary: Recraft V4.1 Flash via Backend Proxy
      imageUrl = `http://localhost:3000/api/proxy/image?prompt=${encodeURIComponent(
        imagePrompt
      )}&theme=${encodeURIComponent(theme)}&fallbackUrl=${encodeURIComponent(fallbackImageUrl)}`;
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
      imageUrl,
      fallbackImageUrl,
    };
  });
}
