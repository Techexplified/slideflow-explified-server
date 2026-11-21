import { useState } from 'react';

export function VisualArtwork({
  visual = 'ui-card',
  customImageUrl,
  imageUrl,
  fallbackImageUrl,
  compact = false,
  onImageError,
}) {
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  // Priority: custom > imageUrl (Recraft data URI) > fallbackImageUrl (Pollinations CDN)
  const primaryUrl = customImageUrl || imageUrl;
  const activeUrl = primaryFailed ? fallbackImageUrl : primaryUrl;

  if (activeUrl && !(primaryFailed && fallbackFailed)) {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden border border-white/60 shadow-md bg-white/10 relative">
        <img
          src={activeUrl}
          alt="Slide visual"
          loading={activeUrl?.startsWith('data:') ? 'eager' : 'lazy'}
          className="w-full h-full object-cover"
          onError={() => {
            if (!primaryFailed) {
              setPrimaryFailed(true);
              if (onImageError) onImageError();
            } else {
              setFallbackFailed(true);
            }
          }}
        />
      </div>
    );
  }

  if (visual === 'waves') {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden relative bg-gradient-to-br from-[#EDE9FE] via-[#C4B5FD] to-[#8B5CF6] shadow-md">
        <svg viewBox="0 0 180 120" className="w-full h-full" preserveAspectRatio="none">
          <path d="M0,70 C40,20 110,115 180,45 L180,120 L0,120 Z" fill="#7C3AED" fillOpacity="0.45" />
          <path d="M0,95 C55,45 125,110 180,68 L180,120 L0,120 Z" fill="#6D28D9" fillOpacity="0.55" />
          <circle cx="48" cy="36" r="26" fill="white" fillOpacity="0.35" />
        </svg>
      </div>
    );
  }

  if (visual === 'cubes') {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden bg-gradient-to-br from-[#F5F3FF] via-[#EDE9FE] to-[#DDD6FE] flex items-center justify-center shadow-md">
        <svg viewBox="0 0 140 100" className="w-[82%] h-[82%]">
          <g transform="translate(26,18)">
            <polygon points="28,0 52,12 28,24 4,12" fill="#A78BFA" />
            <polygon points="4,12 28,24 28,48 4,36" fill="#7C3AED" />
            <polygon points="52,12 52,36 28,48 28,24" fill="#6D28D9" />
          </g>
          <g transform="translate(56,36)">
            <polygon points="24,0 44,10 24,20 4,10" fill="#C4B5FD" />
            <polygon points="4,10 24,20 24,42 4,32" fill="#8B5CF6" />
            <polygon points="44,10 44,32 24,42 24,20" fill="#5B21B6" />
          </g>
          <g transform="translate(10,44)">
            <polygon points="18,0 34,8 18,16 2,8" fill="#DDD6FE" />
            <polygon points="2,8 18,16 18,34 2,26" fill="#A78BFA" />
            <polygon points="34,8 34,26 18,34 18,16" fill="#7C3AED" />
          </g>
        </svg>
      </div>
    );
  }

  if (visual === 'workspace') {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden bg-gradient-to-br from-[#E2E8F0] via-[#CBD5E1] to-[#94A3B8] relative flex items-end justify-center p-2 shadow-md">
        <div className="w-[74%] h-[58%] rounded-t-lg bg-[#1E293B] border-2 border-[#334155] p-1.5 flex flex-col justify-between">
          <div className="h-1.5 w-10 rounded-full bg-[#7C3AED]" />
          <div className="space-y-1">
            <div className="h-1 w-full rounded bg-white/30" />
            <div className="h-1 w-3/4 rounded bg-white/20" />
          </div>
        </div>
        <div className="absolute bottom-1.5 inset-x-3 h-2 rounded-full bg-[#475569]/70" />
      </div>
    );
  }

  if (visual === 'mountain') {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#94A3B8] relative shadow-md">
        <svg viewBox="0 0 180 120" className="w-full h-full" preserveAspectRatio="none">
          <polygon points="0,120 64,34 126,120" fill="#334155" />
          <polygon points="64,34 80,58 64,52 52,58" fill="#F8FAFC" />
          <polygon points="70,120 124,48 180,120" fill="#475569" />
          <polygon points="124,48 136,64 122,60 112,66" fill="#F1F5F9" />
          <rect x="0" y="96" width="180" height="24" fill="#1E293B" fillOpacity="0.35" />
        </svg>
      </div>
    );
  }

  if (visual === 'plant') {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden bg-gradient-to-b from-[#F5F5F4] to-[#E7E5E4] flex flex-col items-center justify-end pb-2 shadow-md">
        <svg viewBox="0 0 100 90" className="w-[76%] h-[82%]">
          <path d="M50 56 C48 40 36 30 24 28 C28 42 38 52 50 56Z" fill="#4D7C0F" />
          <path d="M50 54 C54 36 66 26 78 24 C74 38 62 48 50 54Z" fill="#65A30D" />
          <path d="M50 52 C46 34 48 18 52 10 C58 22 56 38 50 52Z" fill="#3F6212" />
          <rect x="37" y="54" width="26" height="28" rx="10" fill="#D6D3D1" stroke="#A8A29E" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  if (visual === 'architecture') {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden bg-gradient-to-b from-[#60A5FA] via-[#93C5FD] to-[#DBEAFE] relative shadow-md">
        <svg viewBox="0 0 180 120" className="w-full h-full" preserveAspectRatio="none">
          <polygon points="10,120 10,46 86,28 86,120" fill="#F8FAFC" />
          <polygon points="86,28 148,54 148,120 86,120" fill="#CBD5E1" />
          <line x1="26" y1="54" x2="70" y2="44" stroke="#94A3B8" strokeWidth="2" />
          <line x1="26" y1="70" x2="70" y2="60" stroke="#94A3B8" strokeWidth="2" />
          <line x1="26" y1="86" x2="70" y2="76" stroke="#94A3B8" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (visual === 'ribbons') {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden bg-gradient-to-br from-[#FAF5FF] via-[#EDE9FE] to-[#C4B5FD] relative shadow-md">
        <svg viewBox="0 0 180 120" className="w-full h-full" preserveAspectRatio="none">
          <path d="M-10,90 C40,20 120,120 190,30 L190,65 C120,140 40,55 -10,115 Z" fill="#A78BFA" fillOpacity="0.6" />
          <path d="M-10,55 C55,10 115,90 190,15 L190,42 C115,112 55,35 -10,80 Z" fill="#DDD6FE" fillOpacity="0.8" />
        </svg>
      </div>
    );
  }

  // Default: SlideFlow tilted white UI mockup card with floating purple cursor
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div
        className={`w-full h-full rounded-2xl bg-white border border-[#EDE9FE] shadow-[0_12px_26px_rgba(91,33,182,0.2)] ${
          compact ? 'p-2' : 'p-2.5'
        } rotate-[3deg] flex flex-col justify-between`}
      >
        <div className="w-1/2 h-2 rounded-full bg-[#2E256F]" />
        <div className="flex items-end gap-1.5 mt-1.5 flex-1">
          <div className="w-[38%] space-y-1.5 pb-1">
            <div className="h-1.5 w-full rounded-full bg-[#DDD6FE]" />
            <div className="h-1.5 w-4/5 rounded-full bg-[#E5E7EB]" />
            <div className="h-1.5 w-3/4 rounded-full bg-[#E5E7EB]" />
          </div>
          <div className="flex-1 h-full rounded-lg bg-[#F5F3FF] flex items-center justify-center overflow-hidden">
            <svg width="42" height="32" viewBox="0 0 56 44" fill="none">
              <circle cx="17" cy="14" r="3.5" fill="#C4B5FD" />
              <path d="M4 40L19 21L30 32L39 22L52 40H4Z" fill="#C4B5FD" />
            </svg>
          </div>
        </div>
      </div>

      <svg
        width={compact ? 22 : 26}
        height={compact ? 22 : 26}
        viewBox="0 0 28 28"
        fill="none"
        className="absolute right-1 -bottom-1 drop-shadow-[0_4px_8px_rgba(109,40,217,0.4)]"
      >
        <path
          d="M6 4L23 12.5L15 15.2L12.2 23.5L6 4Z"
          fill="#7C3AED"
          stroke="white"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function parsePoint(pt) {
  if (!pt) return { title: '', detail: '' };
  const str = String(pt).trim();
  const colonIdx = str.indexOf(':');
  const dashIdx = str.indexOf(' - ');

  if (colonIdx > 0 && colonIdx < 40) {
    return {
      title: str.slice(0, colonIdx).trim(),
      detail: str.slice(colonIdx + 1).trim(),
    };
  }
  if (dashIdx > 0 && dashIdx < 40) {
    return {
      title: str.slice(0, dashIdx).trim(),
      detail: str.slice(dashIdx + 3).trim(),
    };
  }
  return {
    title: str,
    detail: '',
  };
}

export default function SlideCanvas({
  slide,
  theme = 'auto',
  uiMode = 'dark',
  compact = false,
  designMatch = true,
}) {
  const isDark = theme === 'dark' || (theme === 'auto' && uiMode === 'dark');
  const isMinimal = theme === 'minimal';
  const layout = slide.layout || 'title-image';
  const hasVisual = Boolean(slide.imageUrl || slide.customImageUrl);

  const stageBgClass = isDark
    ? designMatch
      ? 'bg-gradient-to-br from-[#19123E] via-[#251A5C] to-[#4C1D95] text-white border-[#7C3AED]/50'
      : 'bg-gradient-to-br from-[#141126] to-[#231D3B] text-white border-[#342B59]'
    : isMinimal
      ? 'bg-[#FCFBF9] text-[#111827] border-[#EAE6DF]'
      : designMatch
        ? 'bg-gradient-to-br from-[#FAF9FF] via-[#F7F4FF] to-[#EDE9FE] text-[#111827] border-[#DDD6FE]'
        : 'bg-gradient-to-br from-[#F8FAFC] to-[#E2E8F0] text-[#0F172A] border-[#CBD5E1]';

  const tagClass = isDark
    ? designMatch
      ? 'bg-white/15 border border-white/15 text-[#E9D5FF]'
      : 'bg-white/10 text-[#CBD5E1]'
    : designMatch
      ? 'bg-[#EDE9FE] text-[#7C3AED]'
      : 'bg-[#E2E8F0] text-[#334155]';

  const subtitleClass = isDark ? 'text-[#DDD6FE]/80' : 'text-[#4B5563]';

  const renderBody = () => {
    if (layout === 'title-only') {
      const isThankYou = slide.tag === 'THANK YOU' || /thank\s*you/i.test(slide.title);
      return (
        <div className="relative z-10 w-full flex flex-col items-center text-center px-4 max-w-[94%]">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-2 ${tagClass}`}>
            {slide.tag}
          </span>
          <h2 className={`${compact ? 'text-[18px]' : 'text-[22px]'} font-extrabold leading-[1.15] tracking-tight whitespace-pre-line`}>
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className={`text-[11px] font-medium leading-[1.4] mt-1.5 max-w-[85%] ${subtitleClass}`}>
              {slide.subtitle}
            </p>
          )}
          {slide.description && (
            <p className={`text-[10px] leading-[1.45] mt-2 max-w-[82%] line-clamp-3 opacity-85 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {slide.description}
            </p>
          )}
          {isThankYou && slide.points && slide.points.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-3.5 max-w-[90%]">
              {slide.points.slice(0, 3).map((pt, i) => {
                const data = parsePoint(pt);
                return (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-semibold border shadow-2xs ${
                      isDark
                        ? 'bg-white/10 border-white/15 text-slate-200'
                        : 'bg-white/90 border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 shrink-0" />
                    <span className="truncate max-w-[140px]">{data.title || String(pt)}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (layout === 'quote') {
      return (
        <div className="relative z-10 w-full flex flex-col items-center text-center px-5">
          <span className="text-[32px] leading-none font-black text-[#7C3AED]/70 mb-1">“</span>
          <h2 className={`${compact ? 'text-[14px]' : 'text-[16px]'} font-extrabold leading-[1.3] tracking-tight max-w-[92%]`}>
            {slide.subtitle || slide.description || slide.title}
          </h2>
          <span className={`mt-2 text-[10px] font-bold tracking-wide uppercase ${tagClass} px-2 py-0.5 rounded-full`}>
            {slide.title ? slide.title.replace('\n', ' ') : slide.tag}
          </span>
        </div>
      );
    }

    if (layout === 'process') {
      const steps = (slide.points && slide.points.length ? slide.points : ['Discover', 'Design', 'Deliver']).slice(0, 3);

      if (hasVisual) {
        return (
          <div className="relative z-10 w-full flex items-center justify-between gap-3">
            <div className="w-[53%] flex flex-col items-start">
              <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold mb-1.5 ${tagClass}`}>
                {slide.tag}
              </span>
              <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight`}>
                {slide.title.replace('\n', ' ')}
              </h2>
              <p className={`text-[10px] leading-[1.35] mt-1 line-clamp-2 ${subtitleClass}`}>
                {slide.subtitle || slide.description}
              </p>
              <div className="w-full space-y-1.5 mt-2">
                {steps.map((step, i) => {
                  const data = parsePoint(step);
                  return (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white text-[9px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[9.5px] font-bold truncate block">{data.title}</span>
                        {data.detail && (
                          <span className={`text-[8.5px] line-clamp-1 block ${subtitleClass}`}>{data.detail}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className={`w-[44%] ${compact ? 'h-[94px]' : 'h-[116px]'} shrink-0`}>
              <VisualArtwork
                visual={slide.visual}
                customImageUrl={slide.customImageUrl}
                imageUrl={slide.imageUrl}
                fallbackImageUrl={slide.fallbackImageUrl}
              compact={compact}$7/>
            </div>
          </div>
        );
      }

      // No image: 3 horizontal milestone cards across the slide
      return (
        <div className="relative z-10 w-full flex flex-col justify-center">
          <div>
            <span className={`inline-block px-2 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {slide.tag}
            </span>
            <h2 className={`${compact ? 'text-[16px]' : 'text-[19px]'} font-extrabold leading-tight tracking-tight`}>
              {slide.title.replace('\n', ' ')}
            </h2>
            <p className={`text-[10.5px] leading-snug mt-1 max-w-[92%] line-clamp-2 ${subtitleClass}`}>
              {slide.subtitle || slide.description}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2.5">
            {steps.map((step, i) => {
              const data = parsePoint(step);
              return (
                <div
                  key={i}
                  className={`rounded-xl p-2.5 border shadow-xs flex flex-col justify-between ${
                    isDark
                      ? 'bg-white/10 border-white/15 text-white'
                      : 'bg-white/90 border-[#EDE9FE] text-[#1F2937]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="px-2 py-0.5 rounded-full text-[8.5px] font-bold bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white">
                      0{i + 1}
                    </span>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-bold leading-tight truncate">{data.title}</div>
                    <div className={`text-[9px] leading-snug line-clamp-2 mt-0.5 ${subtitleClass}`}>
                      {data.detail || 'Phased rollout and milestone delivery.'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (layout === 'comparison' || layout === 'two-column' || layout === 'three-column') {
      const cols = layout === 'three-column' ? 3 : 2;
      const items = (slide.points || ['Fast workflow', 'Consistent brand', 'Instant export']).slice(0, cols);

      // Multi-column card layout: 2-column or 3-column rich cards filling the canvas
      return (
        <div className="relative z-10 w-full flex flex-col justify-center">
          <div>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {slide.tag}
            </span>
            <h2 className={`${compact ? 'text-[16px]' : 'text-[19px]'} font-extrabold leading-tight tracking-tight`}>
              {slide.title.replace('\n', ' ')}
            </h2>
            <p className={`text-[10.5px] leading-snug mt-1 max-w-[92%] line-clamp-2 ${subtitleClass}`}>
              {slide.subtitle || slide.description}
            </p>
          </div>
          <div className={`grid ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-2.5 mt-2.5`}>
            {items.map((item, idx) => {
              const data = parsePoint(item);
              return (
                <div
                  key={idx}
                  className={`rounded-xl p-2.5 border shadow-xs flex flex-col justify-between ${
                    isDark
                      ? 'bg-white/10 border-white/15 text-white'
                      : 'bg-white/90 border-[#EDE9FE] text-[#1F2937]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-4 h-4 rounded-full bg-[#EDE9FE] text-[#7C3AED] text-[8px] font-bold flex items-center justify-center shrink-0">
                      ✓
                    </div>
                    <span className="text-[10.5px] font-bold truncate">{data.title}</span>
                  </div>
                  <p className={`text-[9px] leading-relaxed line-clamp-2 ${subtitleClass}`}>
                    {data.detail || 'Operational framework and strategic execution factor.'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (layout === 'list') {
      const points = (slide.points || ['Design 10x faster', 'Collaborate in real-time', 'Ship with confidence']).slice(0, 3);

      if (hasVisual) {
        return (
          <div className="relative z-10 w-full flex items-center justify-between gap-3">
            <div className="w-[53%] flex flex-col items-start">
              <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold mb-1.5 ${tagClass}`}>
                {slide.tag}
              </span>
              <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight`}>
                {slide.title.replace('\n', ' ')}
              </h2>
              <p className={`text-[10px] leading-[1.35] mt-1 line-clamp-2 ${subtitleClass}`}>
                {slide.subtitle || slide.description}
              </p>
              <div className="w-full space-y-1.5 mt-2">
                {points.map((pt, i) => {
                  const data = parsePoint(pt);
                  return (
                    <div
                      key={i}
                      className={`rounded-lg px-2 py-1 text-[9px] font-semibold flex items-center gap-1.5 shadow-2xs ${
                        isDark ? 'bg-white/10 text-white border border-white/15' : 'bg-white/95 text-[#1F2937] border border-[#EDE9FE]'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-[#7C3AED] shrink-0" />
                      <span className="truncate">{data.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className={`w-[44%] ${compact ? 'h-[94px]' : 'h-[116px]'} shrink-0`}>
              <VisualArtwork
                visual={slide.visual}
                customImageUrl={slide.customImageUrl}
                imageUrl={slide.imageUrl}
                fallbackImageUrl={slide.fallbackImageUrl}
              compact={compact}$7/>
            </div>
          </div>
        );
      }

      // No image: 50% left header + 47% right stacked cards
      return (
        <div className="relative z-10 w-full flex items-center justify-between gap-3">
          <div className="w-[50%]">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1.5 ${tagClass}`}>
              {slide.tag}
            </span>
            <h2 className={`${compact ? 'text-[16px]' : 'text-[19px]'} font-extrabold leading-[1.15] whitespace-pre-line`}>
              {slide.title}
            </h2>
            <p className={`text-[10.5px] leading-[1.4] mt-1.5 line-clamp-3 ${subtitleClass}`}>
              {slide.subtitle || slide.description}
            </p>
          </div>
          <div className="w-[47%] space-y-1.5">
            {points.map((pt, i) => {
              const data = parsePoint(pt);
              return (
                <div
                  key={i}
                  className={`rounded-xl px-2.5 py-1.5 text-[9px] font-semibold flex flex-col gap-0.5 shadow-2xs border ${
                    isDark
                      ? 'bg-white/10 text-white border-white/15'
                      : 'bg-white/95 text-[#1F2937] border-[#EDE9FE]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#7C3AED] shrink-0" />
                    <span className="font-bold truncate">{data.title}</span>
                  </div>
                  {data.detail && (
                    <span className={`text-[8.5px] leading-tight line-clamp-1 ml-3.5 ${subtitleClass}`}>
                      {data.detail}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    const isImageLeft = layout === 'image-left';

    return (
      <div
        className={`relative z-10 w-full flex items-center justify-between gap-3 ${
          isImageLeft ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div className="w-[53%] flex flex-col items-start">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-1.5 ${tagClass}`}>
            {slide.tag}
          </span>
          <h2
            className={`${
              compact ? 'text-[17px]' : 'text-[20px]'
            } font-extrabold leading-[1.15] tracking-tight whitespace-pre-line`}
          >
            {slide.title}
          </h2>
          <p className={`text-[10.5px] leading-[1.4] mt-1.5 line-clamp-3 ${subtitleClass}`}>
            {slide.subtitle || slide.description}
          </p>
          {slide.points && slide.points.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {slide.points.slice(0, 2).map((pt, i) => {
                const data = parsePoint(pt);
                return (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[8.5px] font-semibold border ${
                      isDark ? 'bg-white/10 border-white/15 text-white/90' : 'bg-white/80 border-[#EDE9FE] text-[#4C1D95]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
                    <span className="truncate max-w-[130px]">{data.title}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className={`w-[44%] ${compact ? 'h-[94px]' : 'h-[116px]'} shrink-0`}>
          <VisualArtwork
            visual={slide.visual}
            customImageUrl={slide.customImageUrl}
            imageUrl={slide.imageUrl}
            fallbackImageUrl={slide.fallbackImageUrl}
          compact={compact}$7/>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative w-full ${
        compact ? 'aspect-[16/8.6] px-4 py-3' : 'aspect-[16/9.5] px-5 py-4'
      } rounded-2xl border overflow-hidden shadow-[0_8px_24px_rgba(124,58,237,0.12)] flex items-center ${stageBgClass}`}
    >
      {!isMinimal && designMatch && (
        <>
          <div
            className={`pointer-events-none absolute -right-10 -top-12 w-52 h-52 rounded-full ${
              isDark
                ? 'bg-gradient-to-br from-[#7C3AED]/45 to-[#6366F1]/20'
                : 'bg-gradient-to-br from-[#C4B5FD]/65 to-[#8B5CF6]/70'
            }`}
          />
          <div
            className={`pointer-events-none absolute right-6 -bottom-16 w-56 h-40 rounded-full ${
              isDark
                ? 'bg-gradient-to-tr from-[#6D28D9]/45 to-[#A78BFA]/20'
                : 'bg-gradient-to-tr from-[#A78BFA]/70 to-[#7C3AED]/85'
            }`}
          />
        </>
      )}

      {renderBody()}
    </div>
  );
}


