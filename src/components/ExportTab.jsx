import {
  BoltIcon,
  CheckIcon,
  FigmaColorIcon,
  LayersIcon,
  PdfBadgeIcon,
  PngBadgeIcon,
  PptxBadgeIcon,
  SparklesIcon,
} from './Icons';

const EXPORT_OPTIONS = [
  {
    id: 'figma',
    title: 'Insert into Figma',
    subtitle: 'Add slides as editable frames on your canvas',
    icon: FigmaColorIcon,
    iconClass: 'w-7 h-7',
  },
  {
    id: 'pptx',
    title: 'Download PPTX',
    subtitle: 'Export as a PowerPoint presentation',
    icon: PptxBadgeIcon,
    iconClass: 'w-8 h-8',
  },
  {
    id: 'pdf',
    title: 'Download PDF',
    subtitle: 'Get a shareable PDF file',
    icon: PdfBadgeIcon,
    iconClass: 'w-8 h-8',
  },
  {
    id: 'png',
    title: 'Export as Images (PNG)',
    subtitle: 'Download all slides as high-quality images',
    icon: PngBadgeIcon,
    iconClass: 'w-8 h-8',
  },
];

export default function ExportTab({
  slides,
  selectedExport,
  onSelectExport,
}) {
  const coverSlide = slides[0] || {
    tag: 'Product Pitch',
    title: 'Design Tool\nfor Faster UX',
  };

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-4 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        {/* Heading */}
        <div>
          <h1 className="text-[19px] font-extrabold tracking-tight text-[#111827] leading-tight">
            Export Presentation
          </h1>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Choose how you want to use your presentation.
          </p>
        </div>

        {/* Stacked Slide Deck Fan Preview */}
        <div className="relative py-2 flex items-center justify-center">
          {/* Decorative Sparkles Top Right */}
          <div className="pointer-events-none absolute right-2 top-0 text-[#7C3AED]">
            <SparklesIcon className="w-6 h-6" />
          </div>

          {/* Back Left & Right Stack Layers */}
          <div className="relative w-full max-w-[348px] h-[168px] flex items-center justify-center">
            <div className="absolute inset-x-0 top-5 bottom-4 rounded-2xl bg-[#F4F0FF] border border-[#E9E2FE]" />
            <div className="absolute inset-x-3 top-2.5 bottom-2 rounded-2xl bg-[#EDE7FE] border border-[#DDD6FE]" />

            {/* Front Hero Slide Card */}
            <div className="relative z-10 w-[86%] h-[156px] rounded-2xl bg-gradient-to-br from-white via-[#FAF8FF] to-[#EDE9FE] border border-[#E5E0FA] shadow-[0_12px_28px_rgba(109,40,217,0.16)] px-4 py-3.5 overflow-hidden flex items-center justify-between gap-3">
              {/* Diagonal Purple Waves */}
              <div className="pointer-events-none absolute -right-8 -top-10 w-44 h-44 rounded-full bg-gradient-to-br from-[#C4B5FD]/60 to-[#8B5CF6]/70" />
              <div className="pointer-events-none absolute right-4 -bottom-14 w-48 h-36 rounded-full bg-gradient-to-tr from-[#A78BFA]/70 to-[#7C3AED]/85" />

              {/* Left Text */}
              <div className="relative z-10 w-[56%]">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#EDE9FE] text-[#7C3AED] text-[9.5px] font-bold mb-1.5">
                  {coverSlide.tag}
                </span>
                <div className="text-[16px] font-extrabold text-[#111827] leading-[1.15] whitespace-pre-line">
                  {coverSlide.title}
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="h-1.5 w-24 rounded-full bg-[#DDD6FE]" />
                  <div className="h-1.5 w-20 rounded-full bg-[#E5E7EB]" />
                  <div className="h-1.5 w-14 rounded-full bg-[#E5E7EB]" />
                </div>
              </div>

              {/* Right Image Placeholder Card */}
              <div className="relative z-10 w-[42%] h-[78px] rounded-xl bg-white border border-[#EDE9FE] shadow-md p-1.5 flex items-center justify-center">
                <div className="w-full h-full rounded-lg bg-[#F5F3FF] relative overflow-hidden flex items-end justify-center">
                  <div className="w-3 h-3 rounded-full bg-[#FBBF24] absolute top-2 right-2.5" />
                  <svg width="64" height="44" viewBox="0 0 64 44" fill="none">
                    <path d="M2 42L20 18L34 32L44 21L62 42H2Z" fill="#8B5CF6" fillOpacity="0.8" />
                    <path d="M24 42L42 18L62 42H24Z" fill="#7C3AED" />
                  </svg>
                </div>
              </div>

              {/* Floating Slide Count Badge */}
              <div className="absolute right-2.5 bottom-2 z-20 px-2.5 py-1 rounded-full bg-white border border-[#EDE9FE] shadow-sm flex items-center gap-1.5">
                <LayersIcon className="w-3.5 h-3.5 text-[#374151]" />
                <span className="text-[11px] font-bold text-[#111827]">
                  {slides.length} Slides
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Selectable Export Options */}
        <div className="space-y-2.5">
          {EXPORT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedExport === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectExport(opt.id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#FAF7FF] border-[#7C3AED] border-[1.5px] shadow-[0_3px_14px_rgba(124,58,237,0.12)]'
                    : 'bg-white border-[#E5E7EB] hover:border-[#C4B5FD]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 flex items-center justify-center shrink-0">
                    <Icon className={opt.iconClass} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-[#111827] leading-tight">
                      {opt.title}
                    </div>
                    <div className="text-[12px] text-[#6B7280] mt-0.5 truncate">
                      {opt.subtitle}
                    </div>
                  </div>
                </div>

                {/* Radio / Check Circle */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    isSelected
                      ? 'bg-[#6D28D9] text-white'
                      : 'border-[1.5px] border-[#D1D5DB] bg-white'
                  }`}
                >
                  {isSelected && <CheckIcon className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom 3-Column Feature Strip */}
      <div className="rounded-2xl bg-[#F4EEFF] border border-[#EAE0FE] px-3 py-3.5 grid grid-cols-3 gap-2 text-center">
        <div className="flex flex-col items-center">
          <BoltIcon className="w-5 h-5 text-[#7C3AED] mb-1.5" />
          <div className="text-[11.5px] font-bold text-[#111827] leading-tight">
            Editable Slides
          </div>
          <div className="text-[10.5px] text-[#6B7280] leading-tight mt-0.5">
            Fully customizable
          </div>
        </div>
        <div className="flex flex-col items-center">
          <LayersIcon className="w-5 h-5 text-[#7C3AED] mb-1.5" />
          <div className="text-[11.5px] font-bold text-[#111827] leading-tight">
            Design Matched
          </div>
          <div className="text-[10.5px] text-[#6B7280] leading-tight mt-0.5">
            Uses your Figma styles
          </div>
        </div>
        <div className="flex flex-col items-center">
          <SparklesIcon className="w-5 h-5 text-[#7C3AED] mb-1.5" />
          <div className="text-[11.5px] font-bold text-[#111827] leading-tight">
            Multi-Format
          </div>
          <div className="text-[10.5px] text-[#6B7280] leading-tight mt-0.5">
            PPT, PDF &amp; PNG
          </div>
        </div>
      </div>
    </div>
  );
}

