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
  const slide = slides[activeSlideIndex] || slides[0];

  const [title, setTitle] = useState(slide.title.replace('\n', ' '));
  const [subtitle, setSubtitle] = useState(slide.subtitle || '');
  const [points, setPoints] = useState(
    slide.points && slide.points.length > 0
      ? [...slide.points]
      : ['Design 10x faster', 'Collaborate in real-time', 'Ship with confidence']
  );

  useEffect(() => {
    setTitle(slide.title.replace('\n', ' '));
    setSubtitle(slide.subtitle || '');
    setPoints(
      slide.points && slide.points.length > 0
        ? [...slide.points]
        : ['Design 10x faster', 'Collaborate in real-time', 'Ship with confidence']
    );
  }, [slide.id, slide.title, slide.subtitle, slide.points]);

  const draftSlide = {
    ...slide,
    title,
    subtitle,
    points,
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

  const handleApply = () => {
    onApply(slide.id, {
      title: title.trim() || slide.title,
      subtitle: subtitle.trim(),
      points: points.map((p) => p.trim()).filter(Boolean),
    });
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
            onClick={() => onSelectSlide(Math.max(0, activeSlideIndex - 1))}
            disabled={activeSlideIndex === 0}
            className="w-7 h-7 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeftIcon className="w-3.5 h-3.5" />
          </button>
          <span className="text-[13px] font-bold text-[var(--sf-text)] min-w-[44px] text-center">
            {activeSlideIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={() => onSelectSlide(Math.min(slides.length - 1, activeSlideIndex + 1))}
            disabled={activeSlideIndex === slides.length - 1}
            className="w-7 h-7 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] disabled:opacity-35 cursor-pointer"
          >
            <ChevronRightIcon className="w-3.5 h-3.5" />
          </button>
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
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter slide title..."
              className="w-full bg-transparent px-3.5 pt-2.5 pb-6 text-[13px] font-medium text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
            />
            <span className="absolute right-3 bottom-1.5 text-[11px] font-medium text-[var(--sf-text-faint)]">
              {title.length} / 60
            </span>
          </div>
        </div>

        {/* Subtitle */}
        <div>
          <label htmlFor="editSlideSubtitle" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
            Subtitle
          </label>
          <div className="relative rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20 transition-all">
            <textarea
              id="editSlideSubtitle"
              rows={3}
              maxLength={120}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Enter slide subtitle..."
              className="w-full resize-none bg-transparent px-3.5 pt-2.5 pb-6 text-[13px] leading-[1.45] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
            />
            <span className="absolute right-3 bottom-1.5 text-[11px] font-medium text-[var(--sf-text-faint)]">
              {subtitle.length} / 120
            </span>
          </div>
        </div>

        {/* Key Points */}
        <div>
          <span className="block text-[13px] font-bold text-[var(--sf-text)] mb-2">Key Points</span>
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
                  placeholder="Enter key point..."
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
