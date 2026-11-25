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
import SlideCanvas from './SlideCanvas';

function sanitizePoint(p) {
  if (typeof p === 'string') return p;
  if (!p) return '';
  return p.title || p.label || p.text || p.name || String(p);
}

/**
 * Categorizes a slide to determine the tailored input fields and labels to present.
 */
function getLayoutMeta(slide) {
  const l = (slide.layout || '').toLowerCase();
  const lid = (slide.layoutId || '').toLowerCase();
  const tag = (slide.tag || '').toUpperCase();
  const title = (slide.title || '').toLowerCase();

  // 1. Cover, Title-Only, Closing, Divider
  if (
    lid === 'cover-title' ||
    l === 'cover' ||
    lid === 'closing-thanks' ||
    tag === 'THANK YOU' ||
    /thank\s*you/i.test(title) ||
    lid === 'section-divider' ||
    (l === 'title-only' && !slide.quote)
  ) {
    const isClosing = lid === 'closing-thanks' || tag === 'THANK YOU' || /thank\s*you/i.test(title);
    return {
      type: 'cover-or-title',
      label: isClosing ? 'Closing / Thank You' : 'Cover / Title Slide',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: false,
      showQuote: false,
      showMetric: false,
    };
  }

  // 2. Quote & Testimonials (only when layout is quote/quote-highlight, or untyped/title-only with a quote)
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

  // 3. Stat / Metrics / Traction
  if (
    lid === 'single-percentage-highlight' ||
    lid === 'big-number-highlight' ||
    lid === 'traction-metrics' ||
    lid === 'kpi-metrics-highlight' ||
    lid === 'three-metrics-portrait' ||
    Boolean(slide.percentage || slide.number)
  ) {
    return {
      type: 'metric',
      label: 'Metric & KPI Highlight',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: true,
      showQuote: false,
      showMetric: true,
      pointsLabel: 'Supporting Metric Highlights',
      pointsItemPrefix: 'Takeaway',
      addPointLabel: 'Add Metric Point',
    };
  }

  // 4. Process, Roadmap, Timeline
  if (
    l === 'process' ||
    lid === 'timing-roadmap' ||
    lid === 'milestones-timeline' ||
    lid === 'roadmap-infographic'
  ) {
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
      pointsLabel: 'Process Steps / Milestones',
      pointsItemPrefix: 'Step',
      addPointLabel: 'Add Step',
    };
  }

  // 5. Columns, Comparison, Grids
  if (
    l === 'two-column' ||
    l === 'three-column' ||
    l === 'comparison' ||
    lid === 'two-column-overview' ||
    lid === 'three-column-case-overview' ||
    lid === 'three-ideas-grid' ||
    lid === 'four-ideas-grid' ||
    lid === 'four-quadrant-discussion' ||
    lid === 'swot-analysis'
  ) {
    return {
      type: 'columns-or-grid',
      label: l === 'comparison' ? 'Comparison Layout' : 'Multi-Column / Grid',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: true,
      showQuote: false,
      showMetric: false,
      pointsLabel: 'Columns / Card Pillars',
      pointsItemPrefix: 'Column',
      addPointLabel: 'Add Column / Card',
    };
  }

  // 6. Agenda & Table of Contents
  if (lid === 'table-of-contents' || lid === 'agenda' || tag === 'AGENDA') {
    return {
      type: 'agenda',
      label: 'Agenda & Table of Contents',
      showTag: true,
      showTitle: true,
      showSubtitle: true,
      showDescription: true,
      showPoints: true,
      showQuote: false,
      showMetric: false,
      pointsLabel: 'Agenda Sections / Topics',
      pointsItemPrefix: 'Section',
      addPointLabel: 'Add Section',
    };
  }

  // 7. Standard (image-left, image-right, title-image, list, photo-showcase)
  return {
    type: 'standard',
    label:
      l === 'image-left' || l === 'image-right' || l === 'title-image'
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
  const layoutMeta = getLayoutMeta(slide);

  const [title, setTitle] = useState((slide.title || '').replace('\n', ' '));
  const [tag, setTag] = useState(slide.tag || '');
  const [subtitle, setSubtitle] = useState(slide.subtitle || '');
  const [description, setDescription] = useState(slide.description || slide.body || '');
  const [points, setPoints] = useState(() => {
    const raw =
      slide.points && slide.points.length > 0
        ? slide.points
        : slide.cards && slide.cards.length > 0
        ? slide.cards
        : slide.sections && slide.sections.length > 0
        ? slide.sections
        : ['Design 10x faster', 'Collaborate in real-time', 'Ship with confidence'];
    return raw.map(sanitizePoint);
  });
  const [quote, setQuote] = useState(slide.quote || '');
  const [author, setAuthor] = useState(slide.author || '');
  const [authorRole, setAuthorRole] = useState(slide.authorRole || '');
  const [statValue, setStatValue] = useState(slide.percentage || slide.number || '');
  const [statLabel, setStatLabel] = useState(slide.label || '');

  useEffect(() => {
    setTitle((slide.title || '').replace('\n', ' '));
    setTag(slide.tag || '');
    setSubtitle(slide.subtitle || '');
    setDescription(slide.description || slide.body || '');
    const raw =
      slide.points && slide.points.length > 0
        ? slide.points
        : slide.cards && slide.cards.length > 0
        ? slide.cards
        : slide.sections && slide.sections.length > 0
        ? slide.sections
        : ['Design 10x faster', 'Collaborate in real-time', 'Ship with confidence'];
    setPoints(raw.map(sanitizePoint));
    setQuote(slide.quote || '');
    setAuthor(slide.author || '');
    setAuthorRole(slide.authorRole || '');
    setStatValue(slide.percentage || slide.number || '');
    setStatLabel(slide.label || '');
  }, [slide.id, slide.slideIndex]);

  const draftSlide = {
    ...slide,
    title,
    tag,
    subtitle,
    description,
    body: description,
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
    return {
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

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-4 space-y-3.5">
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

          {/* Current Layout Indicator */}
          <span className="px-2.5 py-0.5 rounded-full bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] text-[10.5px] font-bold">
            {layoutMeta.label}
          </span>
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
              {layoutMeta.type === 'cover-or-title' ? 'Deck Title / Main Headline' : 'Slide Title'}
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
              {layoutMeta.type === 'cover-or-title' ? 'Deck Subtitle' : 'Subtitle / Tagline'}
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

        {/* ─── 3. DYNAMIC ITEMS: Points / Steps / Columns / Agenda (Only for layouts that support items) ─── */}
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
