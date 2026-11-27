import { useEffect, useState } from 'react';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GripIcon,
  PlusIcon,
  TrashIcon,
} from '../Icons';
import SubScreenHeader from './SubScreenHeader';
import SlideCanvas, { deriveMetricsFromPoints } from './SlideCanvas';

function sanitizePoint(p) {
  if (typeof p === 'string') return p;
  if (!p || typeof p !== 'object') return '';
  const heading = (p.title || p.heading || p.label || p.name || '').toString().trim();
  const detail = (p.description || p.detail || p.text || p.body || p.summary || '').toString().trim();
  if (heading && detail) {
    return heading.endsWith(':') ? `${heading} ${detail}` : `${heading}: ${detail}`;
  }
  return heading || detail || '';
}

const PITCH_EXCLUSIVE_LAYOUTS = new Set([
  'traction-metrics',
  'expected-growth',
  'investment-pie-chart',
  'timing-roadmap',
  'problem-solution',
]);

const CASE_EXCLUSIVE_LAYOUTS = new Set([
  'three-column-case-overview',
  'four-quadrant-discussion',
  'six-card-conclusion-grid',
  'single-percentage-highlight',
  'swot-analysis',
  'bar-chart-statistics',
  'milestones-timeline',
]);

const CLIENT_EXCLUSIVE_LAYOUTS = new Set([
  'one-column-list',
  'photo-showcase',
  'three-ideas-grid',
  'four-ideas-grid',
  'six-ideas-grid',
  'big-number-highlight',
  'kpi-metrics-highlight',
  'three-metrics-portrait',
  'roadmap-infographic',
]);

/**
 * Resolves which of the 3 presentation templates owns the active deck/slide.
 */
function getTemplateMeta(slide, theme, designMatch, slides = []) {
  const candidates = [
    slide?.templateId,
    slide?.template,
    typeof theme === 'string' ? theme : theme?.templateId || theme?.id || theme?.name,
    designMatch?.templateId,
    designMatch?.template,
    ...(Array.isArray(slides) ? slides.map((s) => s?.templateId || s?.template) : []),
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());

  const joined = candidates.join(' ');
  if (joined.includes('case') || joined.includes('clinical')) {
    return {
      id: 'case',
      label: 'Case Study',
      isTemplate: true,
      isPitchDeck: false,
      isCaseStudy: true,
      isClientReview: false,
    };
  }
  if (joined.includes('client') || joined.includes('review')) {
    return {
      id: 'client',
      label: 'Client Review',
      isTemplate: true,
      isPitchDeck: false,
      isCaseStudy: false,
      isClientReview: true,
    };
  }
  if (joined.includes('pitch') || joined.includes('freesia')) {
    return {
      id: 'pitch',
      label: 'Product Pitch',
      isTemplate: true,
      isPitchDeck: true,
      isCaseStudy: false,
      isClientReview: false,
    };
  }

  // Fallback: inspect layoutId hints on active slide or deck
  const deckLayoutIds = [
    slide?.layoutId,
    ...(Array.isArray(slides) ? slides.map((s) => s?.layoutId) : []),
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());

  if (deckLayoutIds.some((id) => CASE_EXCLUSIVE_LAYOUTS.has(id))) {
    return {
      id: 'case',
      label: 'Case Study',
      isTemplate: true,
      isPitchDeck: false,
      isCaseStudy: true,
      isClientReview: false,
    };
  }
  if (
    deckLayoutIds.some((id) => CLIENT_EXCLUSIVE_LAYOUTS.has(id)) ||
    slide?.email ||
    slide?.phone ||
    slide?.website
  ) {
    return {
      id: 'client',
      label: 'Client Review',
      isTemplate: true,
      isPitchDeck: false,
      isCaseStudy: false,
      isClientReview: true,
    };
  }
  if (deckLayoutIds.some((id) => PITCH_EXCLUSIVE_LAYOUTS.has(id))) {
    return {
      id: 'pitch',
      label: 'Product Pitch',
      isTemplate: true,
      isPitchDeck: true,
      isCaseStudy: false,
      isClientReview: false,
    };
  }

  return {
    id: 'default',
    label: 'Standard Theme',
    isTemplate: false,
    isPitchDeck: false,
    isCaseStudy: false,
    isClientReview: false,
  };
}

function extractMetrics(slide) {
  const source =
    Array.isArray(slide?.metrics) && slide.metrics.length > 0
      ? slide.metrics
      : Array.isArray(slide?.chartData?.metrics) && slide.chartData.metrics.length > 0
      ? slide.chartData.metrics
      : null;

  if (source) {
    return source.map((m) => ({
      primaryStat: String(m?.primaryStat ?? m?.value ?? m?.stat ?? ''),
      secondaryPercentage: String(m?.secondaryPercentage ?? ''),
      label: String(m?.label ?? ''),
      description: String(m?.description ?? ''),
    }));
  }

  const lid = (slide?.layoutId || '').toLowerCase();
  const isMetricsLayout =
    lid === 'traction-metrics' ||
    lid === 'kpi-metrics-highlight' ||
    lid === 'three-metrics-portrait' ||
    slide?.chartData?.type === 'metrics';

  if (isMetricsLayout && slide?.metrics == null) {
    const fallbackPoints =
      Array.isArray(slide?.points) && slide.points.length > 0
        ? slide.points
        : Array.isArray(slide?.cards) && slide.cards.length > 0
        ? slide.cards
        : [];
    const maxCount = lid === 'kpi-metrics-highlight' ? 6 : 3;
    return deriveMetricsFromPoints(fallbackPoints.map(sanitizePoint), maxCount);
  }

  return [];
}

function extractQuadrants(slide) {
  const source = Array.isArray(slide?.quadrants) ? slide.quadrants : [];
  return source.map((q) => ({
    letter: String(q?.letter ?? ''),
    label: String(q?.label ?? ''),
    description: String(q?.description ?? ''),
  }));
}

function extractSlices(slide) {
  const source =
    Array.isArray(slide?.slices) && slide.slices.length > 0
      ? slide.slices
      : Array.isArray(slide?.chartData?.slices) && slide.chartData.slices.length > 0
      ? slide.chartData.slices
      : [];
  return source.map((s) => ({
    label: String(s?.label ?? ''),
    percentage: s?.percentage !== undefined && s?.percentage !== null ? String(s.percentage) : '',
    amount: String(s?.amount ?? ''),
  }));
}

function extractBars(slide) {
  const source =
    Array.isArray(slide?.chartData?.bars) && slide.chartData.bars.length > 0
      ? slide.chartData.bars
      : Array.isArray(slide?.chart?.bars) && slide.chart.bars.length > 0
      ? slide.chart.bars
      : [];
  return source.map((b) => ({
    period: String(b?.period ?? b?.label ?? ''),
    value: b?.value !== undefined && b?.value !== null ? String(b.value) : '',
  }));
}

function extractKpis(slide) {
  const source =
    Array.isArray(slide?.kpis) && slide.kpis.length > 0
      ? slide.kpis
      : Array.isArray(slide?.chartData?.kpis) && slide.chartData.kpis.length > 0
      ? slide.chartData.kpis
      : [];
  return source.map((k) => ({
    label: String(k?.label ?? ''),
    value: String(k?.value ?? ''),
  }));
}

function extractMilestones(slide) {
  const source =
    Array.isArray(slide?.milestones) && slide.milestones.length > 0
      ? slide.milestones
      : Array.isArray(slide?.diagramData?.milestones) && slide.diagramData.milestones.length > 0
      ? slide.diagramData.milestones
      : [];
  return source.map((m) => ({
    timeframe: String(m?.timeframe ?? ''),
    title: String(m?.title ?? ''),
    description: String(m?.description ?? ''),
  }));
}

/**
 * Categorizes a slide by layout and template to show only the fields rendered in SlideCanvas.
 */
function getLayoutMeta(slide, templateMeta = {}) {
  const l = (slide.layout || '').toLowerCase();
  const lid = (slide.layoutId || '').toLowerCase();
  const tag = (slide.tag || '').toUpperCase();
  const title = (slide.title || '').toLowerCase();

  // 1. Section Divider (Case Study & Client Review: sectionNumber, title, subtitle)
  if (lid === 'section-divider') {
    return {
      type: 'section-divider',
      label: 'Section Divider',
      showSectionNumber: true,
      showTag: false,
      showTitle: true,
      showSubtitle: true,
      subtitleLabel: 'Section Subtitle',
      showDescription: false,
      showPoints: false,
      showQuote: false,
      showMetric: false,
    };
  }

  // 2. Closing / Thank You (Client Review renders contact details instead of tag)
  if (lid === 'closing-thanks' || l === 'closing' || tag === 'THANK YOU' || (/thank\s*you/i.test(title) && !l.includes('quote'))) {
    const showContact = Boolean(
      templateMeta.isClientReview || slide.email || slide.phone || slide.website
    );
    return {
      type: 'closing',
      label: 'Closing / Thank You',
      showTag: !templateMeta.isClientReview,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showContact,
      showPoints: false,
      showQuote: false,
      showMetric: false,
    };
  }

  // 3. Cover & Title Slides (Templates render no tag pill; Client Review uses subtitle as top eyebrow)
  if (lid === 'cover-title' || lid === 'cover' || l === 'cover' || (l === 'title-only' && !slide.quote)) {
    return {
      type: 'cover-or-title',
      label: 'Cover / Title Slide',
      showTag: !templateMeta.isTemplate && l === 'title-only',
      showTitle: true,
      showSubtitle: true,
      subtitleLabel: templateMeta.isClientReview ? 'Eyebrow / Subtitle' : 'Subtitle',
      showDescription: true,
      showPoints: false,
      showQuote: false,
      showMetric: false,
    };
  }

  // 4. Quote & Testimonials
  if (
    l === 'quote' ||
    lid === 'quote-highlight' ||
    ((!l || l === 'title-only') && Boolean(slide.quote))
  ) {
    return {
      type: 'quote',
      label: 'Quote & Testimonial',
      showTag: false,
      showTitle: false,
      showSubtitle: false,
      showDescription: false,
      showPoints: false,
      showQuote: true,
      showMetric: false,
    };
  }

  // 5. Multi-Metric KPI Cards (Pitch: traction-metrics; Client: kpi-metrics-highlight, three-metrics-portrait)
  if (
    lid === 'traction-metrics' ||
    lid === 'kpi-metrics-highlight' ||
    lid === 'three-metrics-portrait' ||
    slide.chartData?.type === 'metrics' ||
    (Array.isArray(slide.metrics) && slide.metrics.length > 0)
  ) {
    const maxMetrics = lid === 'kpi-metrics-highlight' ? 6 : 3;
    return {
      type: 'metrics-cards',
      label:
        lid === 'three-metrics-portrait'
          ? '3 Metrics Showcase'
          : lid === 'kpi-metrics-highlight'
          ? 'KPI Metrics Grid'
          : 'Traction & Metrics',
      showTag: true,
      showTitle: true,
      showSubtitle: false,
      showDescription: false,
      showPoints: false,
      showQuote: false,
      showMetric: false,
      showMetricsCards: true,
      maxMetrics,
    };
  }

  // 6. Single Stat / Big Number (Case Study: single-percentage-highlight; Client: big-number-highlight)
  if (
    lid === 'single-percentage-highlight' ||
    lid === 'big-number-highlight' ||
    Boolean(slide.percentage || slide.number)
  ) {
    return {
      type: 'metric',
      label: lid === 'big-number-highlight' ? 'Big Number Highlight' : 'Key Metric Highlight',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: false,
      showQuote: false,
      showMetric: true,
    };
  }

  // 7. Bar Chart & Growth Statistics (Pitch: expected-growth; Case Study: bar-chart-statistics)
  if (
    lid === 'expected-growth' ||
    lid === 'bar-chart-statistics' ||
    slide.chartData?.type === 'vertical-bar' ||
    (Array.isArray(slide.chart?.bars) && slide.chart.bars.length > 0)
  ) {
    return {
      type: 'bar-chart',
      label: lid === 'expected-growth' ? 'Expected Growth Chart' : 'Bar Chart & Statistics',
      showTag: true,
      showTitle: true,
      showSubtitle: false,
      showDescription: false,
      showPoints: false,
      showQuote: false,
      showMetric: false,
      showBarChart: true,
    };
  }

  // 8. Investment Allocation Pie Chart (Pitch Deck: investment-pie-chart)
  if (
    lid === 'investment-pie-chart' ||
    slide.chartData?.type === 'pie' ||
    (Array.isArray(slide.slices) && slide.slices.length > 0)
  ) {
    return {
      type: 'pie-chart',
      label: 'Investment Allocation',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: false,
      showQuote: false,
      showMetric: false,
      showPieChart: true,
    };
  }

  // 9. Timing / Milestones / Roadmap Timeline (Pitch, Case Study, Client Review)
  if (
    lid === 'timing-roadmap' ||
    lid === 'milestones-timeline' ||
    lid === 'roadmap-infographic' ||
    slide.diagramData?.type === 'roadmap' ||
    (Array.isArray(slide.milestones) && slide.milestones.length > 0)
  ) {
    return {
      type: 'milestones',
      label:
        lid === 'timing-roadmap'
          ? 'Timing & Roadmap'
          : lid === 'roadmap-infographic'
          ? 'Roadmap Infographic'
          : 'Milestones Timeline',
      showTag: true,
      showTitle: true,
      showSubtitle: false,
      showDescription: false,
      showPoints: false,
      showQuote: false,
      showMetric: false,
      showMilestones: true,
      maxMilestones: 5,
    };
  }

  // 10. Generic Process Steps
  if (l === 'process') {
    return {
      type: 'process',
      label: 'Process & Timeline',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: true,
      showQuote: false,
      showMetric: false,
      pointsLabel: 'Process Steps',
      pointsItemPrefix: 'Step',
      addPointLabel: 'Add Step',
    };
  }

  // 11. SWOT Analysis / Structured Quadrants
  if (
    lid === 'swot-analysis' ||
    ((lid === 'four-quadrant-discussion' || lid === 'four-ideas-grid') &&
      Array.isArray(slide.quadrants) &&
      slide.quadrants.length > 0)
  ) {
    return {
      type: 'quadrants',
      label: lid === 'swot-analysis' ? 'SWOT Analysis' : '4-Quadrant Matrix',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: false,
      showQuote: false,
      showMetric: false,
      showQuadrants: true,
    };
  }

  // 12. 6-Card Conclusion / 6 Ideas Grid (Case Study & Client Review: tag + title + cards, no subtitle/description)
  if (lid === 'six-card-conclusion-grid' || lid === 'six-ideas-grid') {
    return {
      type: 'six-grid',
      label: lid === 'six-ideas-grid' ? '6 Ideas Grid' : '6-Card Conclusion Grid',
      showTag: true,
      showTitle: true,
      showSubtitle: false,
      showDescription: false,
      showPoints: true,
      showQuote: false,
      showMetric: false,
      pointsLabel: '6 Cards / Key Ideas (Title: Detail)',
      pointsItemPrefix: 'Card',
      addPointLabel: 'Add Card',
    };
  }

  // 13. Columns, Comparison, 3/4-Card Grids
  if (
    l === 'two-column' ||
    l === 'three-column' ||
    l === 'comparison' ||
    lid === 'two-column-overview' ||
    lid === 'three-column-case-overview' ||
    lid === 'three-ideas-grid' ||
    lid === 'four-ideas-grid' ||
    lid === 'four-quadrant-discussion'
  ) {
    return {
      type: 'columns-or-grid',
      label:
        l === 'comparison'
          ? 'Comparison Layout'
          : lid === 'three-ideas-grid'
          ? '3 Ideas Grid'
          : lid === 'four-ideas-grid' || lid === 'four-quadrant-discussion'
          ? '4-Card Grid'
          : 'Multi-Column / Grid',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: true,
      showQuote: false,
      showMetric: false,
      pointsLabel: 'Columns / Card Pillars (Title: Detail)',
      pointsItemPrefix: 'Card',
      addPointLabel: 'Add Column / Card',
    };
  }

  // 14. Agenda & Table of Contents (Client Review renders no tag pill; all render no subtitle/description)
  if (lid === 'table-of-contents' || lid === 'agenda' || tag === 'AGENDA') {
    return {
      type: 'agenda',
      label: 'Agenda & Table of Contents',
      showTag: !templateMeta.isClientReview,
      showTitle: true,
      showSubtitle: false,
      showDescription: false,
      showPoints: true,
      showQuote: false,
      showMetric: false,
      pointsLabel: 'Agenda Sections / Topics',
      pointsItemPrefix: 'Section',
      addPointLabel: 'Add Section',
    };
  }

  // 15. Client Review List & Photo Showcase (No tag pill rendered)
  if (lid === 'one-column-list' || lid === 'photo-showcase') {
    const isPhoto = lid === 'photo-showcase';
    return {
      type: lid,
      label: isPhoto ? 'Photo Showcase' : 'One-Column List',
      showTag: false,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: true,
      showQuote: false,
      showMetric: false,
      pointsLabel: isPhoto ? 'Photo Captions / Callouts (up to 2)' : 'List Items',
      pointsItemPrefix: isPhoto ? 'Callout' : 'Item',
      addPointLabel: isPhoto ? 'Add Callout' : 'Add Item',
    };
  }

  // 16. Standard (image-left, image-right, title-image, list, problem-solution)
  return {
    type: 'standard',
    label:
      lid === 'outcomes-recommendations-tree'
        ? 'Outcomes & Recommendations'
        : l === 'image-left' || l === 'image-right' || l === 'title-image' || lid === 'feature-image-statement' || lid === 'abstract-summary-split'
        ? 'Image & Content'
        : 'List & Content',
    showTag: true,
    showTitle: true,
    showSubtitle: true,
    showDescription: true,
    showPoints: true,
    showQuote: false,
    showMetric: false,
    pointsLabel: 'Key Points / Highlights',
    pointsItemPrefix: 'Point',
    addPointLabel: 'Add Key Point',
  };
}

export default function EditContentView({
  uiMode,
  slides,
  activeSlideIndex,
  onSelectSlide,
  theme,
  designMatch,
  onApply,
  onBack,
}) {
  const slide = slides[activeSlideIndex] || slides[0] || {};
  const templateMeta = getTemplateMeta(slide, theme, designMatch, slides);
  const layoutMeta = getLayoutMeta(slide, templateMeta);

  const getInitialPoints = (s) => {
    const raw =
      s.points && s.points.length > 0
        ? s.points
        : s.cards && s.cards.length > 0
        ? s.cards
        : s.columns && s.columns.length > 0
        ? s.columns
        : s.sections && s.sections.length > 0
        ? s.sections
        : ['Design 10x faster', 'Collaborate in real-time', 'Ship with confidence'];
    return raw.map(sanitizePoint);
  };

  const [title, setTitle] = useState((slide.title || '').replace('\n', ' '));
  const [tag, setTag] = useState(slide.tag || '');
  const [subtitle, setSubtitle] = useState(slide.subtitle || '');
  const [description, setDescription] = useState(slide.description || slide.body || '');
  const [sectionNumber, setSectionNumber] = useState(slide.sectionNumber || '');
  const [email, setEmail] = useState(slide.email || '');
  const [phone, setPhone] = useState(slide.phone || '');
  const [website, setWebsite] = useState(slide.website || '');
  const [points, setPoints] = useState(() => getInitialPoints(slide));
  const [quote, setQuote] = useState(slide.quote || '');
  const [author, setAuthor] = useState(slide.author || '');
  const [authorRole, setAuthorRole] = useState(slide.authorRole || '');
  const [statValue, setStatValue] = useState(slide.percentage || slide.number || '');
  const [statLabel, setStatLabel] = useState(slide.label || '');
  const [metrics, setMetrics] = useState(() => extractMetrics(slide));
  const [quadrants, setQuadrants] = useState(() => extractQuadrants(slide));
  const [slices, setSlices] = useState(() => extractSlices(slide));
  const [chartBars, setChartBars] = useState(() => extractBars(slide));
  const [chartKpis, setChartKpis] = useState(() => extractKpis(slide));
  const [milestones, setMilestones] = useState(() => extractMilestones(slide));

  useEffect(() => {
    setTitle((slide.title || '').replace('\n', ' '));
    setTag(slide.tag || '');
    setSubtitle(slide.subtitle || '');
    setDescription(slide.description || slide.body || '');
    setSectionNumber(slide.sectionNumber || '');
    setEmail(slide.email || '');
    setPhone(slide.phone || '');
    setWebsite(slide.website || '');
    setPoints(getInitialPoints(slide));
    setQuote(slide.quote || '');
    setAuthor(slide.author || '');
    setAuthorRole(slide.authorRole || '');
    setStatValue(slide.percentage || slide.number || '');
    setStatLabel(slide.label || '');
    setMetrics(extractMetrics(slide));
    setQuadrants(extractQuadrants(slide));
    setSlices(extractSlices(slide));
    setChartBars(extractBars(slide));
    setChartKpis(extractKpis(slide));
    setMilestones(extractMilestones(slide));
  }, [slide.id, slide.slideIndex, slide.layout, slide.layoutId]);

  const toNumericOrZero = (raw) => {
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const normalizedDraftSlices = slices.map((s) => ({
    label: s.label,
    percentage: toNumericOrZero(s.percentage),
    amount: s.amount,
  }));

  const normalizedDraftBars = chartBars.map((b) => ({
    period: b.period,
    value: toNumericOrZero(b.value),
  }));

  const draftSlide = {
    ...slide,
    title,
    tag,
    subtitle,
    description,
    body: description,
    ...(layoutMeta.showSectionNumber ? { sectionNumber } : {}),
    ...(layoutMeta.showContact ? { email, phone, website } : {}),
    points,
    cards: points,
    columns: points,
    sections: points,
    quote,
    author,
    authorRole,
    percentage: statValue,
    number: statValue,
    label: statLabel,
    ...(layoutMeta.showMetricsCards
      ? {
          metrics,
          ...(slide.chartData ? { chartData: { ...slide.chartData, metrics } } : {}),
        }
      : {}),
    ...(layoutMeta.showQuadrants ? { quadrants } : {}),
    ...(layoutMeta.showPieChart
      ? {
          slices: normalizedDraftSlices,
          ...(slide.chartData
            ? { chartData: { ...slide.chartData, slices: normalizedDraftSlices } }
            : {}),
        }
      : {}),
    ...(layoutMeta.showBarChart
      ? {
          kpis: chartKpis,
          chart: { ...(slide.chart || {}), bars: normalizedDraftBars },
          chartData: {
            ...(slide.chartData || {}),
            type: slide.chartData?.type || 'vertical-bar',
            bars: normalizedDraftBars,
            kpis: chartKpis,
          },
        }
      : {}),
    ...(layoutMeta.showMilestones
      ? {
          milestones,
          diagramData: {
            ...(slide.diagramData || {}),
            type: slide.diagramData?.type || 'roadmap',
            milestones,
          },
        }
      : {}),
  };

  const getCleanUpdates = () => {
    const cleanPoints = points.map((p) => sanitizePoint(p).trim()).filter(Boolean);
    if (layoutMeta.type === 'quote') {
      const cleanQuote = quote.trim();
      return {
        tag: '',
        title: '',
        subtitle: '',
        description: '',
        body: '',
        points: [],
        cards: [],
        columns: [],
        sections: [],
        quote: cleanQuote,
        author: author.trim(),
        authorRole: authorRole.trim(),
        content: {
          type: 'quote',
          items: cleanQuote ? [cleanQuote] : [],
        },
      };
    }

    const updates = {
      title: title.trim() || slide.title,
      tag: tag.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      body: description.trim(),
      points: cleanPoints,
      cards: cleanPoints,
      columns: cleanPoints,
      sections: cleanPoints,
      quote: quote.trim(),
      author: author.trim(),
      authorRole: authorRole.trim(),
      percentage: statValue.trim(),
      number: statValue.trim(),
      label: statLabel.trim(),
    };

    if (layoutMeta.showSectionNumber) {
      updates.sectionNumber = sectionNumber.trim();
    }

    if (layoutMeta.showContact) {
      updates.email = email.trim();
      updates.phone = phone.trim();
      updates.website = website.trim();
    }

    if (layoutMeta.showMetricsCards) {
      const cleanMetrics = metrics
        .map((m) => ({
          primaryStat: m.primaryStat.trim(),
          secondaryPercentage: m.secondaryPercentage.trim(),
          label: m.label.trim(),
          description: m.description.trim(),
        }))
        .filter((m) => m.primaryStat || m.secondaryPercentage || m.label || m.description);
      updates.metrics = cleanMetrics;
      if (slide.chartData) {
        updates.chartData = { ...slide.chartData, metrics: cleanMetrics };
      }
    }

    if (layoutMeta.showQuadrants) {
      updates.quadrants = quadrants
        .map((q) => ({
          letter: q.letter.trim(),
          label: q.label.trim(),
          description: q.description.trim(),
        }))
        .filter((q) => q.letter || q.label || q.description);
    }

    if (layoutMeta.showPieChart) {
      const cleanSlices = slices
        .map((s) => ({
          label: s.label.trim(),
          percentage: toNumericOrZero(s.percentage),
          amount: s.amount.trim(),
        }))
        .filter((s) => s.label || s.percentage > 0 || s.amount);
      updates.slices = cleanSlices;
      if (slide.chartData) {
        updates.chartData = { ...slide.chartData, slices: cleanSlices };
      }
    }

    if (layoutMeta.showBarChart) {
      const cleanBars = chartBars
        .map((b) => ({
          period: b.period.trim(),
          value: toNumericOrZero(b.value),
        }))
        .filter((b) => b.period || b.value > 0);
      const cleanKpis = chartKpis
        .map((k) => ({
          label: k.label.trim(),
          value: k.value.trim(),
        }))
        .filter((k) => k.label || k.value);
      updates.kpis = cleanKpis;
      updates.chart = { ...(slide.chart || {}), bars: cleanBars };
      updates.chartData = {
        ...(slide.chartData || {}),
        type: slide.chartData?.type || 'vertical-bar',
        bars: cleanBars,
        kpis: cleanKpis,
      };
    }

    if (layoutMeta.showMilestones) {
      const cleanMilestones = milestones
        .map((m) => ({
          timeframe: m.timeframe.trim(),
          title: m.title.trim(),
          description: m.description.trim(),
        }))
        .filter((m) => m.timeframe || m.title || m.description);
      updates.milestones = cleanMilestones;
      updates.diagramData = {
        ...(slide.diagramData || {}),
        type: slide.diagramData?.type || 'roadmap',
        milestones: cleanMilestones,
      };
    }

    return updates;
  };

  const updateArrayField = (setter, idx, field, value) => {
    setter((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  const removeArrayItem = (setter, idx) => {
    setter((prev) => prev.filter((_, i) => i !== idx));
  };

  const appendArrayItem = (setter, templateItem) => {
    setter((prev) => [...prev, templateItem]);
  };

  const handlePointChange = (idx, value) => {
    setPoints((prev) => prev.map((p, i) => (i === idx ? value : p)));
  };

  const handleDeletePoint = (idx) => {
    setPoints((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddPoint = () => {
    setPoints((prev) => [...prev, '']);
  };

  const handleSlideChange = (newIndex) => {
    if (newIndex < 0 || newIndex >= slides.length || newIndex === activeSlideIndex) return;
    onApply(slide.id, getCleanUpdates());
    onSelectSlide(newIndex);
  };

  const handleApply = () => {
    onApply(slide.id, getCleanUpdates());
    onBack();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <SubScreenHeader title="Edit Content" onBack={onBack} />

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pt-3 pb-4 space-y-3.5">
        {/* Live Slide Preview */}
        <SlideCanvas
          slide={draftSlide}
          theme={theme}
          uiMode={uiMode}
          compact
          designMatch={designMatch}
        />

        {/* Slide Stepper with Dynamic Layout Badge */}
        <div className="flex items-center justify-between px-1 pt-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSlideChange(Math.max(0, activeSlideIndex - 1))}
              disabled={activeSlideIndex === 0}
              className="w-7 h-7 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] disabled:opacity-35 cursor-pointer transition-colors"
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
            </button>
            <span className="text-[12.5px] font-bold text-[var(--sf-text)] min-w-[40px] text-center">
              {activeSlideIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => handleSlideChange(Math.min(slides.length - 1, activeSlideIndex + 1))}
              disabled={activeSlideIndex === slides.length - 1}
              className="w-7 h-7 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] disabled:opacity-35 cursor-pointer transition-colors"
            >
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Active Template + Layout Indicator */}
          <div className="flex items-center gap-1.5 min-w-0">
            {templateMeta.isTemplate && (
              <span className="px-2 py-0.5 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] text-[var(--sf-text-muted)] text-[10px] font-semibold truncate">
                {templateMeta.label}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] text-[10.5px] font-bold truncate">
              {layoutMeta.label}
            </span>
          </div>
        </div>

        {/* ─── 1. QUOTE SLIDE: Quote & Attribution (Primary Fields at Top) ─── */}
        {layoutMeta.showQuote && (
          <div className="p-3.5 rounded-2xl border border-[var(--sf-accent-soft-border)] bg-[var(--sf-surface-active)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-bold text-[var(--sf-accent-text)]">
                Quote &amp; Speaker
              </span>
              <span className="text-[18px] font-black text-[var(--sf-accent)] leading-none">“</span>
            </div>
            <div>
              <label htmlFor="editSlideQuote" className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                Quote Text
              </label>
              <textarea
                id="editSlideQuote"
                rows={3}
                maxLength={240}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Enter quotation..."
                className="w-full resize-none rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[13px] leading-snug font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="editSlideAuthor" className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Speaker Name
                </label>
                <input
                  id="editSlideAuthor"
                  type="text"
                  maxLength={50}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Sarah Chen"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="editSlideAuthorRole" className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Title / Role
                </label>
                <input
                  id="editSlideAuthorRole"
                  type="text"
                  maxLength={60}
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="e.g. Head of Product"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ─── 2. METRIC SLIDE: Key Metric Highlight (Primary Fields at Top) ─── */}
        {layoutMeta.showMetric && (
          <div className="p-3.5 rounded-2xl border border-[var(--sf-accent-soft-border)] bg-[var(--sf-surface-active)] space-y-2.5">
            <span className="block text-[12.5px] font-bold text-[var(--sf-accent-text)]">
              Metric / KPI Highlight
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="editSlideStatValue" className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Metric Value
                </label>
                <input
                  id="editSlideStatValue"
                  type="text"
                  maxLength={20}
                  value={statValue}
                  onChange={(e) => setStatValue(e.target.value)}
                  placeholder="e.g. 3.4×, 88%, $10M"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[14px] font-black text-[var(--sf-accent-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="editSlideStatLabel" className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Metric Label
                </label>
                <input
                  id="editSlideStatLabel"
                  type="text"
                  maxLength={40}
                  value={statLabel}
                  onChange={(e) => setStatLabel(e.target.value)}
                  placeholder="e.g. Velocity Increase"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ─── SECTION NUMBER (Section Divider Slides) ─── */}
        {layoutMeta.showSectionNumber && (
          <div className="p-3.5 rounded-2xl border border-[var(--sf-accent-soft-border)] bg-[var(--sf-surface-active)]">
            <label htmlFor="editSectionNumber" className="block text-[12.5px] font-bold text-[var(--sf-accent-text)] mb-1.5">
              Section Number
            </label>
            <input
              id="editSectionNumber"
              type="text"
              maxLength={8}
              value={sectionNumber}
              onChange={(e) => setSectionNumber(e.target.value)}
              placeholder="e.g. 01"
              className="w-28 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[15px] font-black tracking-wider text-[var(--sf-accent-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
            />
          </div>
        )}

        {/* Category Tag */}
        {layoutMeta.showTag !== false && (
          <div>
            <label htmlFor="editSlideTag" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              Category Tag <span className="text-[11px] font-normal text-[var(--sf-text-muted)]">(pill badge at top)</span>
            </label>
            <div className="relative rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20 transition-all">
              <input
                id="editSlideTag"
                type="text"
                maxLength={40}
                value={tag}
                onChange={(e) => setTag(e.target.value.toUpperCase())}
                placeholder="e.g. OVERVIEW, OPPORTUNITY, SOLUTION..."
                className="w-full bg-transparent px-3.5 pt-2.5 pb-6 text-[12.5px] font-semibold uppercase tracking-wider text-[var(--sf-accent-text)] placeholder:text-[var(--sf-placeholder)] placeholder:normal-case placeholder:font-normal focus:outline-none"
              />
              <span className="absolute right-3 bottom-1.5 text-[11px] font-medium text-[var(--sf-text-faint)]">
                {tag.length} / 40
              </span>
            </div>
          </div>
        )}

        {/* Slide Title */}
        {layoutMeta.showTitle !== false && (
          <div>
            <label htmlFor="editSlideTitle" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              {layoutMeta.type === 'cover-or-title'
                ? 'Deck Title / Main Headline'
                : layoutMeta.type === 'closing'
                ? 'Closing Headline'
                : 'Slide Title'}
            </label>
            <div className="relative rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20 transition-all">
              <input
                id="editSlideTitle"
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter slide title..."
                className="w-full bg-transparent px-3.5 pt-2.5 pb-6 text-[13px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
              />
              <span className="absolute right-3 bottom-1.5 text-[11px] font-medium text-[var(--sf-text-faint)]">
                {title.length} / 80
              </span>
            </div>
          </div>
        )}

        {/* Subtitle / Tagline */}
        {layoutMeta.showSubtitle !== false && (
          <div>
            <label htmlFor="editSlideSubtitle" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              {layoutMeta.subtitleLabel ||
                (layoutMeta.type === 'cover-or-title' ? 'Deck Subtitle' : 'Subtitle / Tagline')}
            </label>
            <div className="relative rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20 transition-all">
              <textarea
                id="editSlideSubtitle"
                rows={2}
                maxLength={160}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Enter slide subtitle or tagline..."
                className="w-full resize-none bg-transparent px-3.5 pt-2.5 pb-6 text-[13px] leading-[1.45] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
              />
              <span className="absolute right-3 bottom-1.5 text-[11px] font-medium text-[var(--sf-text-faint)]">
                {subtitle.length} / 160
              </span>
            </div>
          </div>
        )}

        {/* Description / Detailed Narrative */}
        {layoutMeta.showDescription !== false && (
          <div>
            <label htmlFor="editSlideDescription" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              Description / Narrative <span className="text-[11px] font-normal text-[var(--sf-text-muted)]">(paragraph text)</span>
            </label>
            <div className="relative rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20 transition-all">
              <textarea
                id="editSlideDescription"
                rows={4}
                maxLength={800}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter detailed narrative or explanatory text for this slide..."
                className="w-full resize-none bg-transparent px-3.5 pt-2.5 pb-6 text-[13px] leading-[1.45] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
              />
              <span className="absolute right-3 bottom-1.5 text-[11px] font-medium text-[var(--sf-text-faint)]">
                {description.length} / 800
              </span>
            </div>
          </div>
        )}

        {/* ─── 3. CLOSING CONTACT DETAILS (Client Review Closing Slide) ─── */}
        {layoutMeta.showContact && (
          <div className="p-3.5 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)] space-y-2.5">
            <span className="block text-[12.5px] font-bold text-[var(--sf-text)]">
              Contact Information
            </span>
            <div className="space-y-2">
              <div>
                <label htmlFor="editContactEmail" className="block text-[11px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Email
                </label>
                <input
                  id="editContactEmail"
                  type="text"
                  maxLength={80}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hello@company.com"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-1.5 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="editContactPhone" className="block text-[11px] font-semibold text-[var(--sf-text-muted)] mb-1">
                    Phone
                  </label>
                  <input
                    id="editContactPhone"
                    type="text"
                    maxLength={40}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 234-5678"
                    className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-1.5 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="editContactWebsite" className="block text-[11px] font-semibold text-[var(--sf-text-muted)] mb-1">
                    Website
                  </label>
                  <input
                    id="editContactWebsite"
                    type="text"
                    maxLength={80}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="www.company.com"
                    className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-1.5 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── 4. MULTI-METRIC KPI CARDS (Traction Metrics / KPI Grid / Three Metrics) ─── */}
        {layoutMeta.showMetricsCards && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">
                KPI / Metric Cards
              </span>
              <span className="text-[11px] text-[var(--sf-text-muted)]">
                {metrics.length} / {layoutMeta.maxMetrics} cards
              </span>
            </div>
            <div className="space-y-2.5">
              {metrics.map((metric, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sf-accent-text)]">
                      Metric #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeArrayItem(setMetrics, idx)}
                      title="Remove metric card"
                      className="p-1 rounded-lg text-[var(--sf-text-faint)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={metric.primaryStat}
                      onChange={(e) => updateArrayField(setMetrics, idx, 'primaryStat', e.target.value)}
                      placeholder="Primary stat (e.g. $4.2M)"
                      className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-bold text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={20}
                      value={metric.secondaryPercentage}
                      onChange={(e) => updateArrayField(setMetrics, idx, 'secondaryPercentage', e.target.value)}
                      placeholder="Delta (e.g. +142% YoY)"
                      className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={60}
                    value={metric.label}
                    onChange={(e) => updateArrayField(setMetrics, idx, 'label', e.target.value)}
                    placeholder="Metric title / label..."
                    className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={140}
                    value={metric.description}
                    onChange={(e) => updateArrayField(setMetrics, idx, 'description', e.target.value)}
                    placeholder="Short supporting context..."
                    className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                  />
                </div>
              ))}
              {metrics.length < (layoutMeta.maxMetrics || 6) && (
                <button
                  type="button"
                  onClick={() =>
                    appendArrayItem(setMetrics, {
                      primaryStat: '',
                      secondaryPercentage: '',
                      label: '',
                      description: '',
                    })
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Add Metric Card</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ─── 5. SWOT & STRUCTURED QUADRANTS ─── */}
        {layoutMeta.showQuadrants && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">
                Quadrant Cards
              </span>
              <span className="text-[11px] text-[var(--sf-text-muted)]">
                {quadrants.length} {quadrants.length === 1 ? 'quadrant' : 'quadrants'}
              </span>
            </div>
            <div className="space-y-2.5">
              {quadrants.map((q, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sf-accent-text)]">
                      Quadrant #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeArrayItem(setQuadrants, idx)}
                      title="Remove quadrant"
                      className="p-1 rounded-lg text-[var(--sf-text-faint)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={q.letter}
                      onChange={(e) => updateArrayField(setQuadrants, idx, 'letter', e.target.value)}
                      placeholder="S"
                      className="w-12 text-center rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2 py-1.5 text-[12.5px] font-black text-[var(--sf-accent-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={60}
                      value={q.label}
                      onChange={(e) => updateArrayField(setQuadrants, idx, 'label', e.target.value)}
                      placeholder="Heading (e.g. Strengths)"
                      className="flex-1 min-w-0 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    maxLength={220}
                    value={q.description}
                    onChange={(e) => updateArrayField(setQuadrants, idx, 'description', e.target.value)}
                    placeholder="Quadrant details..."
                    className="w-full resize-none rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                  />
                </div>
              ))}
              {quadrants.length < 4 && (
                <button
                  type="button"
                  onClick={() =>
                    appendArrayItem(setQuadrants, { letter: '', label: '', description: '' })
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Add Quadrant</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ─── 6. PIE CHART SLICES (Investment Allocation) ─── */}
        {layoutMeta.showPieChart && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">
                Allocation Slices
              </span>
              <span className="text-[11px] text-[var(--sf-text-muted)]">
                {slices.length} {slices.length === 1 ? 'slice' : 'slices'}
              </span>
            </div>
            <div className="space-y-2.5">
              {slices.map((s, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sf-accent-text)]">
                      Slice #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeArrayItem(setSlices, idx)}
                      title="Remove slice"
                      className="p-1 rounded-lg text-[var(--sf-text-faint)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={60}
                    value={s.label}
                    onChange={(e) => updateArrayField(setSlices, idx, 'label', e.target.value)}
                    placeholder="Category label (e.g. R&D)"
                    className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={s.percentage}
                      onChange={(e) => updateArrayField(setSlices, idx, 'percentage', e.target.value)}
                      placeholder="% share (e.g. 40)"
                      className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-bold text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={30}
                      value={s.amount}
                      onChange={(e) => updateArrayField(setSlices, idx, 'amount', e.target.value)}
                      placeholder="Amount (e.g. $2.0M)"
                      className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => appendArrayItem(setSlices, { label: '', percentage: '', amount: '' })}
                className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Add Slice</span>
              </button>
            </div>
          </div>
        )}

        {/* ─── 7. BAR CHART BARS & SUMMARY KPI BADGES ─── */}
        {layoutMeta.showBarChart && (
          <div className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-[var(--sf-text)]">
                  Chart Data Bars
                </span>
                <span className="text-[11px] text-[var(--sf-text-muted)]">
                  {chartBars.length} {chartBars.length === 1 ? 'bar' : 'bars'}
                </span>
              </div>
              <div className="space-y-2">
                {chartBars.map((bar, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)]"
                  >
                    <input
                      type="text"
                      maxLength={30}
                      value={bar.period}
                      onChange={(e) => updateArrayField(setChartBars, idx, 'period', e.target.value)}
                      placeholder={`Period #${idx + 1} (e.g. Q1)`}
                      className="flex-1 min-w-0 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <input
                      type="number"
                      step="any"
                      value={bar.value}
                      onChange={(e) => updateArrayField(setChartBars, idx, 'value', e.target.value)}
                      placeholder="Value"
                      className="w-24 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-bold text-[var(--sf-accent-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeArrayItem(setChartBars, idx)}
                      title="Remove bar"
                      className="p-1 rounded-lg text-[var(--sf-text-faint)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => appendArrayItem(setChartBars, { period: '', value: '' })}
                  className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Add Chart Bar</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-bold text-[var(--sf-text)]">
                  Summary KPI Badges
                </span>
                <span className="text-[11px] text-[var(--sf-text-muted)]">
                  {chartKpis.length} {chartKpis.length === 1 ? 'badge' : 'badges'}
                </span>
              </div>
              <div className="space-y-2">
                {chartKpis.map((kpi, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)]"
                  >
                    <input
                      type="text"
                      maxLength={40}
                      value={kpi.label}
                      onChange={(e) => updateArrayField(setChartKpis, idx, 'label', e.target.value)}
                      placeholder="Label (e.g. YoY Growth)"
                      className="flex-1 min-w-0 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={24}
                      value={kpi.value}
                      onChange={(e) => updateArrayField(setChartKpis, idx, 'value', e.target.value)}
                      placeholder="+142%"
                      className="w-24 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-bold text-[var(--sf-accent-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeArrayItem(setChartKpis, idx)}
                      title="Remove KPI badge"
                      className="p-1 rounded-lg text-[var(--sf-text-faint)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => appendArrayItem(setChartKpis, { label: '', value: '' })}
                  className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Add KPI Badge</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── 8. ROADMAP MILESTONES (Timing / Milestones / Roadmap) ─── */}
        {layoutMeta.showMilestones && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">
                Roadmap Milestones
              </span>
              <span className="text-[11px] text-[var(--sf-text-muted)]">
                {milestones.length} / {layoutMeta.maxMilestones || 5} milestones
              </span>
            </div>
            <div className="space-y-2.5">
              {milestones.map((m, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sf-accent-text)]">
                      Milestone #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeArrayItem(setMilestones, idx)}
                      title="Remove milestone"
                      className="p-1 rounded-lg text-[var(--sf-text-faint)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={m.timeframe}
                      onChange={(e) => updateArrayField(setMilestones, idx, 'timeframe', e.target.value)}
                      placeholder="Q1 2026"
                      className="col-span-1 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12px] font-bold text-[var(--sf-accent-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      maxLength={60}
                      value={m.title}
                      onChange={(e) => updateArrayField(setMilestones, idx, 'title', e.target.value)}
                      placeholder="Milestone title"
                      className="col-span-2 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12.5px] font-semibold text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    maxLength={180}
                    value={m.description}
                    onChange={(e) => updateArrayField(setMilestones, idx, 'description', e.target.value)}
                    placeholder="Deliverable or phase summary..."
                    className="w-full resize-none rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-2.5 py-1.5 text-[12px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                  />
                </div>
              ))}
              {milestones.length < (layoutMeta.maxMilestones || 5) && (
                <button
                  type="button"
                  onClick={() =>
                    appendArrayItem(setMilestones, { timeframe: '', title: '', description: '' })
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Add Milestone</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ─── 9. DYNAMIC ITEMS: Points / Steps / Columns / Agenda (Only for layouts that support items) ─── */}
        {layoutMeta.showPoints && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">
                {layoutMeta.pointsLabel}
              </span>
              <span className="text-[11px] text-[var(--sf-text-muted)]">
                {points.length} {points.length === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div className="space-y-2">
              {points.map((pt, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] transition-colors"
                >
                  <GripIcon className="w-4 h-4 text-[var(--sf-text-faint)] shrink-0" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sf-accent)] shrink-0" />
                  <input
                    type="text"
                    value={pt}
                    onChange={(e) => handlePointChange(idx, e.target.value)}
                    placeholder={`${layoutMeta.pointsItemPrefix} #${idx + 1}...`}
                    className="flex-1 min-w-0 bg-transparent text-[13px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePoint(idx)}
                    title="Remove item"
                    className="p-1 rounded-lg text-[var(--sf-text-faint)] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddPoint}
                className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
                <span>{layoutMeta.addPointLabel}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Primary CTA */}
      <div className="shrink-0 px-4 pt-2.5 pb-4 bg-[var(--sf-bg)] border-t border-[var(--sf-border-subtle)] transition-colors">
        <button
          type="button"
          onClick={handleApply}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 transition-all cursor-pointer"
        >
          <CheckIcon className="w-4 h-4" />
          <span>Apply Changes</span>
        </button>
      </div>
    </div>
  );
}
