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

  // Detect special layouts
  const isQuote =
    slide.layout === 'quote' ||
    slide.layoutId === 'quote-highlight' ||
    Boolean(slide.quote);
  const isStat =
    Boolean(slide.percentage || slide.number || slide.label) ||
    Boolean(
      slide.layoutId &&
        (slide.layoutId.includes('stat') ||
          slide.layoutId.includes('kpi') ||
          slide.layoutId.includes('metric'))
    );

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
    ...(isQuote ? { quote, author, authorRole } : {}),
    ...(isStat ? { percentage: statValue, number: statValue, label: statLabel } : {}),
  };

  const getCleanUpdates = () => {
    const cleanPoints = points.map((p) => sanitizePoint(p).trim()).filter(Boolean);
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
      ...(isQuote ? { quote: quote.trim(), author: author.trim(), authorRole: authorRole.trim() } : {}),
      ...(isStat
        ? {
            percentage: statValue.trim(),
            number: statValue.trim(),
            label: statLabel.trim(),
          }
        : {}),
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

        {/* Centered Slide Stepper */}
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => handleSlideChange(Math.max(0, activeSlideIndex - 1))}
            disabled={activeSlideIndex === 0}
            className="w-7 h-7 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] disabled:opacity-35 cursor-pointer transition-colors"
          >
            <ChevronLeftIcon className="w-3.5 h-3.5" />
          </button>
          <span className="text-[13px] font-bold text-[var(--sf-text)] min-w-[44px] text-center">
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

        {/* Category Tag */}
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

        {/* Slide Title */}
        <div>
          <label htmlFor="editSlideTitle" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
            Slide Title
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

        {/* Subtitle / Tagline */}
        <div>
          <label htmlFor="editSlideSubtitle" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
            Subtitle / Tagline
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

        {/* Description / Detailed Narrative */}
        <div>
          <label htmlFor="editSlideDescription" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
            Description / Narrative <span className="text-[11px] font-normal text-[var(--sf-text-muted)]">(paragraph explanation)</span>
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

        {/* Key Points / Highlights */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-bold text-[var(--sf-text)]">
              Key Points / Highlights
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
                  placeholder={`Point #${idx + 1}...`}
                  className="flex-1 min-w-0 bg-transparent text-[13px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleDeletePoint(idx)}
                  title="Remove key point"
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
              <span>Add Key Point</span>
            </button>
          </div>
        </div>

        {/* Quote & Speaker Attribution (conditional) */}
        {isQuote && (
          <div className="p-3.5 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] space-y-3">
            <span className="block text-[12.5px] font-bold text-[var(--sf-accent-text)]">
              Quote &amp; Attribution
            </span>
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                Quote Text
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Enter quote..."
                className="w-full resize-none rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Author / Speaker
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Satya Nadella"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Role / Title
                </label>
                <input
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="e.g. CEO, Microsoft"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Key Metric Highlight Section (conditional) */}
        {isStat && (
          <div className="p-3.5 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] space-y-3">
            <span className="block text-[12.5px] font-bold text-[var(--sf-accent-text)]">
              Metric / Stat Highlight
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Value (e.g. 88%, $10M)
                </label>
                <input
                  type="text"
                  value={statValue}
                  onChange={(e) => setStatValue(e.target.value)}
                  placeholder="e.g. 70%"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] font-bold text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--sf-text-muted)] mb-1">
                  Label
                </label>
                <input
                  type="text"
                  value={statLabel}
                  onChange={(e) => setStatLabel(e.target.value)}
                  placeholder="e.g. Enterprise Share"
                  className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] px-3 py-2 text-[12.5px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:outline-none"
                />
              </div>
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
