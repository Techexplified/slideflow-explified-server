/**
 * presentationAssembler.js
 *
 * Step 7: Validation & Final Assembly.
 * Validates each enriched slide against ppt.json layout requirements,
 * injects theme metadata, normalizes card bounds, and produces the complete
 * presentation payload.
 */

import { validateSlideAgainstLayout, getLayout } from './templateResolver.js';
import { deriveSlideTag } from './slideContentGenerator.js';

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
    const layoutSpec = getLayout(layoutId, templateId);

    // 1. Validate against ppt.json schema
    const validation = validateSlideAgainstLayout(slide, layoutId, templateId);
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
      const firstSentence = description.split(/\.\s+/)[0]?.replace(/\.+$/, '').trim();
      subtitle = firstSentence ? `${firstSentence}.` : 'Strategic overview and core value architecture.';
    }

    // 4. Points safety (Cover and Closing slides have no bullet points)
    const isFirst = index === 0;
    const isLast = index === slides.length - 1;
    const isClosing = isLast || layoutId === 'closing-thanks' || (slide.tag && slide.tag.toUpperCase() === 'THANK YOU');
    const isCover = isFirst || layoutId === 'cover-title';

    let points = [];
    if (!isClosing && !isCover) {
      points = Array.isArray(slide.points) ? slide.points.filter(Boolean) : [];
      if (points.length === 0 && Array.isArray(slide.cards)) {
        points = slide.cards.map((c) => (typeof c === 'string' ? c : `${c.title || ''}: ${c.description || ''}`.trim())).filter(Boolean);
      }
      if (points.length === 0 && Array.isArray(slide.columns)) {
        points = slide.columns.map((c) => (typeof c === 'string' ? c : `${c.title || ''}: ${c.description || ''}`.trim())).filter(Boolean);
      }
      if (points.length === 0 && Array.isArray(slide.sections)) {
        points = slide.sections.map((s) => (typeof s === 'string' ? s : `${s.title || ''}: ${s.description || ''}`.trim())).filter(Boolean);
      }
      if (points.length === 0) {
        points = [
          'Strategic alignment and workflow acceleration',
          'Data-driven insights for execution velocity',
          'Scalable components and modular design systems',
        ];
      }
    }

    // 5. Clean semantic category tag
    const rawTag = (slide.tag || '').trim();
    let tag = '';
    if (!isFirst && layoutId !== 'cover-title') {
      if (!rawTag || rawTag.toUpperCase() === 'SLIDE' || rawTag.toUpperCase() === 'COVER') {
        tag = isLast || layoutId === 'closing-thanks' ? 'THANK YOU' : deriveSlideTag(layoutId, slide.title, false, isLast);
      } else {
        tag = rawTag.toUpperCase();
      }
    }

    const isQuote = slide.layout === 'quote' || layoutId === 'quote-highlight';
    const quoteText = isQuote
      ? (slide.quote || '').trim() || subtitle || description || slide.title || ''
      : slide.quote || null;

    return {
      id: slideId,
      slideIndex: slideId,
      templateId: isTemplatePresentation ? templateId : 'default',
      isTemplatePresentation: Boolean(isTemplatePresentation),
      tag: isQuote ? '' : tag,
      layoutId,
      layout: slide.layout || 'title-image',
      title: isQuote ? '' : (slide.title || `Slide ${slideId}`).trim(),
      subtitle: isQuote ? '' : subtitle,
      description: isQuote ? '' : description,
      body: isQuote ? '' : slide.body || description,
      points: isQuote ? [] : points,
      visualType: slide.visualType || 'none',
      visualConfig: layoutSpec?.visualConfig || null,
      needsImage: isQuote ? false : slide.visualType === 'image',
      imagePrompt: isQuote ? '' : slide.imagePrompt || '',
      imageUrl: slide.imageUrl || '',
      fallbackImageUrl: slide.fallbackImageUrl || '',
      imageBytes: slide.imageBytes || null,
      chartData: slide.chartData || null,
      diagramData: slide.diagramData || null,
      mockupClass,
      // Pass-through structured layout fields
      sectionNumber: slide.sectionNumber || null,
      questionPrompt: slide.questionPrompt || null,
      startLabel: slide.startLabel || null,
      outcomes: slide.outcomes || null,
      subsections: slide.subsections || null,
      columnHeaders: slide.columnHeaders || null,
      rows: slide.rows || null,
      cards: isQuote ? null : slide.cards || null,
      columns: isQuote ? null : slide.columns || null,
      sections: isQuote ? null : slide.sections || null,
      quote: quoteText,
      author: slide.author || null,
      authorRole: slide.authorRole || null,
      email: slide.email || null,
      phone: slide.phone || null,
      website: slide.website || null,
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
