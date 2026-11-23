/**
 * presentationAssembler.js
 *
 * Step 7: Validation & Final Assembly.
 * Validates each enriched slide against ppt.json layout requirements,
 * injects theme metadata, normalizes card bounds, and produces the complete
 * presentation payload.
 */

import { validateSlideAgainstLayout, getLayout } from './templateResolver.js';

export function assemblePresentationDeck({
  slides,
  plan,
  templateId = 'freesia-pitch-deck',
  isTemplatePresentation = false,
  theme = 'auto',
  topic = '',
}) {
  if (!Array.isArray(slides)) {
    throw new Error('Invalid slides array passed to presentationAssembler');
  }

  const validatedSlides = slides.map((slide, index) => {
    const slideId = index + 1;
    const layoutId = slide.layoutId || 'cover-title';
    const layoutSpec = getLayout(layoutId);

    // 1. Validate against ppt.json schema
    const validation = validateSlideAgainstLayout(slide, layoutId);
    if (!validation.valid) {
      console.warn(`[PresentationAssembler] Validation warnings on slide #${slideId} ("${layoutId}"):`, validation.errors);
    }

    // 2. Resolve Mockup / Theme classes for Figma & UI Canvas
    let mockupClass = 'purple-bg';
    if (isTemplatePresentation) {
      const normTpl = (templateId || '').toLowerCase();
      const isCase = normTpl.includes('case');
      const isPitch = normTpl.includes('pitch') || normTpl.includes('freesia');

      if (isCase) {
        mockupClass = 'clinical-bg';
      } else if (isPitch) {
        mockupClass = theme === 'dark' || theme === 'auto' ? 'magenta-navy' : 'soft-purple-bg';
      } else {
        mockupClass = theme === 'dark' ? 'purple-bg' : 'client-review-bg';
      }
    } else {
      mockupClass = theme === 'dark' || theme === 'auto' ? 'purple-bg' : theme === 'minimal' ? 'minimal-bg' : 'soft-purple-bg';
    }

    // 3. Fallback Subtitle & Description safety
    let subtitle = (slide.subtitle || '').trim();
    let description = (slide.description || slide.body || '').trim();

    if (!subtitle && description) {
      const firstSentence = description.split(/\.\s+/)[0];
      subtitle = firstSentence ? `${firstSentence}.` : 'Strategic overview and core value architecture.';
    }

    // 4. Points safety
    let points = Array.isArray(slide.points) ? slide.points.filter(Boolean) : [];
    if (points.length === 0) {
      points = [
        'Strategic alignment and workflow acceleration',
        'Data-driven insights for execution velocity',
        'Scalable components and modular design systems',
      ];
    }

    return {
      id: slideId,
      slideIndex: slideId,
      templateId: isTemplatePresentation ? templateId : 'default',
      isTemplatePresentation: Boolean(isTemplatePresentation),
      tag: (slide.tag || (index === 0 ? 'COVER' : 'SLIDE')).toUpperCase(),
      layoutId,
      layout: slide.layout || 'title-image',
      title: (slide.title || `Slide ${slideId}`).trim(),
      subtitle,
      description,
      body: slide.body || description,
      points,
      visualType: slide.visualType || 'none',
      visualConfig: layoutSpec?.visualConfig || null,
      needsImage: slide.visualType === 'image',
      imagePrompt: slide.imagePrompt || '',
      imageUrl: slide.imageUrl || '',
      imageBytes: slide.imageBytes || null,
      chartData: slide.chartData || null,
      diagramData: slide.diagramData || null,
      mockupClass,
      // Pass-through structured layout fields
      quadrants: slide.quadrants || null,
      slices: slide.slices || null,
      chart: slide.chart || null,
      kpis: slide.kpis || null,
      metrics: slide.metrics || null,
      milestones: slide.milestones || null,
      plans: slide.plans || null,
      components: slide.components || null,
      pillars: slide.pillars || null,
      percentage: slide.percentage || slide.number || null,
      number: slide.number || slide.percentage || null,
      label: slide.label || null,
      caption: slide.caption || null,
    };
  });

  return {
    success: true,
    templateId: isTemplatePresentation ? templateId : 'default',
    isTemplatePresentation: Boolean(isTemplatePresentation),
    theme,
    totalSlides: validatedSlides.length,
    plan: plan || null,
    slides: validatedSlides,
    result: {
      slides: validatedSlides,
    },
  };
}
