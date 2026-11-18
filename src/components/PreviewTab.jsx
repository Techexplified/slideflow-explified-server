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
import SlideCanvas from './preview/SlideCanvas';

const THEME_OPTIONS = [
  {
    value: 'auto',
    label: 'Auto',
    description: 'Matches slide content',
    badge: 'Smart',
    icon: <SparklesIcon className="w-3.5 h-3.5 text-[#7C3AED]" />,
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
      <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#1E1B4B] to-[#6D28D9] border border-[#4C1D95]" />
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

function SlideMiniThumb({ slide }) {
  if (slide.layout === 'list') {
    return (
      <div className="w-full h-full bg-white p-1.5 flex flex-col justify-center gap-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#DDD6FE] shrink-0" />
          <div className="flex-1 space-y-0.5">
            <div className="h-1 w-4/5 rounded-full bg-[#CBD5E1]" />
            <div className="h-1 w-3/5 rounded-full bg-[#E2E8F0]" />
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#C4B5FD] shrink-0" />
          <div className="flex-1 space-y-0.5">
            <div className="h-1 w-4/5 rounded-full bg-[#CBD5E1]" />
            <div className="h-1 w-2/3 rounded-full bg-[#E2E8F0]" />
          </div>
        </div>
      </div>
    );
  }

  if (slide.layout === 'image-right' || slide.layout === 'image-left') {
    return (
      <div className="w-full h-full bg-white p-1.5 flex items-center gap-1.5">
        <div className="w-1/2 space-y-1">
          <div className="h-1.5 w-4/5 rounded-full bg-[#CBD5E1]" />
          <div className="h-1 w-full rounded-full bg-[#E2E8F0]" />
          <div className="h-1 w-3/4 rounded-full bg-[#E2E8F0]" />
        </div>
        <div className="w-1/2 h-9 rounded-md bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE] flex items-end justify-center overflow-hidden p-0.5">
          <svg width="26" height="20" viewBox="0 0 36 26" fill="none">
            <circle cx="11" cy="8" r="2.2" fill="#A78BFA" />
            <path d="M2 24L13 11L21 19L26 14L34 24H2Z" fill="#7C3AED" />
          </svg>
        </div>
      </div>
    );
  }

  if (slide.layout === 'process' || slide.bars) {
    return (
      <div className="w-full h-full bg-white p-1.5 flex items-end justify-between gap-1">
        <div className="w-1/3 self-center space-y-1">
          <div className="h-1 w-full rounded-full bg-[#CBD5E1]" />
          <div className="h-1 w-3/4 rounded-full bg-[#E2E8F0]" />
          <div className="h-1 w-4/5 rounded-full bg-[#E2E8F0]" />
        </div>
        <div className="flex-1 h-9 flex items-end gap-1">
          {[30, 45, 60, 75, 92].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t-sm bg-gradient-to-t from-[#6D28D9] to-[#A78BFA]"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden bg-gradient-to-br from-[#F9F7FF] via-white to-[#DDD6FE] p-1.5 flex items-center justify-between">
      <div className="w-[58%] space-y-1 z-10">
        <div className="w-7 h-1.5 rounded-full bg-[#DDD6FE]" />
        <div className="text-[7px] font-extrabold text-[#111827] leading-[1.1] line-clamp-2">
          {slide.title.replace('\n', ' ')}
        </div>
        <div className="h-1 w-4/5 rounded-full bg-[#CBD5E1]" />
      </div>
      <div className="w-[36%] h-8 rounded bg-white shadow-sm border border-[#EDE9FE] p-0.5 flex flex-col justify-between z-10">
        <div className="h-1 w-2/3 rounded-full bg-[#312E81]" />
        <div className="h-4 rounded-sm bg-[#EDE9FE]" />
      </div>
    </div>
  );
}

export default function PreviewTab({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onDuplicateSlide,
  onDeleteSlide,
  theme,
  onThemeChange,
  designMatchEnabled,
  onOpenSubView,
  onInsertFigma,
  onQuickExport,
}) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);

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

  const actionRows = [
    {
      id: 'edit-content',
      title: 'Edit Content',
      subtitle: 'Modify text, titles, and key points',
      icon: PencilIcon,
      iconColor: 'text-[#374151]',
      featured: true,
    },
    {
      id: 'change-layout',
      title: 'Change Layout',
      subtitle: 'Try different slide layouts',
      icon: LayoutIcon,
      iconColor: 'text-[#374151]',
    },
    {
      id: 'replace-visuals',
      title: 'Replace Visuals',
      subtitle: 'Update images, icons, or illustrations',
      icon: ImageIcon,
      iconColor: 'text-[#374151]',
    },
    {
      id: 'design-match',
      title: 'Design Match',
      subtitle: 'Apply your Figma styles (colors, fonts, components)',
      icon: SparklesIcon,
      iconColor: 'text-[#7C3AED]',
      badge: 'New',
    },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-4 space-y-3.5">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-[19px] font-extrabold tracking-tight text-[#111827] leading-tight">
              Preview &amp; Edit
            </h1>
            <p className="text-[12px] text-[#6B7280] mt-0.5">
              Review, edit, and customize your slides.
            </p>
          </div>

          {/* Upgraded Custom Theme Dropdown */}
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
        <SlideCanvas slide={currentSlide} theme={theme} designMatch={designMatchEnabled} />

        {/* Slide Stepper & Quick Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectSlide(Math.max(0, activeSlideIndex - 1))}
              disabled={activeSlideIndex === 0}
              className="w-8 h-8 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#374151] hover:border-[#C4B5FD] disabled:opacity-40 transition-colors cursor-pointer"
              title="Previous slide"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <span className="text-[13px] font-bold text-[#111827] min-w-[44px] text-center">
              {activeSlideIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => onSelectSlide(Math.min(slides.length - 1, activeSlideIndex + 1))}
              disabled={activeSlideIndex === slides.length - 1}
              className="w-8 h-8 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#374151] hover:border-[#C4B5FD] disabled:opacity-40 transition-colors cursor-pointer"
              title="Next slide"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDuplicateSlide}
              className="w-8 h-8 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center text-[#374151] hover:border-[#C4B5FD] hover:text-[#7C3AED] transition-colors cursor-pointer"
              title="Duplicate slide"
            >
              <CopyIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onDeleteSlide}
              disabled={slides.length <= 1}
              className="w-8 h-8 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center text-[#374151] hover:border-[#FCA5A5] hover:text-[#EF4444] disabled:opacity-40 transition-colors cursor-pointer"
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
                      ? 'border-2 border-[#7C3AED] shadow-[0_4px_12px_rgba(124,58,237,0.2)]'
                      : 'border border-[#E5E7EB] group-hover:border-[#C4B5FD]'
                  }`}
                >
                  <SlideMiniThumb slide={slide} />
                </div>
                <span
                  className={`text-[11px] mt-1 ${
                    isSelected ? 'font-bold text-[#111827]' : 'font-semibold text-[#6B7280]'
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
                onClick={() => onOpenSubView(row.id)}
                className={`w-full px-3.5 py-3 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
                  row.featured
                    ? 'bg-[#FAF7FF] border-[#C4B5FD] hover:border-[#7C3AED]'
                    : 'bg-white border-[#E5E7EB] hover:border-[#C4B5FD] hover:bg-[#FAF7FF]/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${row.iconColor}`} />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-bold text-[#111827] leading-tight">
                        {row.title}
                      </span>
                      {row.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EDE9FE] text-[#7C3AED] text-[10px] font-bold leading-none">
                          {row.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[11.5px] text-[#6B7280] mt-0.5">
                      {row.subtitle}
                    </div>
                  </div>
                </div>
                <ChevronRightIcon className="w-4 h-4 text-[#6B7280] shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Split Primary CTA with Quick Export Popover */}
      <div ref={exportMenuRef} className="relative shrink-0 px-4 pt-2 pb-4 bg-white border-t border-[#F3F4F6]">
        {exportMenuOpen && (
          <div className="absolute right-4 bottom-full mb-2 w-[240px] z-50 rounded-2xl bg-white border border-[#E9E4F5] shadow-[0_18px_40px_rgba(91,33,182,0.18),0_2px_8px_rgba(15,23,42,0.06)] p-1.5 dropdown-pop-up">
            <div className="px-2.5 pt-1 pb-1.5 mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#9CA3AF] border-b border-[#F3F4F6]">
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
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-[#F5F0FF] transition-colors cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#F8F9FC] border border-[#ECEEF4] group-hover:bg-white group-hover:border-[#DDD6FE] flex items-center justify-center shrink-0">
                      <Icon className={item.iconClass} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[#111827] group-hover:text-[#5B21B6] leading-tight">
                        {item.label}
                      </div>
                      <div className="text-[10.5px] text-[#6B7280] leading-tight mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="w-full rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#7341F0] to-[#6366F1] shadow-[0_6px_20px_rgba(109,40,217,0.35)] flex items-stretch overflow-hidden">
          <button
            type="button"
            onClick={onInsertFigma}
            className="flex-1 py-3.5 pl-6 pr-3 text-white font-bold text-[15px] flex items-center justify-center gap-2.5 hover:bg-white/5 transition-colors cursor-pointer"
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
              exportMenuOpen ? 'bg-white/15' : 'hover:bg-white/10'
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
