import { useEffect, useRef, useState } from 'react';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  FigmaColorIcon,
  ImageIcon,
  LayoutIcon,
  PaletteIcon,
  PdfBadgeIcon,
  PencilIcon,
  PngBadgeIcon,
  PptxBadgeIcon,
  SparklesIcon,
  TrashIcon,
} from './Icons';
import CustomSelect from './CustomSelect';
import SlideCanvas, { slideHasReplaceableVisual } from './preview/SlideCanvas';
import {
  isHexColorDark,
  isPresetTemplateDeck,
  normalizeHexColor,
  resolveFontOption,
} from '../utils/exportSlideHelpers';

const THEME_OPTIONS = [
  {
    value: 'auto',
    label: 'Auto',
    description: 'Matches active mode',
    badge: 'Smart',
    icon: <SparklesIcon className="w-3.5 h-3.5 text-[var(--sf-accent-text)]" />,
  },
  {
    value: 'light',
    label: 'Light',
    description: 'Bright lavender tint',
    icon: (
      <span className="w-4 h-4 rounded-full bg-gradient-to-br from-white to-[#DDD6FE] border border-[#C4B5FD]" />
    ),
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Deep indigo studio',
    icon: (
      <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#1E1B4B] to-[#7C3AED] border border-[#A78BFA]/60" />
    ),
  },
  {
    value: 'minimal',
    label: 'Minimal',
    description: 'Clean warm editorial',
    icon: (
      <span className="w-4 h-4 rounded-full bg-[#FAF8F5] border border-[#D6D3CD]" />
    ),
  },
];

const QUICK_EXPORT_ITEMS = [
  {
    id: 'figma',
    label: 'Insert into Figma',
    description: 'Editable canvas frames',
    icon: FigmaColorIcon,
    iconClass: 'w-4 h-4',
  },
  {
    id: 'pptx',
    label: 'Download PPTX',
    description: 'PowerPoint deck',
    icon: PptxBadgeIcon,
    iconClass: 'w-5 h-5',
  },
  {
    id: 'pdf',
    label: 'Download PDF',
    description: 'Shareable document',
    icon: PdfBadgeIcon,
    iconClass: 'w-5 h-5',
  },
  {
    id: 'png',
    label: 'Export as Images',
    description: 'High-res PNG slides',
    icon: PngBadgeIcon,
    iconClass: 'w-5 h-5',
  },
];

function SlideMiniThumb({ slide, isLight }) {
  const isTplThumb = isPresetTemplateDeck([slide]);
  const customThumbBg = !isTplThumb ? normalizeHexColor(slide?.backgroundColor) : '';
  const customThumbFont = !isTplThumb ? resolveFontOption(slide?.fontFamily) : null;
  const thumbIsLight = customThumbBg ? !isHexColorDark(customThumbBg) : isLight;
  const thumbBgStyle =
    customThumbBg || customThumbFont
      ? {
          ...(customThumbBg ? { background: customThumbBg } : {}),
          ...(customThumbFont ? { fontFamily: customThumbFont.cssFamily } : {}),
        }
      : undefined;
  const thumbBg = customThumbBg ? '' : thumbIsLight ? 'bg-white' : 'bg-[#1C163A]';
  const barPrimary = thumbIsLight ? 'bg-[#CBD5E1]' : 'bg-[#DDD6FE]/70';
  const barMuted = thumbIsLight ? 'bg-[#E2E8F0]' : 'bg-white/25';
  const thumbDotPrimary = customThumbBg
    ? thumbIsLight
      ? 'bg-[#1E293B]'
      : 'bg-white/90'
    : 'bg-[#8B5CF6]';
  const thumbDotSecondary = customThumbBg
    ? thumbIsLight
      ? 'bg-[#475569]'
      : 'bg-white/65'
    : 'bg-[#A78BFA]';

  if (slide.layout === 'quote' || slide.layoutId === 'quote-highlight') {
    const thumbQuote = slide.quote || slide.subtitle || slide.description || slide.title || 'Quote';
    return (
      <div
        style={thumbBgStyle}
        className={`w-full h-full ${thumbBg} p-1.5 flex flex-col items-center justify-center text-center gap-0.5`}
      >
        <span
          className={`text-[10px] leading-none font-black ${
            customThumbBg ? (thumbIsLight ? 'text-[#1E293B]' : 'text-white/80') : 'text-[#8B5CF6]'
          }`}
        >
          “
        </span>
        <div
          className={`text-[6.5px] font-bold leading-[1.15] line-clamp-2 break-words w-full ${
            thumbIsLight ? 'text-[#111827]' : 'text-white'
          }`}
        >
          {thumbQuote}
        </div>
        <div
          className={`h-1 w-1/2 rounded-full mt-0.5 ${
            customThumbBg ? (thumbIsLight ? 'bg-[#1E293B]/60' : 'bg-white/60') : 'bg-[#8B5CF6]/70'
          }`}
        />
      </div>
    );
  }

  if (slide.layout === 'list') {
    return (
      <div style={thumbBgStyle} className={`w-full h-full ${thumbBg} p-1.5 flex flex-col justify-center gap-1.5`}>
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${thumbDotPrimary} shrink-0`} />
          <div className="flex-1 space-y-0.5">
            <div className={`h-1 w-4/5 rounded-full ${barPrimary}`} />
            <div className={`h-1 w-3/5 rounded-full ${barMuted}`} />
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${thumbDotSecondary} shrink-0`} />
          <div className="flex-1 space-y-0.5">
            <div className={`h-1 w-4/5 rounded-full ${barPrimary}`} />
            <div className={`h-1 w-2/3 rounded-full ${barMuted}`} />
          </div>
        </div>
      </div>
    );
  }

  if (slide.layout === 'image-right' || slide.layout === 'image-left') {
    return (
      <div style={thumbBgStyle} className={`w-full h-full ${thumbBg} p-1.5 flex items-center gap-1.5`}>
        <div className="w-1/2 space-y-1">
          <div className={`h-1.5 w-4/5 rounded-full ${barPrimary}`} />
          <div className={`h-1 w-full rounded-full ${barMuted}`} />
          <div className={`h-1 w-3/4 rounded-full ${barMuted}`} />
        </div>
        <div
          className={`w-1/2 h-9 rounded-md flex items-end justify-center overflow-hidden p-0.5 ${
            customThumbBg
              ? thumbIsLight
                ? 'bg-[#E2E8F0]'
                : 'bg-white/15'
              : thumbIsLight
              ? 'bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE]'
              : 'bg-gradient-to-br from-[#352673] to-[#6D28D9]'
          }`}
        >
          <svg width="26" height="20" viewBox="0 0 36 26" fill="none">
            <circle
              cx="11"
              cy="8"
              r="2.2"
              fill={customThumbBg ? (thumbIsLight ? '#64748B' : '#FFFFFF') : thumbIsLight ? '#A78BFA' : '#E9D5FF'}
            />
            <path
              d="M2 24L13 11L21 19L26 14L34 24H2Z"
              fill={customThumbBg ? (thumbIsLight ? '#334155' : 'rgba(255,255,255,0.75)') : thumbIsLight ? '#7C3AED' : '#C4B5FD'}
            />
          </svg>
        </div>
      </div>
    );
  }

  if (slide.layout === 'process' || slide.bars) {
    return (
      <div style={thumbBgStyle} className={`w-full h-full ${thumbBg} p-1.5 flex items-end justify-between gap-1`}>
        <div className="w-1/3 self-center space-y-1">
          <div className={`h-1 w-full rounded-full ${barPrimary}`} />
          <div className={`h-1 w-3/4 rounded-full ${barMuted}`} />
          <div className={`h-1 w-4/5 rounded-full ${barMuted}`} />
        </div>
        <div className="flex-1 h-9 flex items-end gap-1">
          {[30, 45, 60, 75, 92].map((h, i) => (
            <div
              key={i}
              className={`flex-1 rounded-t-sm ${
                customThumbBg
                  ? thumbIsLight
                    ? 'bg-[#1E293B]'
                    : 'bg-white/85'
                  : 'bg-gradient-to-t from-[#7C3AED] to-[#C4B5FD]'
              }`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      style={thumbBgStyle}
      className={`w-full h-full relative overflow-hidden p-1.5 flex items-center justify-between ${
        customThumbBg
          ? ''
          : thumbIsLight
          ? 'bg-gradient-to-br from-[#F9F7FF] via-white to-[#DDD6FE]'
          : 'bg-gradient-to-br from-[#231854] via-[#1B1342] to-[#4C1D95]'
      }`}
    >
      <div className="w-[58%] space-y-1 z-10 min-w-0">
        <div
          className={`w-7 h-1.5 rounded-full ${
            customThumbBg
              ? thumbIsLight
                ? 'bg-[#CBD5E1]'
                : 'bg-white/30'
              : thumbIsLight
              ? 'bg-[#DDD6FE]'
              : 'bg-[#8B5CF6]/70'
          }`}
        />
        <div
          className={`text-[7px] font-extrabold leading-[1.1] line-clamp-2 break-words ${
            thumbIsLight ? 'text-[#111827]' : 'text-white'
          }`}
        >
          {(slide.title || '').replace('\n', ' ')}
        </div>
        <div className={`h-1 w-4/5 rounded-full ${barMuted}`} />
      </div>
      <div className="w-[36%] h-8 rounded bg-white/95 shadow-sm p-0.5 flex flex-col justify-between z-10">
        <div className="h-1 w-2/3 rounded-full bg-[#312E81]" />
        <div className={`h-4 rounded-sm ${customThumbBg ? 'bg-[#E2E8F0]' : 'bg-[#DDD6FE]'}`} />
      </div>
    </div>
  );
}

export default function PreviewTab({
  uiMode,
  slides,
  activeSlideIndex,
  onSelectSlide,
  onDuplicateSlide,
  onDeleteSlide,
  theme,
  onThemeChange,
  designMatchEnabled,
  isTemplateDeck: isTemplateDeckProp,
  onOpenSubView,
  onInsertFigma,
  onQuickExport,
}) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);
  const isLight = uiMode === 'light';

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [exportMenuOpen]);

  const currentSlide = slides[activeSlideIndex] || slides[0];
  const hasReplaceableVisual = slideHasReplaceableVisual(currentSlide);
  const isTemplateDeck =
    typeof isTemplateDeckProp === 'boolean' ? isTemplateDeckProp : isPresetTemplateDeck(slides);

  const actionRows = [
    {
      id: 'edit-content',
      title: 'Edit Content',
      subtitle: 'Modify text, titles, and key points',
      icon: PencilIcon,
      iconColor: 'text-[var(--sf-accent-text)]',
      featured: true,
    },
    {
      id: 'change-layout',
      title: 'Change Layout',
      subtitle: isTemplateDeck
        ? 'Disabled for preset templates (Pitch, Case Study, Client Review)'
        : 'Try different slide layouts',
      icon: LayoutIcon,
      iconColor: isTemplateDeck ? 'text-[var(--sf-text-faint)]' : 'text-[var(--sf-text-muted)]',
      disabled: isTemplateDeck,
    },
    {
      id: 'replace-visuals',
      title: 'Replace Visuals',
      subtitle: hasReplaceableVisual
        ? 'Update images, icons, or illustrations'
        : 'No image present on this slide',
      icon: ImageIcon,
      iconColor: hasReplaceableVisual
        ? 'text-[var(--sf-text-muted)]'
        : 'text-[var(--sf-text-faint)]',
      disabled: !hasReplaceableVisual,
    },
    {
      id: 'design-match',
      title: 'Design Match',
      subtitle: isTemplateDeck
        ? 'Disabled for preset templates (Pitch, Case Study, Client Review)'
        : 'Apply your Figma styles (colors, typography)',
      icon: SparklesIcon,
      iconColor: isTemplateDeck ? 'text-[var(--sf-text-faint)]' : 'text-[var(--sf-accent-text)]',
      badge: isTemplateDeck ? undefined : 'New',
      disabled: isTemplateDeck,
    },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pt-3 pb-4 space-y-3.5">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-[19px] font-extrabold tracking-tight text-[var(--sf-text)] leading-tight">
              Preview &amp; Edit
            </h1>
            <p className="text-[12px] text-[var(--sf-text-muted)] mt-0.5">
              Review, edit, and customize your slides.
            </p>
          </div>

          <CustomSelect
            id="previewThemeSelect"
            value={theme}
            options={THEME_OPTIONS}
            onChange={onThemeChange}
            size="sm"
            align="right"
            headerLabel="Presentation Theme"
            leadingIcon={<PaletteIcon className="w-4 h-4" />}
            renderTriggerValue={() => 'Theme'}
            menuClassName="min-w-[208px]"
          />
        </div>

        {/* Main Slide Canvas */}
        <SlideCanvas
          slide={currentSlide}
          theme={theme}
          uiMode={uiMode}
          designMatch={designMatchEnabled}
        />

        {/* Slide Stepper & Quick Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectSlide(Math.max(0, activeSlideIndex - 1))}
              disabled={activeSlideIndex === 0}
              className="w-8 h-8 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] hover:text-[var(--sf-text)] disabled:opacity-35 transition-colors cursor-pointer"
              title="Previous slide"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <span className="text-[13px] font-bold text-[var(--sf-text)] min-w-[44px] text-center">
              {activeSlideIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => onSelectSlide(Math.min(slides.length - 1, activeSlideIndex + 1))}
              disabled={activeSlideIndex === slides.length - 1}
              className="w-8 h-8 rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] hover:text-[var(--sf-text)] disabled:opacity-35 transition-colors cursor-pointer"
              title="Next slide"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenSubView('change-layout')}
              disabled={isTemplateDeck}
              className="h-8 px-2.5 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center gap-1.5 text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] hover:text-[var(--sf-accent-text)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title={isTemplateDeck ? 'Change Layout disabled for preset templates' : 'Change layout of this slide'}
            >
              <LayoutIcon className="w-3.5 h-3.5" />
              <span className="text-[11.5px] font-semibold">Change Layout</span>
            </button>
            <button
              type="button"
              onClick={onDuplicateSlide}
              className="w-8 h-8 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[var(--sf-accent)] hover:text-[var(--sf-accent-text)] transition-colors cursor-pointer"
              title="Duplicate slide"
            >
              <CopyIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onDeleteSlide}
              disabled={slides.length <= 1}
              className="w-8 h-8 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-text-2)] hover:border-[#F87171]/60 hover:text-[#F87171] disabled:opacity-35 transition-colors cursor-pointer"
              title="Delete slide"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Thumbnail Strip */}
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {slides.map((slide, idx) => {
            const isSelected = idx === activeSlideIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => onSelectSlide(idx)}
                className="flex flex-col items-center shrink-0 w-[86px] cursor-pointer group"
              >
                <div
                  className={`w-full h-[54px] rounded-xl overflow-hidden transition-all ${
                    isSelected
                      ? 'border-2 border-[var(--sf-accent)] shadow-[0_4px_14px_rgba(124,58,237,0.3)]'
                      : 'border border-[var(--sf-border)] group-hover:border-[var(--sf-border-hover)]'
                  }`}
                >
                  <SlideMiniThumb slide={slide} isLight={isLight} />
                </div>
                <span
                  className={`text-[11px] mt-1 ${
                    isSelected ? 'font-bold text-[var(--sf-text)]' : 'font-semibold text-[var(--sf-text-faint)]'
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* 4 Action Rows -> Open Dedicated Sub-Screens */}
        <div className="space-y-2">
          {actionRows.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.id}
                type="button"
                disabled={row.disabled}
                onClick={() => !row.disabled && onOpenSubView(row.id)}
                title={row.disabled ? row.subtitle : undefined}
                className={`w-full px-3.5 py-3 rounded-2xl border flex items-center justify-between text-left transition-all ${
                  row.disabled
                    ? 'bg-[var(--sf-surface)] border-[var(--sf-border)] opacity-45 cursor-not-allowed'
                    : row.featured
                    ? 'bg-[var(--sf-surface-active)] border-[var(--sf-border-hover)] hover:border-[var(--sf-accent)] cursor-pointer'
                    : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)] hover:bg-[var(--sf-surface-hover)] cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${row.iconColor}`} />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-bold text-[var(--sf-text)] leading-tight">
                        {row.title}
                      </span>
                      {row.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] text-[10px] font-bold leading-none">
                          {row.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[11.5px] text-[var(--sf-text-muted)] mt-0.5">
                      {row.subtitle}
                    </div>
                  </div>
                </div>
                <ChevronRightIcon className="w-4 h-4 text-[var(--sf-text-faint)] shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Split Primary CTA with Quick Export Popover */}
      <div ref={exportMenuRef} className="relative shrink-0 px-4 pt-2.5 pb-4 bg-[var(--sf-bg)] border-t border-[var(--sf-border-subtle)] transition-colors">
        {exportMenuOpen && (
          <div
            style={{ boxShadow: 'var(--sf-shadow-popover)' }}
            className="absolute right-4 bottom-full mb-2 w-[240px] z-50 rounded-2xl bg-[var(--sf-popover)] border border-[var(--sf-border-strong)] p-1.5 dropdown-pop-up"
          >
            <div className="px-2.5 pt-1 pb-1.5 mb-0.5 text-[10px] font-bold uppercase tracking-[0.07em] text-[var(--sf-text-faint)] border-b border-[var(--sf-border-subtle)]">
              Quick Export
            </div>
            <div className="space-y-0.5">
              {QUICK_EXPORT_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      onQuickExport(item.id);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-[var(--sf-popover-active)] transition-colors cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[var(--sf-surface-2)] border border-[var(--sf-border)] group-hover:border-[var(--sf-accent-soft-border)] flex items-center justify-center shrink-0">
                      <Icon className={item.iconClass} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[var(--sf-text)] leading-tight">
                        {item.label}
                      </div>
                      <div className="text-[10.5px] text-[var(--sf-text-muted)] leading-tight mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="w-full rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 flex items-stretch overflow-hidden">
          <button
            type="button"
            onClick={onInsertFigma}
            className="flex-1 py-3.5 pl-6 pr-3 text-white font-bold text-[15px] flex items-center justify-center gap-2.5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <FigmaColorIcon className="w-5 h-5" />
            <span>Insert into Figma</span>
          </button>
          <div className="w-px bg-white/25 my-2.5" />
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={exportMenuOpen}
            onClick={() => setExportMenuOpen((prev) => !prev)}
            title="More export options"
            className={`px-4 text-white flex items-center justify-center transition-colors cursor-pointer ${
              exportMenuOpen ? 'bg-white/20' : 'hover:bg-white/10'
            }`}
          >
            <ChevronDownIcon
              className={`w-4 h-4 transition-transform duration-200 ${
                exportMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
