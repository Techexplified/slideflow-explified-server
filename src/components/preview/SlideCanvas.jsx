import { useEffect, useId, useState } from 'react';
import { isHexColorDark, normalizeHexColor, resolveFontOption } from '../../utils/exportSlideHelpers';

const CURATED_SLIDE_PHOTOS = [
  'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
];

function getCuratedSlidePhoto(seedText = '') {
  const str = String(seedText || 'slideflow');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return CURATED_SLIDE_PHOTOS[Math.abs(hash) % CURATED_SLIDE_PHOTOS.length];
}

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

  // Reset failure states whenever slide image sources change
  useEffect(() => {
    setPrimaryFailed(false);
    setFallbackFailed(false);
  }, [customImageUrl, imageUrl, fallbackImageUrl]);

  // Priority: custom > imageUrl (Recraft / inline data URI) > fallbackImageUrl (Pollinations / Curated)
  const primaryUrl = customImageUrl || imageUrl;
  const activeUrl = !primaryFailed && primaryUrl ? primaryUrl : fallbackImageUrl;

  if (activeUrl && !(primaryFailed && fallbackFailed) && (!primaryFailed || (fallbackImageUrl && !fallbackFailed))) {
    return (
      <div className="w-full h-full rounded-xl overflow-hidden border border-white/60 shadow-md bg-white/10 relative">
        <img
          src={activeUrl}
          alt="Slide visual"
          crossOrigin={activeUrl?.startsWith('http') ? 'anonymous' : undefined}
          loading={activeUrl?.startsWith('data:') ? 'eager' : 'lazy'}
          className="w-full h-full object-cover"
          onError={() => {
            if (!primaryFailed && primaryUrl && activeUrl === primaryUrl) {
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
  if (typeof pt === 'object') {
    return {
      title: pt.title || pt.label || pt.name || pt.heading || '',
      detail: pt.description || pt.detail || pt.text || pt.body || '',
    };
  }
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

/**
 * Returns clean uppercase tag, or fallback if empty.
 */
function getCleanTag(tag, fallback = '') {
  if (tag === undefined || tag === null) return fallback;
  const trimmed = String(tag).trim();
  if (!trimmed) return fallback;
  return trimmed.toUpperCase();
}

/**
 * Truncates long description text with '...' at word boundary.
 */
export function truncateText(text, maxLength = 100) {
  if (!text) return '';
  const trimmed = String(text).trim();
  if (trimmed.length <= maxLength) return trimmed;
  const cut = trimmed.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  const cleanCut = lastSpace > maxLength * 0.45 ? cut.slice(0, lastSpace) : cut;
  return cleanCut + '...';
}

/**
 * Derives structured metric card objects from plain-text bullet points when
 * structured `metrics` was omitted on KPI/metrics layouts.
 */
export function deriveMetricsFromPoints(rawPoints = [], maxCount = 3) {
  if (!Array.isArray(rawPoints) || rawPoints.length === 0) return [];
  return rawPoints
    .slice(0, maxCount)
    .map((pt, idx) => {
      const text =
        typeof pt === 'string'
          ? pt.trim()
          : String(pt?.title || pt?.label || pt?.text || '').trim();
      if (!text) return null;
      const leadingStatMatch = text.match(
        /^\s*([+\-~≈]?\s*[$€£₹]?\s*\d+(?:[.,]\d+)?(?:\s?(?:%|×|x|X|K|M|B|ms|s|hrs?|days?|yrs?|\+))?)\s+(.+)$/
      );
      if (leadingStatMatch) {
        const rest = leadingStatMatch[2].trim();
        return {
          primaryStat: leadingStatMatch[1].trim(),
          secondaryPercentage: '',
          label: rest.charAt(0).toUpperCase() + rest.slice(1),
          description: '',
        };
      }
      const splitMatch = text.split(/\s*[:\-–]\s*/);
      if (splitMatch.length >= 2) {
        const firstHasNum = /\d/.test(splitMatch[0]);
        return {
          primaryStat: (firstHasNum ? splitMatch[0] : splitMatch[1]).trim(),
          secondaryPercentage: '',
          label: (firstHasNum ? splitMatch.slice(1).join(' - ') : splitMatch[0]).trim(),
          description: '',
        };
      }
      return {
        primaryStat: `#${idx + 1}`,
        secondaryPercentage: '',
        label: text,
        description: '',
      };
    })
    .filter(Boolean);
}

const NON_VISUAL_LAYOUT_IDS = new Set([
  'cover-title',
  'cover',
  'closing-thanks',
  'table-of-contents',
  'agenda',
  'section-divider',
  'quote-highlight',
  'two-column-overview',
  'three-column-case-overview',
  'three-ideas-grid',
  'four-ideas-grid',
  'four-quadrant-discussion',
  'six-ideas-grid',
  'six-card-conclusion-grid',
  'swot-analysis',
  'expected-growth',
  'bar-chart-statistics',
  'investment-pie-chart',
  'traction-metrics',
  'kpi-metrics-highlight',
  'timing-roadmap',
  'milestones-timeline',
  'roadmap-infographic',
  'outcomes-recommendations-tree',
  'single-percentage-highlight',
  'big-number-highlight',
]);

const NON_VISUAL_LAYOUTS = new Set([
  'cover',
  'closing',
  'quote',
  'title-only',
  'two-column',
  'three-column',
  'comparison',
]);

/**
 * Returns true only when the active slide renders a visual container and currently has an image present.
 */
export function slideHasReplaceableVisual(slide) {
  if (!slide || typeof slide !== 'object') return false;
  const layout = String(slide.layout || '').toLowerCase();
  const layoutId = String(slide.layoutId || '').toLowerCase();
  const tag = String(slide.tag || '').toUpperCase();

  if (
    NON_VISUAL_LAYOUT_IDS.has(layoutId) ||
    NON_VISUAL_LAYOUTS.has(layout) ||
    tag === 'THANK YOU' ||
    tag === 'AGENDA' ||
    /thank\s*you/i.test(slide.title || '') ||
    Boolean(slide.percentage) ||
    (Boolean(slide.number) && !layoutId.includes('timing')) ||
    slide.chartData?.type === 'vertical-bar' ||
    slide.chartData?.type === 'pie' ||
    slide.chartData?.type === 'metrics' ||
    slide.diagramData?.type === 'roadmap' ||
    Boolean(slide.chart?.bars) ||
    (Array.isArray(slide.slices) && slide.slices.length > 0) ||
    (Array.isArray(slide.milestones) && slide.milestones.length > 0) ||
    (Array.isArray(slide.quadrants) && slide.quadrants.length === 4)
  ) {
    return false;
  }

  return Boolean(
    (typeof slide.customImageUrl === 'string' && slide.customImageUrl.trim()) ||
      (typeof slide.imageUrl === 'string' && slide.imageUrl.trim()) ||
      (typeof slide.fallbackImageUrl === 'string' && slide.fallbackImageUrl.trim()) ||
      slide.visualReplaced
  );
}

export default function SlideCanvas({
  slide,
  theme = 'auto',
  uiMode = 'dark',
  compact = false,
  designMatch = true,
  fullBleed = false,
  disableExternalFallback = false,
}) {
  const gradId = useId();
  const isTemplate =
    Boolean(slide?.isTemplatePresentation) ||
    Boolean(slide?.templateId && slide?.templateId !== 'default');
  const customBgHex = !isTemplate ? normalizeHexColor(slide?.backgroundColor) : '';
  const customFontMeta = !isTemplate ? resolveFontOption(slide?.fontFamily) : null;
  const stageInlineStyle =
    customBgHex || customFontMeta
      ? {
          ...(customBgHex ? { background: customBgHex } : {}),
          ...(customFontMeta ? { fontFamily: customFontMeta.cssFamily } : {}),
        }
      : undefined;
  const isDark = customBgHex
    ? isHexColorDark(customBgHex)
    : theme === 'dark' || (theme === 'auto' && uiMode === 'dark');
  const isMinimal = !customBgHex && theme === 'minimal';
  const layout = slide.layout || 'title-image';
  const resolvedFallbackUrl = disableExternalFallback
    ? (slide.fallbackImageUrl?.startsWith('data:') ? slide.fallbackImageUrl : '')
    : slide.fallbackImageUrl || getCuratedSlidePhoto(slide.imagePrompt || slide.title || String(slide.id || '1'));
  const hasVisual = Boolean(
    slide.imageUrl ||
      slide.customImageUrl ||
      (disableExternalFallback ? slide.fallbackImageUrl?.startsWith('data:') : slide.fallbackImageUrl)
  );

  // Template Identification
  // ONLY activate custom template preview if the user generated WITH the template feature
  const rawTpl = isTemplate ? (slide?.templateId || '').toLowerCase() : '';
  const isCaseStudy = isTemplate && rawTpl.includes('case');
  const isClientReview =
    isTemplate &&
    (rawTpl.includes('client') ||
      rawTpl.includes('review') ||
      slide?.templateId === 'client-review' ||
      slide?.templateId === 'client');
  const isPitchDeck = isTemplate && (rawTpl.includes('pitch') || rawTpl.includes('freesia'));

  const isClientDark = theme === 'dark' || theme === 'violet-indigo-dark';

  // 1. Backgrounds & Color Hierarchy
  let stageBgClass = '';
  let tagClass = '';
  let subtitleClass = '';
  let accentSubtitleClass = '';
  let cardBgClass = '';
  let accentColorClass = '';
  let cardBadgeClass = '';
  let cardBorderClass = '';
  let bulletDotClass = '';
  let stepBadgeClass = '';
  let quoteMarkClass = '';
  let pillChipClass = '';

  if (isPitchDeck) {
    // Pitch Deck.pptx (When template feature is active)
    stageBgClass = isDark
      ? 'bg-[#09363C] text-white border-[#F52572]/40 shadow-[0_8px_24px_rgba(245,37,114,0.18)]'
      : isMinimal
      ? 'bg-[#FFF9FB] text-[#09363C] border-[#F52572]/20'
      : 'bg-gradient-to-br from-[#FFF5F8] via-[#FFF9FA] to-[#FFE4EE] text-[#09363C] border-[#F52572]/30 shadow-[0_8px_24px_rgba(245,37,114,0.1)]';

    tagClass = 'bg-[#F52572] text-white shadow-xs font-bold';
    subtitleClass = isDark ? 'text-[#FFCEE1]/85' : 'text-[#5B6B6E]';
    accentSubtitleClass = isDark ? 'text-[#FFCEE1]' : 'text-[#F52572]';
    cardBgClass = isDark ? 'bg-[#0D3B40]/85 border-[#F52572]/35 text-white' : 'bg-white/95 border-[#F52572]/25 text-[#09363C] shadow-xs';
    accentColorClass = 'text-[#F52572]';
    cardBadgeClass = 'bg-[#F52572] text-white';
    cardBorderClass = 'border-[#F52572]/30';
    bulletDotClass = 'bg-[#F52572]';
    stepBadgeClass = 'bg-[#F52572] text-white';
    quoteMarkClass = 'text-[#F52572]/75';
    pillChipClass = isDark
      ? 'bg-[#0D3B40]/90 border-[#F52572]/35 text-[#FFCEE1]'
      : 'bg-white/90 border-[#F52572]/25 text-[#09363C]';
  } else if (isCaseStudy) {
    // Case study.pptx (When template feature is active)
    stageBgClass = isDark
      ? 'bg-[#0F172A] text-slate-100 border-[#0D9488]/40 shadow-[0_8px_24px_rgba(13,148,136,0.18)]'
      : isMinimal
      ? 'bg-[#F8FAFC] text-[#334155] border-slate-200'
      : 'bg-gradient-to-br from-[#F0FDF9] via-[#F8FAFC] to-[#F0F9FF] text-[#1E293B] border-[#90C4E1]/50 shadow-[0_8px_24px_rgba(14,165,233,0.1)]';

    tagClass = 'bg-[#0D9488] text-white shadow-xs font-bold';
    subtitleClass = isDark ? 'text-slate-300' : 'text-[#64748B]';
    accentSubtitleClass = isDark ? 'text-teal-300' : 'text-[#0D9488]';
    cardBgClass = isDark ? 'bg-[#1E293B]/85 border-[#0D9488]/40 text-slate-100' : 'bg-white/95 border-[#90C4E1]/50 text-[#1E293B] shadow-xs';
    accentColorClass = 'text-[#0D9488]';
    cardBadgeClass = 'bg-[#0D9488] text-white';
    cardBorderClass = 'border-[#90C4E1]/40';
    bulletDotClass = 'bg-[#0D9488]';
    stepBadgeClass = 'bg-[#0D9488] text-white';
    quoteMarkClass = 'text-[#0D9488]/75';
    pillChipClass = isDark
      ? 'bg-[#1E293B]/90 border-[#0D9488]/40 text-teal-200'
      : 'bg-white/90 border-[#90C4E1]/50 text-[#1E293B]';
  } else if (isClientReview) {
    // Client Review.pptx: Original Signature Agile Soft Lilac (#C6BFEA) & Comic Outline Aesthetic
    stageBgClass = isClientDark
      ? 'bg-[#1E1B4B] text-[#F3F0FF] border-[#C6BFEA]/40 shadow-[0_8px_24px_rgba(124,58,237,0.2)]'
      : isMinimal
      ? 'bg-[#C6BFEA] text-[#1E1B4B] border-[#1E1B4B]/30'
      : 'bg-[#C6BFEA] text-[#1E1B4B] border-[#A694FF]/60 shadow-[0_8px_24px_rgba(166,148,255,0.22)]';

    tagClass = isClientDark
      ? 'bg-[#C6BFEA] text-[#1E1B4B] font-bold shadow-xs'
      : 'bg-[#1E1B4B] text-white font-bold shadow-xs';
    subtitleClass = isClientDark ? 'text-[#DDD6FE]' : 'text-[#434343]';
    accentSubtitleClass = isClientDark ? 'text-[#DDD6FE]' : 'text-[#1E1B4B]';
    cardBgClass = isClientDark
      ? 'bg-[#2D2862]/90 border border-[#C6BFEA]/40 text-white shadow-sm'
      : 'bg-white/95 border-2 border-[#1E1B4B]/20 text-[#1E1B4B] shadow-sm';
    accentColorClass = isClientDark ? 'text-[#C6BFEA]' : 'text-[#1E1B4B]';
    cardBadgeClass = isClientDark
      ? 'bg-[#C6BFEA] text-[#1E1B4B] font-bold'
      : 'bg-[#A694FF] text-[#1E1B4B] font-bold border border-[#1E1B4B]/30';
    cardBorderClass = isClientDark ? 'border-[#C6BFEA]/40' : 'border-[#1E1B4B]/25';
    bulletDotClass = isClientDark ? 'bg-[#C6BFEA]' : 'bg-[#1E1B4B]';
    stepBadgeClass = isClientDark ? 'bg-[#C6BFEA] text-[#1E1B4B]' : 'bg-[#1E1B4B] text-white';
    quoteMarkClass = isClientDark ? 'text-[#C6BFEA]/80' : 'text-[#1E1B4B]/75';
    pillChipClass = isClientDark
      ? 'bg-[#2D2862]/90 border-[#C6BFEA]/40 text-[#F3F0FF]'
      : 'bg-white/90 border-[#1E1B4B]/25 text-[#1E1B4B]';
  } else if (customBgHex) {
    // ─── CUSTOM DESIGN MATCH BACKGROUND COLOR ───
    stageBgClass = isDark
      ? 'text-white border-white/15 shadow-sm'
      : 'text-[#111827] border-black/10 shadow-sm';
    tagClass = isDark
      ? 'bg-white/15 border border-white/15 text-white'
      : 'bg-black/8 border border-black/10 text-[#1E293B]';
    subtitleClass = isDark ? 'text-white/80' : 'text-[#4B5563]';
    accentSubtitleClass = isDark ? 'text-white/95' : 'text-[#1E293B]';
    cardBgClass = isDark
      ? 'bg-white/12 border-white/18 text-white'
      : 'bg-white/92 border-black/10 text-[#111827] shadow-xs';
    accentColorClass = isDark ? 'text-white' : 'text-[#1E293B]';
    cardBadgeClass = isDark ? 'bg-white/22 text-white' : 'bg-[#1E293B] text-white';
    cardBorderClass = isDark ? 'border-white/20' : 'border-black/10';
    bulletDotClass = isDark ? 'bg-white/90' : 'bg-[#1E293B]';
    stepBadgeClass = isDark ? 'bg-white/22 text-white border border-white/25' : 'bg-[#1E293B] text-white';
    quoteMarkClass = isDark ? 'text-white/75' : 'text-[#1E293B]/65';
    pillChipClass = isDark
      ? 'bg-white/12 border-white/20 text-white/95'
      : 'bg-white/90 border-black/10 text-[#111827]';
  } else {
    // ─── DEFAULT SLIDEFLOW PREVIEW (Used for all normal/non-template generations) ───
    stageBgClass = isDark
      ? designMatch
        ? 'bg-gradient-to-br from-[#19123E] via-[#251A5C] to-[#4C1D95] text-white border-[#7C3AED]/50'
        : 'bg-gradient-to-br from-[#141126] to-[#231D3B] text-white border-[#342B59]'
      : isMinimal
      ? 'bg-[#FCFBF9] text-[#111827] border-[#EAE6DF]'
      : designMatch
      ? 'bg-gradient-to-br from-[#FAF9FF] via-[#F7F4FF] to-[#EDE9FE] text-[#111827] border-[#DDD6FE]'
      : 'bg-gradient-to-br from-[#F8FAFC] to-[#E2E8F0] text-[#0F172A] border-[#CBD5E1]';

    tagClass = isDark
      ? designMatch
        ? 'bg-white/15 border border-white/15 text-[#E9D5FF]'
        : 'bg-white/10 text-[#CBD5E1]'
      : designMatch
      ? 'bg-[#EDE9FE] text-[#7C3AED]'
      : 'bg-[#E2E8F0] text-[#334155]';

    subtitleClass = isDark ? 'text-[#DDD6FE]/80' : 'text-[#4B5563]';
    accentSubtitleClass = designMatch
      ? isDark
        ? 'text-violet-300'
        : 'text-violet-700'
      : isDark
      ? 'text-slate-200'
      : 'text-[#334155]';
    cardBgClass = isDark
      ? 'bg-white/10 border-white/15 text-white'
      : 'bg-white/95 border-[#DDD6FE] text-[#1F2937] shadow-xs';
    accentColorClass = designMatch ? 'text-violet-500' : isDark ? 'text-slate-200' : 'text-[#334155]';
    cardBadgeClass = designMatch ? 'bg-violet-600 text-white' : isDark ? 'bg-white/20 text-white' : 'bg-[#334155] text-white';
    cardBorderClass = designMatch ? 'border-[#DDD6FE]' : 'border-slate-300';
    bulletDotClass = designMatch ? 'bg-[#7C3AED]' : isDark ? 'bg-slate-200' : 'bg-[#334155]';
    stepBadgeClass = designMatch
      ? 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white'
      : isDark
      ? 'bg-white/20 text-white'
      : 'bg-[#334155] text-white';
    quoteMarkClass = designMatch ? 'text-[#7C3AED]/70' : isDark ? 'text-white/60' : 'text-[#334155]/70';
    pillChipClass = isDark
      ? 'bg-white/10 border-white/15 text-white/90'
      : designMatch
      ? 'bg-white/80 border-[#EDE9FE] text-[#4C1D95]'
      : 'bg-white/85 border-slate-200 text-[#1E293B]';
  }

  const renderBody = () => {
    // ─── Cover Title Slide (Strictly matches template reference designs) ───
    if (slide.layoutId === 'cover-title' || layout === 'cover') {
      if (isPitchDeck) {
        // Freesia Pitch Deck: Asymmetric, left-aligned display title, vibrant pink/contrast subtitle
        return (
          <div className="relative z-10 w-full flex flex-col items-start justify-center text-left pl-6 pr-14 min-w-0">
            <h1 className={`${compact ? 'text-[24px]' : 'text-[32px]'} font-black leading-[1.12] tracking-tight w-full max-w-[85%] line-clamp-2 break-words ${isDark ? 'text-white' : 'text-[#09363C]'}`}>
              {slide.title}
            </h1>
            {slide.subtitle && (
              <p className={`mt-2 text-[12px] font-semibold tracking-wide w-full max-w-[80%] line-clamp-2 break-words ${accentSubtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description && slide.description !== slide.subtitle && (
              <p className={`mt-1.5 text-[10px] font-medium leading-relaxed w-full max-w-[85%] line-clamp-2 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            )}
          </div>
        );
      }

      if (isCaseStudy) {
        // Clinical Case Study: Centered uppercase bold clinical title + concise subtitle
        return (
          <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-6 min-w-0">
            <h1 className={`${compact ? 'text-[20px]' : 'text-[26px]'} font-extrabold uppercase leading-[1.15] tracking-wide w-full max-w-[90%] line-clamp-2 break-words ${isDark ? 'text-white' : 'text-[#0D9488]'}`}>
              {slide.title}
            </h1>
            {slide.subtitle && (
              <p className={`mt-2 text-[11px] font-bold leading-relaxed w-full max-w-[80%] line-clamp-2 break-words ${isDark ? 'text-teal-300' : 'text-teal-700'}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description && slide.description !== slide.subtitle && (
              <p className={`mt-1.5 text-[10px] font-medium leading-relaxed w-full max-w-[85%] line-clamp-3 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            )}
          </div>
        );
      }

      if (isClientReview) {
        // Client Review: Left-aligned bold black title, subtitle above/below, right-side overview card doodle
        return (
          <div className="relative z-10 w-full flex items-center justify-between gap-4 px-2">
            <div className="w-[62%] flex flex-col items-start text-left min-w-0">
              {slide.subtitle && (
                <p className={`text-[11px] font-bold tracking-wide uppercase mb-1.5 w-full line-clamp-2 break-words ${isClientDark ? 'text-[#DDD6FE]' : 'text-[#434343]'}`}>
                  {slide.subtitle}
                </p>
              )}
              <h1 className={`${compact ? 'text-[22px]' : 'text-[28px]'} font-black leading-[1.12] tracking-tight w-full line-clamp-2 break-words ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>
                {slide.title}
              </h1>
              {slide.description && (
                <p className={`mt-2 text-[10.5px] font-medium w-full line-clamp-2 break-words ${isClientDark ? 'text-[#DDD6FE]/90' : 'text-[#434343]'}`}>
                  {slide.description}
                </p>
              )}
            </div>
            {/* Right side overview card doodle matching Slide 1 of Client Review.pptx */}
            <div className={`w-[35%] rounded-2xl p-2.5 shadow-sm flex flex-col gap-1.5 ${cardBgClass}`}>
              <div className="flex items-center justify-between pb-1 border-b border-current border-opacity-20">
                <span className="text-[9px] font-black uppercase tracking-wider">Executive Summary</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <div className={`${isClientDark ? 'bg-white/10' : 'bg-[#DDD6FE]/60'} border border-current border-opacity-20 rounded-lg p-1.5`}>
                  <span className="text-[7.5px] font-bold block">Focus</span>
                  <span className="text-[7px] opacity-80 line-clamp-1 block">Strategic</span>
                </div>
                <div className={`${isClientDark ? 'bg-white/10' : 'bg-[#FEF08A]/70'} border border-current border-opacity-20 rounded-lg p-1.5`}>
                  <span className="text-[7.5px] font-bold block">Status</span>
                  <span className="text-[7px] opacity-80 line-clamp-1 block">Active</span>
                </div>
              </div>
              <div className={`${isClientDark ? 'bg-white/10' : 'bg-white'} border border-current border-opacity-20 rounded-lg p-1.5 flex items-center justify-between`}>
                <span className="text-[7.5px] font-bold">Priority</span>
                <span className="text-[8px] font-black">Top Tier</span>
              </div>
            </div>
          </div>
        );
      }

      // Default Cover Slide (SlideFlow default)
      const coverTag = getCleanTag(slide.tag);
      return (
        <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-6 min-w-0">
          {coverTag && (
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-2 ${tagClass}`}>
              {coverTag}
            </span>
          )}
          <h1 className={`${compact ? 'text-[22px]' : 'text-[28px]'} font-extrabold leading-[1.15] tracking-tight w-full max-w-[90%] line-clamp-2 break-words`}>
            {slide.title}
          </h1>
          {slide.subtitle && (
            <p className={`mt-2 text-[12px] font-bold w-full max-w-[80%] line-clamp-2 break-words ${accentSubtitleClass}`}>
              {slide.subtitle}
            </p>
          )}
          {slide.description && slide.description !== slide.subtitle && (
            <p className={`mt-1.5 text-[10px] font-medium w-full max-w-[85%] leading-relaxed ${compact ? 'line-clamp-2' : 'line-clamp-3'} break-words ${subtitleClass}`}>
              {slide.description}
            </p>
          )}
        </div>
      );
    }

    // ─── Closing Thanks Slide (Strictly matches template reference designs) ───
    if (slide.layoutId === 'closing-thanks' || (slide.tag && slide.tag.toUpperCase() === 'THANK YOU') || /thank\s*you/i.test(slide.title)) {
      if (isClientReview) {
        return (
          <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-6 min-w-0">
            <h1 className={`${compact ? 'text-[32px]' : 'text-[40px]'} font-black leading-[1.1] tracking-tight w-full max-w-[90%] line-clamp-2 break-words ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>
              {slide.title || 'Thanks!'}
            </h1>
            <p className={`mt-2 text-[12px] font-bold w-full max-w-[85%] line-clamp-2 break-words ${subtitleClass}`}>
              {slide.subtitle || 'Do you have any questions?'}
            </p>
            {slide.description && slide.description !== slide.subtitle && (
              <p className={`mt-1.5 text-[10px] leading-[1.4] w-full max-w-[85%] line-clamp-2 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            )}
            <div className="flex items-center justify-center gap-4 mt-3">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#A694FF] border border-[#1E1B4B]/30 flex items-center justify-center text-[9px] font-bold text-[#1E1B4B]">✉</span>
                <span className={`text-[9px] font-semibold ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>{slide.email || 'team@project.com'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#A694FF] border border-[#1E1B4B]/30 flex items-center justify-center text-[9px] font-bold text-[#1E1B4B]">☎</span>
                <span className={`text-[9px] font-semibold ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>{slide.phone || '+1 555 0192'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#A694FF] border border-[#1E1B4B]/30 flex items-center justify-center text-[9px] font-bold text-[#1E1B4B]">🌐</span>
                <span className={`text-[9px] font-semibold ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>{slide.website || 'yourwebsite.com'}</span>
              </div>
            </div>
          </div>
        );
      }

      const closingTag = getCleanTag(slide.tag, 'THANK YOU');
      return (
        <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-6 min-w-0">
          {closingTag && (
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-2 ${tagClass}`}>
              {closingTag}
            </span>
          )}
          <h1 className={`${compact ? 'text-[28px]' : 'text-[36px]'} font-black leading-[1.1] tracking-tight w-full max-w-[90%] line-clamp-2 break-words ${
            isPitchDeck
              ? 'text-[#F52572]'
              : isCaseStudy
              ? 'text-[#0D9488]'
              : isClientReview
              ? 'text-[#1E1B4B]'
              : customBgHex
              ? (isDark ? 'text-white' : 'text-[#111827]')
              : 'text-violet-500'
          }`}>
            {slide.title || 'THANK YOU'}
          </h1>
          {slide.subtitle && (
            <p className={`mt-2 text-[12px] font-bold w-full max-w-[85%] leading-snug line-clamp-2 break-words ${accentSubtitleClass}`}>
              {slide.subtitle}
            </p>
          )}
          {slide.description && slide.description !== slide.subtitle && (
            <p className={`mt-1.5 text-[10px] leading-[1.45] w-full max-w-[82%] line-clamp-3 break-words opacity-90 ${subtitleClass}`}>
              {slide.description}
            </p>
          )}
        </div>
      );
    }

    // ─── Table of Contents (Numbered Agenda Pillars) ───
    if (slide.layoutId === 'table-of-contents') {
      const sections = (slide.sections || slide.points || [
        'Executive Summary & Overview',
        'Core Framework & Strategy',
        'Key Analysis & Metrics',
        'Outcomes & Next Steps',
      ]).slice(0, 4);

      if (isClientReview) {
        return (
          <div className="relative z-10 w-full flex items-center justify-between gap-4">
            <div className="w-[58%] flex flex-col justify-center min-w-0">
              <h2 className={`${compact ? 'text-[17px]' : 'text-[20px]'} font-black tracking-tight mb-2 w-full line-clamp-2 break-words ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>
                {slide.title || 'Table of contents'}
              </h2>
              <div className="space-y-1.5">
                {sections.map((sec, idx) => {
                  const data = parsePoint(sec);
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-2xs ${cardBgClass}`}
                    >
                      <span className={`text-[11px] font-black shrink-0 ${isClientDark ? 'text-[#C6BFEA]' : 'text-[#1E1B4B]'}`}>
                        0{idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold truncate leading-tight">{data.title}</div>
                        {data.detail && (
                          <div className={`text-[8px] line-clamp-1 ${subtitleClass}`}>{data.detail}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* Right side agenda topics card matching Slide 2 */}
            <div className={`w-[38%] rounded-2xl p-2.5 shadow-sm flex flex-col gap-2 ${cardBgClass}`}>
              <div className="flex items-center justify-between border-b border-current border-opacity-20 pb-1">
                <span className="text-[9px] font-black uppercase tracking-wider">Agenda Topics</span>
                <span className="text-[8px] font-bold text-[#A694FF] bg-[#1E1B4B] px-1.5 py-0.5 rounded">Guide</span>
              </div>
              <div className="space-y-1.5">
                <div className={`${isClientDark ? 'bg-white/10' : 'bg-[#DDD6FE]/50'} border border-current border-opacity-20 rounded-lg p-1.5 flex items-center justify-between`}>
                  <span className="text-[8px] font-bold">Part 01</span>
                  <span className={`text-[7.5px] font-semibold ${subtitleClass}`}>Foundation</span>
                </div>
                <div className={`${isClientDark ? 'bg-white/10' : 'bg-[#FEF08A]/70'} border border-current border-opacity-20 rounded-lg p-1.5 flex items-center justify-between`}>
                  <span className="text-[8px] font-bold">Part 02</span>
                  <span className={`text-[7.5px] font-semibold ${subtitleClass}`}>Analysis</span>
                </div>
                <div className={`${isClientDark ? 'bg-white/10' : 'bg-emerald-100/80'} border border-current border-opacity-20 rounded-lg p-1.5 flex items-center justify-between`}>
                  <span className="text-[8px] font-bold">Part 03</span>
                  <span className="text-[7.5px] font-bold text-emerald-700">Outcomes</span>
                </div>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, 'AGENDA')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {slide.title}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2.5">
            {sections.map((sec, idx) => {
              const data = parsePoint(sec);
              return (
                <div key={idx} className={`rounded-xl p-2.5 border shadow-2xs flex items-center gap-2.5 ${cardBgClass}`}>
                  <span className={`w-6 h-6 rounded-lg ${cardBadgeClass} text-[10px] font-black flex items-center justify-center shrink-0`}>
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold truncate">{data.title}</div>
                    {data.detail && <div className={`text-[8px] line-clamp-1 ${subtitleClass}`}>{data.detail}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ─── Section Divider ───
    if (slide.layoutId === 'section-divider') {
      return (
        <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-6 min-w-0">
          <div className={`text-[42px] font-black leading-none ${accentColorClass}`}>
            {slide.sectionNumber || '01'}
          </div>
          <h2 className={`${compact ? 'text-[18px]' : 'text-[22px]'} font-extrabold leading-tight tracking-tight mt-1 w-full max-w-[85%] line-clamp-2 break-words`}>
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className={`mt-1.5 text-[10.5px] font-medium w-full max-w-[80%] line-clamp-2 break-words ${subtitleClass}`}>
              {slide.subtitle}
            </p>
          )}
        </div>
      );
    }

    // ─── One Column List (Slide 3 in Client Review.pptx) ───
    if (slide.layoutId === 'one-column-list') {
      const points = (slide.points || [
        'Strategic alignment across all cross-functional teams',
        'Accelerated execution with continuous validation',
        'Structured deliverables ready for stakeholder rollout',
      ]).slice(0, 4);

      return (
        <div className="relative z-10 w-full flex items-center justify-between gap-4">
          <div className="w-[58%] flex flex-col justify-center min-w-0">
            <h2 className={`${compact ? 'text-[17px]' : 'text-[20px]'} font-black tracking-tight mb-1 w-full line-clamp-2 break-words ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10.5px] font-bold leading-snug mb-1 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9.5px] font-medium mb-2 w-full line-clamp-2 leading-relaxed break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9.5px] font-medium mb-2 w-full line-clamp-2 leading-relaxed break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
            <div className="space-y-1.5">
              {points.map((pt, idx) => {
                const data = parsePoint(pt);
                return (
                  <div
                    key={idx}
                    className={`rounded-xl px-3 py-1.5 flex items-center gap-2.5 shadow-2xs ${cardBgClass}`}
                  >
                    <span className={`w-4 h-4 rounded-full ${cardBadgeClass} text-[8px] font-black flex items-center justify-center shrink-0`}>
                      ✓
                    </span>
                    <div className="min-w-0">
                      <span className="text-[9.5px] font-bold truncate block">{data.title}</span>
                      {data.detail && <span className={`text-[8px] line-clamp-1 block ${subtitleClass}`}>{data.detail}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className={`w-[38%] ${compact ? 'h-[105px]' : 'h-[125px]'} shrink-0`}>
            {hasVisual ? (
              <VisualArtwork
                visual={slide.visual}
                customImageUrl={slide.customImageUrl}
                imageUrl={slide.imageUrl}
                fallbackImageUrl={resolvedFallbackUrl}
                compact={compact}
              />
            ) : (
              <div className={`h-full rounded-2xl p-3 shadow-sm flex flex-col justify-between ${cardBgClass}`}>
                <div className="flex items-center justify-between pb-1 border-b border-current border-opacity-20">
                  <span className="text-[9px] font-black uppercase">Core Focus</span>
                  <span className="w-2 h-2 rounded-full bg-[#A694FF]" />
                </div>
                <div className="space-y-1">
                  <div className={`${isClientDark ? 'bg-white/10' : 'bg-[#DDD6FE]/50'} border border-current border-opacity-20 rounded-lg p-1.5 text-[8px] font-bold`}>
                    Priority 1: Core Framework
                  </div>
                  <div className={`${isClientDark ? 'bg-white/10' : 'bg-[#FEF08A]/70'} border border-current border-opacity-20 rounded-lg p-1.5 text-[8px] font-bold`}>
                    Priority 2: Execution
                  </div>
                </div>
                <div className={`text-[7.5px] text-right font-medium ${subtitleClass}`}>Verified</div>
              </div>
            )}
          </div>
        </div>
      );
    }

    // ─── Photo Showcase (Slide 13 in Client Review.pptx) ───
    if (slide.layoutId === 'photo-showcase') {
      return (
        <div className="relative z-10 w-full flex items-center justify-between gap-4">
          <div className="w-[50%] flex flex-col justify-center min-w-0">
            <h2 className={`${compact ? 'text-[17px]' : 'text-[20px]'} font-black tracking-tight mb-1.5 w-full line-clamp-2 break-words ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[11px] font-bold leading-snug mb-1 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9.5px] font-medium leading-relaxed mb-2.5 w-full line-clamp-3 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9.5px] font-medium leading-relaxed mb-2.5 w-full line-clamp-3 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
            {slide.points && slide.points.length > 0 && (
              <div className="space-y-1">
                {slide.points.slice(0, 2).map((pt, idx) => {
                  const data = parsePoint(pt);
                  return (
                    <div key={idx} className={`rounded-lg px-2.5 py-1 text-[8.5px] font-bold flex items-center gap-1.5 ${cardBgClass}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${isClientReview ? 'bg-[#A694FF]' : bulletDotClass} shrink-0`} />
                      <span className="truncate">{data.title}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className={`w-[46%] ${compact ? 'h-[110px]' : 'h-[135px]'} shrink-0 rounded-2xl overflow-hidden border-2 ${isClientDark ? 'border-[#C6BFEA]/40' : 'border-[#1E1B4B]/30'} shadow-sm`}>
            <VisualArtwork
              visual={slide.visual}
              customImageUrl={slide.customImageUrl}
              imageUrl={slide.imageUrl}
              fallbackImageUrl={resolvedFallbackUrl}
              compact={compact}
            />
          </div>
        </div>
      );
    }

    // ─── Two-Column Overview ───
    if (slide.layoutId === 'two-column-overview') {
      const cols = (slide.columns || slide.cards || slide.points || [
        'Strategic Context: Baseline diagnostic criteria and market environment',
        'Clinical Significance: Measurable impact and operational advantages',
      ]).slice(0, 2);
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, isCaseStudy ? 'CASE BACKGROUND' : 'OVERVIEW')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words ${isClientDark ? 'text-white' : isClientReview ? 'text-[#1E1B4B]' : ''}`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10.5px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass || subtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-2">
            {cols.map((col, idx) => {
              const data = parsePoint(col);
              return (
                <div key={idx} className={`rounded-xl p-3 border shadow-2xs flex flex-col justify-between ${cardBgClass}`}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className={`w-4 h-4 rounded-full ${cardBadgeClass} text-[8px] font-bold flex items-center justify-center shrink-0`}>
                      0{idx + 1}
                    </span>
                    <span className="text-[10.5px] font-bold truncate">{data.title}</span>
                  </div>
                  {/* <p className={`text-[9px] leading-relaxed line-clamp-3 ${subtitleClass}`}>
                    {data.detail || 'Core architectural assessment and strategic execution factor.'}
                  </p> */}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ─── Three Column Case Overview & 3 Ideas Grid ───
    if (slide.layoutId === 'three-column-case-overview' || slide.layoutId === 'three-ideas-grid') {
      const items = (slide.sections || slide.cards || slide.points || [
        'Patient Profile: Clinical demographics and presenting complaint',
        'Diagnostic Workup: Laboratory evaluation and clinical imaging',
        'Therapeutic Regimen: Intervention protocol and response tracking',
      ]).slice(0, 3);
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, isCaseStudy ? 'CASE PRESENTATION' : 'CORE PILLARS')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words ${isClientDark ? 'text-white' : isClientReview ? 'text-[#1E1B4B]' : ''}`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10.5px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass || subtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {items.map((item, idx) => {
              const data = parsePoint(item);
              return (
                <div key={idx} className={`rounded-xl p-2.5 border shadow-2xs flex flex-col justify-between ${cardBgClass}`}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className={`w-4 h-4 rounded-full ${cardBadgeClass} text-[8px] font-black flex items-center justify-center shrink-0`}>
                      0{idx + 1}
                    </span>
                    <span className="text-[10px] font-bold truncate">{data.title}</span>
                  </div>
                  <p className={`text-[8.5px] leading-snug line-clamp-3 ${subtitleClass}`}>
                    {data.detail || 'Verified execution delivery element.'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ─── Single Percentage / Big Number Highlight ───
    if (
      slide.layoutId === 'single-percentage-highlight' ||
      slide.layoutId === 'big-number-highlight' ||
      Boolean(slide.percentage) ||
      (slide.number && !slide.layoutId?.includes('timing'))
    ) {
      const statVal = slide.percentage || slide.number || '88.5%';
      const statLabel = slide.label || (isCaseStudy ? 'Clinical Primary Outcome' : 'Key Performance Driver');
      return (
        <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-4 max-w-[94%] min-w-0">
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-2 ${tagClass}`}>
            {getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL BENCHMARK' : 'KEY METRIC')}
          </span>
          <div className={`text-[46px] font-black leading-none tracking-tight my-1 ${accentColorClass}`}>
            {statVal}
          </div>
          <div className="text-[11px] font-bold tracking-wide uppercase opacity-90 mb-1">{statLabel}</div>
          <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight mt-0.5 w-full max-w-[85%] line-clamp-2 break-words`}>
            {slide.title}
          </h2>
          {(slide.subtitle || slide.description) && (
            <p className={`text-[10px] leading-relaxed mt-1.5 w-full max-w-[78%] line-clamp-2 break-words ${subtitleClass}`}>
              {slide.subtitle || slide.description}
            </p>
          )}
        </div>
      );
    }

    // ─── Four Quadrant Discussion & 4 Key Goals ───
    if (
      slide.layoutId === 'four-quadrant-discussion' ||
      slide.layoutId === 'four-ideas-grid' ||
      (slide.layoutId === 'swot-analysis' && (!Array.isArray(slide.quadrants) || slide.quadrants.length === 0))
    ) {
      const cardOrPointList =
        Array.isArray(slide.cards) && slide.cards.length > 0
          ? slide.cards
          : Array.isArray(slide.points) && slide.points.length > 0
          ? slide.points
          : null;

      const quads =
        Array.isArray(slide.quadrants) && slide.quadrants.length > 0
          ? slide.quadrants
          : cardOrPointList
          ? cardOrPointList.map((item, idx) => {
              const p = parsePoint(item);
              return {
                letter: (typeof item === 'object' && item?.letter) || `0${idx + 1}`,
                label: p.title || `Item 0${idx + 1}`,
                description: p.detail || '',
              };
            })
          : [
              { letter: '01', label: 'Primary Assessment', description: 'Baseline diagnostic and research parameters' },
              { letter: '02', label: 'System Architecture', description: 'Execution framework and core mechanics' },
              { letter: '03', label: 'Operational Impact', description: 'Measurable productivity and risk reduction' },
              { letter: '04', label: 'Strategic Rollout', description: 'Phased deployment and long-term scaling' },
            ];
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, isCaseStudy ? 'DIAGNOSTIC WORKUP' : 'KEY GOALS')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10.5px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass || subtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {quads.map((q, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-2 border shadow-2xs flex flex-col justify-between ${cardBgClass}`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className={`w-4 h-4 rounded-full ${cardBadgeClass} text-[8.5px] font-black flex items-center justify-center shrink-0`}>
                    {q.letter || `0${idx + 1}`}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wide truncate">{q.label}</span>
                </div>
                <p className={`text-[8.5px] leading-snug line-clamp-2 ${subtitleClass}`}>
                  {q.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ─── Six Card Conclusion / Deliverables Grid ───
    if (slide.layoutId === 'six-card-conclusion-grid' || slide.layoutId === 'six-ideas-grid') {
      const items = (
        (Array.isArray(slide.cards) && slide.cards.length > 0 ? slide.cards : null) ||
        (Array.isArray(slide.points) && slide.points.length > 0 ? slide.points : null) || [
        'Validated core clinical hypothesis',
        'Demonstrated 94% benchmark compliance',
        'Streamlined multi-team handoff velocity',
        'Standardized component token systems',
        'Mitigated latency across edge services',
        'Established ongoing outcome tracking',
      ]).slice(0, 6);
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, isCaseStudy ? 'CONCLUSIONS' : 'DELIVERABLES')}
            </span>
            <h2 className={`${compact ? 'text-[14px]' : 'text-[17px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {slide.title}
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-1.5 mt-2">
            {items.map((item, idx) => {
              const data = parsePoint(item);
              return (
                <div
                  key={idx}
                  className={`rounded-lg p-1.5 border shadow-2xs flex flex-col justify-between ${cardBgClass}`}
                >
                  <div className="flex items-center gap-1 mb-0.5">
                    <span className={`w-3.5 h-3.5 rounded-full ${cardBadgeClass} text-[7.5px] font-black flex items-center justify-center shrink-0`}>
                      {idx + 1}
                    </span>
                    <span className="text-[9px] font-bold truncate">{data.title}</span>
                  </div>
                  <p className={`text-[7.5px] leading-tight line-clamp-2 ${subtitleClass}`}>
                    {data.detail || 'Verified execution delivery item.'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ─── SWOT Analysis (Diagram) ───
    if (slide.layoutId === 'swot-analysis' || (slide.quadrants && slide.quadrants.length === 4)) {
      const quads = slide.quadrants || [
        { letter: 'S', label: 'Strengths', description: 'Proprietary core technology' },
        { letter: 'W', label: 'Weaknesses', description: 'Early-stage brand distribution' },
        { letter: 'O', label: 'Opportunities', description: 'Rapidly growing market adoption' },
        { letter: 'T', label: 'Threats', description: 'Established legacy competition' },
      ];
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, 'SWOT')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10.5px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass || subtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {quads.map((q, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-2 border shadow-2xs flex flex-col justify-between ${cardBgClass}`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className={`w-4 h-4 rounded-full ${cardBadgeClass} text-[9px] font-black flex items-center justify-center shrink-0`}>
                    {q.letter}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wide truncate">{q.label}</span>
                </div>
                <p className={`text-[8.5px] leading-snug line-clamp-2 ${subtitleClass}`}>
                  {q.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ─── Expected Growth & Bar Chart Statistics ───
    if (
      slide.layoutId === 'expected-growth' ||
      slide.layoutId === 'bar-chart-statistics' ||
      slide.chartData?.type === 'vertical-bar' ||
      slide.chart?.bars
    ) {
      const bars = slide.chartData?.bars || slide.chart?.bars || [
        { period: '2024', value: 1.2 },
        { period: '2025', value: 3.5 },
        { period: '2026', value: 7.8 },
        { period: '2027', value: 15.0 },
        { period: '2028', value: 28.5 },
      ];
      const maxVal = Math.max(...bars.map((b) => b.value), 1);
      const kpis = slide.kpis || slide.chartData?.kpis || [];
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0 flex-1">
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
                {getCleanTag(slide.tag, isCaseStudy ? 'STATISTICS' : 'GROWTH')}
              </span>
              <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
                {slide.title}
              </h2>
            </div>
            {kpis.length > 0 && (
              <div className="flex items-center gap-1.5 shrink-0">
                {kpis.slice(0, 2).map((kpi, kIdx) => (
                  <div
                    key={kIdx}
                    className={`px-2 py-0.5 rounded-md text-[9px] font-bold border ${cardBgClass}`}
                  >
                    <span>
                      {kpi.label}: {kpi.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className={`flex items-end justify-between gap-2.5 h-[95px] mt-2.5 px-3 pt-3 pb-1.5 rounded-xl border ${cardBgClass}`}>
            {bars.map((bar, bIdx) => {
              const heightPercent = Math.max(15, Math.round((bar.value / maxVal) * 85));
              return (
                <div key={bIdx} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                  <span className="text-[8px] font-bold opacity-80">{bar.value}</span>
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full rounded-t-sm shadow-xs ${
                      isPitchDeck
                        ? 'bg-gradient-to-t from-[#F52572] to-[#FA66BD]'
                        : isCaseStudy
                        ? 'bg-gradient-to-t from-[#0D9488] to-[#90C4E1]'
                        : customBgHex
                        ? isDark
                          ? 'bg-gradient-to-t from-white/55 to-white'
                          : 'bg-gradient-to-t from-[#475569] to-[#1E293B]'
                        : 'bg-gradient-to-t from-violet-600 to-fuchsia-500'
                    }`}
                  />
                  <span className="text-[7.5px] font-medium opacity-70 truncate max-w-full">{bar.period}</span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ─── Investment Pie Chart ───
    if (slide.layoutId === 'investment-pie-chart' || slide.chartData?.type === 'pie' || slide.slices) {
      const slices = slide.slices || slide.chartData?.slices || [
        { label: 'Engineering', percentage: 50, amount: '$2.5M' },
        { label: 'Growth', percentage: 30, amount: '$1.5M' },
        { label: 'Operations', percentage: 20, amount: '$1.0M' },
      ];
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, 'INVESTMENT')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10.5px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass || subtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2.5">
            {slices.map((slice, sIdx) => (
              <div
                key={sIdx}
                className={`rounded-xl p-2.5 border shadow-2xs flex flex-col justify-between ${cardBgClass}`}
              >
                <div className={`text-[18px] font-black leading-none ${accentColorClass}`}>
                  {slice.percentage}%
                </div>
                <div className="mt-1">
                  <div className="text-[10px] font-bold truncate">{slice.label}</div>
                  {slice.amount && <div className={`text-[8.5px] ${subtitleClass}`}>{slice.amount}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ─── Traction Metrics & KPI Performance Metrics ───
    if (
      slide.layoutId === 'traction-metrics' ||
      slide.layoutId === 'kpi-metrics-highlight' ||
      slide.layoutId === 'three-metrics-portrait' ||
      slide.chartData?.type === 'metrics' ||
      (Array.isArray(slide.metrics) && slide.metrics.length > 0)
    ) {
      const maxCount = isClientReview && slide.layoutId === 'kpi-metrics-highlight' ? 6 : 3;
      const isExplicitEmpty = Array.isArray(slide.metrics) && slide.metrics.length === 0;
      const rawPointList =
        (Array.isArray(slide.points) && slide.points.length > 0 && slide.points) ||
        (Array.isArray(slide.cards) && slide.cards.length > 0 && slide.cards) ||
        [];

      const derivedFromPoints = deriveMetricsFromPoints(rawPointList, maxCount);

      const sourceMetrics = isExplicitEmpty
        ? []
        : Array.isArray(slide.metrics) && slide.metrics.length > 0
        ? slide.metrics
        : Array.isArray(slide.chartData?.metrics) && slide.chartData.metrics.length > 0
        ? slide.chartData.metrics
        : derivedFromPoints.length > 0
        ? derivedFromPoints
        : [
            { primaryStat: '$5,000', secondaryPercentage: '+10%', label: 'Budget Adherence', description: 'On track with planned baseline' },
            { primaryStat: '10%', secondaryPercentage: '+2%', label: 'Efficiency Gain', description: 'Reduced cycle latency' },
            { primaryStat: '800', secondaryPercentage: '+18%', label: 'Volume Index', description: 'Measured delivery throughput' },
          ];

      const metrics = sourceMetrics.slice(0, maxCount).map((m) => ({
        primaryStat: m.primaryStat || m.value || m.stat || '',
        secondaryPercentage: m.secondaryPercentage || '',
        label: m.label || '',
        description: m.description || '',
      }));

      const isMultiRow = metrics.length > 3;
      const isThreeMetricsPortrait = slide.layoutId === 'three-metrics-portrait' && hasVisual;
      const deltaBadgeClass = isDark || isClientDark
        ? 'text-emerald-300 bg-emerald-500/15 border border-emerald-400/25'
        : isClientReview
        ? 'text-[#1E1B4B] bg-[#DDD6FE]/70 border border-[#1E1B4B]/20'
        : 'text-emerald-700 bg-emerald-500/12 border border-emerald-600/20';

      if (isThreeMetricsPortrait) {
        return (
          <div className="relative z-10 w-full flex items-stretch gap-3 min-w-0">
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <span className={`inline-block self-start px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
                {getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL METRICS' : 'TRACTION')}
              </span>
              <h2 className={`${compact ? 'text-[14px]' : 'text-[17px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-1 break-words mb-1.5 ${isClientDark ? 'text-white' : isClientReview ? 'text-[#1E1B4B]' : ''}`}>
                {slide.title}
              </h2>
              <div className="space-y-1.5">
                {metrics.map((m, mIdx) => (
                  <div
                    key={mIdx}
                    className={`rounded-lg px-2.5 py-1.5 border shadow-2xs flex items-center gap-2.5 min-w-0 ${cardBgClass}`}
                  >
                    <span className={`${compact ? 'text-[13px]' : 'text-[15px]'} font-black leading-none shrink-0 ${accentColorClass}`}>
                      {m.primaryStat || `#${mIdx + 1}`}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] font-bold leading-tight truncate">{m.label}</div>
                      {m.description && (
                        <div className={`text-[7.5px] leading-tight line-clamp-1 ${subtitleClass}`}>{m.description}</div>
                      )}
                    </div>
                    {m.secondaryPercentage && (
                      <span className={`text-[7.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0 max-w-[72px] truncate ${deltaBadgeClass}`}>
                        {m.secondaryPercentage}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="w-[34%] shrink-0">
              <VisualArtwork
                visual={slide.visual}
                customImageUrl={slide.customImageUrl}
                imageUrl={slide.imageUrl}
                fallbackImageUrl={resolvedFallbackUrl}
                compact={compact}
              />
            </div>
          </div>
        );
      }

      const gridColsClass =
        metrics.length === 1
          ? 'grid-cols-1'
          : metrics.length === 2 || metrics.length === 4
          ? 'grid-cols-2'
          : 'grid-cols-3';

      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL METRICS' : isClientReview ? 'METRICS' : 'TRACTION')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words ${isClientDark ? 'text-white' : isClientReview ? 'text-[#1E1B4B]' : ''}`}>
              {slide.title}
            </h2>
          </div>
          <div className={`grid ${gridColsClass} ${isMultiRow ? 'gap-1.5 mt-2' : 'gap-2 mt-2.5'} min-w-0`}>
            {metrics.map((m, mIdx) => {
              const stackDelta =
                Boolean(m.secondaryPercentage) &&
                (m.secondaryPercentage.length > 7 || m.primaryStat.length > 6 || metrics.length >= 3);
              return (
                <div
                  key={mIdx}
                  className={`min-w-0 overflow-hidden rounded-xl ${isMultiRow ? 'p-1.5' : 'p-2.5'} border shadow-2xs flex flex-col justify-between ${cardBgClass}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <span
                        className={`${isMultiRow ? 'text-[13px]' : compact ? 'text-[15px]' : 'text-[17px]'} font-black leading-none truncate min-w-0 ${accentColorClass}`}
                      >
                        {m.primaryStat}
                      </span>
                      {m.secondaryPercentage && !stackDelta && (
                        <span
                          className={`text-[7.5px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap truncate max-w-[55%] shrink-0 ${deltaBadgeClass}`}
                        >
                          {m.secondaryPercentage}
                        </span>
                      )}
                    </div>
                    {m.secondaryPercentage && stackDelta && (
                      <div className="mt-1 min-w-0">
                        <span
                          className={`inline-block text-[7.5px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap truncate max-w-full leading-tight ${deltaBadgeClass}`}
                        >
                          {m.secondaryPercentage}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="mt-1.5 min-w-0">
                    <div className="text-[9.5px] font-bold line-clamp-1 leading-tight">{m.label}</div>
                    {m.description && (
                      <div className={`text-[7.5px] ${isMultiRow ? 'line-clamp-1' : 'line-clamp-2'} leading-tight mt-0.5 ${subtitleClass}`}>
                        {m.description}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // ─── Timing Roadmap & Milestones Timeline & Roadmap Infographic ───
    if (
      slide.layoutId === 'timing-roadmap' ||
      slide.layoutId === 'milestones-timeline' ||
      slide.layoutId === 'roadmap-infographic' ||
      slide.diagramData?.type === 'roadmap' ||
      (slide.milestones && slide.milestones.length > 0)
    ) {
      const milestones = (slide.milestones || slide.diagramData?.milestones || [
        { timeframe: 'Phase 1', title: 'Discovery', description: 'Baseline requirements' },
        { timeframe: 'Phase 2', title: 'Design', description: 'Iterative prototypes' },
        { timeframe: 'Phase 3', title: 'Execution', description: 'Core strategic rollout' },
        { timeframe: 'Phase 4', title: 'Outcome', description: 'Verification & review' },
      ]).slice(0, 5);
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL TIMELINE' : isClientReview ? 'ROADMAP' : 'TIMING')}
            </span>
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {slide.title}
            </h2>
          </div>
          <div className="grid grid-cols-5 gap-1.5 mt-2.5">
            {milestones.map((m, mIdx) => (
              <div
                key={mIdx}
                className={`rounded-lg p-1.5 border shadow-2xs flex flex-col justify-between ${cardBgClass}`}
              >
                <div className={`text-[8px] font-black ${accentColorClass}`}>{m.timeframe || `Phase ${mIdx + 1}`}</div>
                <div className="text-[9px] font-bold truncate mt-0.5">{m.title}</div>
                <div className={`text-[7.5px] leading-tight line-clamp-2 mt-0.5 ${subtitleClass}`}>{m.description}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ─── Outcomes & Recommendations Branching Diagram (Case Study) ───
    const outcomesList =
      (Array.isArray(slide.outcomes) && slide.outcomes.length > 0 && slide.outcomes) ||
      (Array.isArray(slide.diagramData?.outcomes) && slide.diagramData.outcomes.length > 0 && slide.diagramData.outcomes) ||
      null;
    if (slide.layoutId === 'outcomes-recommendations-tree' && outcomesList) {
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
              {getCleanTag(slide.tag, 'RECOMMENDATIONS')}
            </span>
            <h2 className={`${compact ? 'text-[14px]' : 'text-[17px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-1 break-words`}>
              {slide.title}
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {outcomesList.slice(0, 3).map((outcome, oIdx) => (
              <div
                key={oIdx}
                className={`rounded-xl p-2 border shadow-2xs flex flex-col justify-between min-w-0 ${cardBgClass}`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span className={`w-4 h-4 rounded-full ${cardBadgeClass} text-[8px] font-black flex items-center justify-center shrink-0`}>
                    {outcome.index || oIdx + 1}
                  </span>
                  <span className="text-[9.5px] font-bold truncate">
                    {outcome.outcomeTitle || `Scenario ${oIdx + 1}`}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {(outcome.recommendations || []).slice(0, 3).map((rec, rIdx) => (
                    <div key={rIdx} className={`text-[7.5px] leading-tight line-clamp-1 ${subtitleClass}`}>
                      • {typeof rec === 'string' ? rec : rec?.text || ''}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (layout === 'title-only') {
      const isThankYou = (slide.tag && slide.tag.toUpperCase() === 'THANK YOU') || /thank\s*you/i.test(slide.title);
      const cleanTitleOnlyTag = getCleanTag(slide.tag, isThankYou ? 'THANK YOU' : '');
      return (
        <div className="relative z-10 w-full flex flex-col items-center text-center px-4 max-w-[94%] min-w-0">
          {cleanTitleOnlyTag && (
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-2 ${tagClass}`}>
              {cleanTitleOnlyTag}
            </span>
          )}
          <h2 className={`${compact ? 'text-[18px]' : 'text-[22px]'} font-extrabold leading-[1.15] tracking-tight whitespace-pre-line w-full line-clamp-2 break-words`}>
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className={`text-[11px] font-medium leading-[1.4] mt-1.5 w-full max-w-[85%] line-clamp-2 break-words ${subtitleClass}`}>
              {slide.subtitle}
            </p>
          )}
          {slide.description && (
            <p className={`text-[10px] leading-[1.45] mt-2 w-full max-w-[82%] line-clamp-3 break-words opacity-85 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {slide.description}
            </p>
          )}
        </div>
      );
    }

    if (slide.layoutId === 'quote-highlight' || layout === 'quote') {
      const cleanQuote = (slide.quote || '').trim();
      const contentQuote =
        !cleanQuote &&
        slide.content?.type === 'quote' &&
        Array.isArray(slide.content.items) &&
        slide.content.items[0]
          ? String(slide.content.items[0]).trim()
          : '';
      const quoteText = cleanQuote || contentQuote || slide.subtitle || slide.description || slide.title;
      const cleanAuthor = (slide.author || '').trim();
      const cleanRole = (slide.authorRole || '').trim();
      const hasSpeaker = Boolean(cleanAuthor || cleanRole);
      const clientAuthorText = hasSpeaker
        ? `— ${[cleanAuthor, cleanRole].filter(Boolean).join(', ')}`
        : '— Key Perspective';
      const defaultAttribution = cleanAuthor
        ? `— ${cleanAuthor}`
        : cleanRole
        ? `— ${cleanRole}`
        : slide.title
        ? slide.title.replace(/\n/g, ' ')
        : getCleanTag(slide.tag, 'TESTIMONIAL');

      if (isClientReview) {
        return (
          <div className="relative z-10 w-full flex items-center justify-between gap-4 px-2">
            <div className="w-[60%] flex flex-col justify-center min-w-0">
              <span className={`text-[36px] leading-none font-black ${accentColorClass}`}>“</span>
              <p className={`${compact ? 'text-[13.5px]' : 'text-[16px]'} font-bold leading-snug tracking-tight w-full line-clamp-4 break-words ${isClientDark ? 'text-white' : 'text-[#1E1B4B]'}`}>
                {quoteText}
              </p>
              <div className={`mt-2.5 text-[11px] font-bold truncate max-w-full ${subtitleClass}`}>
                {clientAuthorText}
              </div>
            </div>
            <div className={`w-[36%] rounded-2xl p-3 shadow-sm flex flex-col justify-between ${cardBgClass}`}>
              <div className="flex items-center justify-between pb-1 border-b border-current border-opacity-20">
                <span className="text-[8.5px] font-black uppercase">Key Perspective</span>
                <span className="text-[10px]">💬</span>
              </div>
              <p className={`text-[8px] leading-tight my-1.5 ${subtitleClass}`}>
                Authoritative perspective and verified evaluation from key stakeholders.
              </p>
              <div className={`text-[7.5px] font-bold text-right ${accentColorClass}`}>Endorsed</div>
            </div>
          </div>
        );
      }

      return (
        <div className="relative z-10 w-full flex flex-col items-center text-center px-5 min-w-0">
          <span className={`text-[32px] leading-none font-black ${quoteMarkClass} mb-1`}>“</span>
          <h2 className={`${compact ? 'text-[14px]' : 'text-[16px]'} font-extrabold leading-[1.3] tracking-tight w-full max-w-[92%] line-clamp-4 break-words`}>
            {quoteText}
          </h2>
          <span className={`mt-2 text-[10px] font-bold tracking-wide uppercase ${tagClass} px-2.5 py-0.5 rounded-full max-w-[85%] truncate inline-block`}>
            {defaultAttribution}
          </span>
          {cleanAuthor && cleanRole && (
            <p className={`mt-1 text-[9.5px] font-medium w-full max-w-[85%] line-clamp-1 break-words ${subtitleClass}`}>
              {cleanRole}
            </p>
          )}
        </div>
      );
    }

    if (layout === 'process') {
      const steps = (slide.points && slide.points.length ? slide.points : ['Discover', 'Design', 'Deliver']).slice(0, 3);

      if (hasVisual) {
        return (
          <div className="relative z-10 w-full flex items-center justify-between gap-3">
            <div className="w-[54%] flex flex-col items-start min-w-0">
              {getCleanTag(slide.tag, 'PROCESS') && (
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold mb-1 ${tagClass}`}>
                  {getCleanTag(slide.tag, 'PROCESS')}
                </span>
              )}
              <h2 className={`${compact ? 'text-[13.5px]' : 'text-[16.5px]'} font-extrabold leading-tight tracking-tight whitespace-pre-line w-full line-clamp-2 break-words`}>
                {slide.title}
              </h2>
              {slide.subtitle && slide.subtitle !== slide.description && (
                <p className={`text-[9.5px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass}`}>
                  {slide.subtitle}
                </p>
              )}
              {slide.description ? (
                <p className={`text-[8.5px] leading-[1.3] mt-0.5 line-clamp-2 w-full break-words ${subtitleClass}`}>
                  {slide.description}
                </p>
              ) : slide.subtitle ? (
                <p className={`text-[8.5px] leading-[1.3] mt-0.5 line-clamp-2 w-full break-words ${subtitleClass}`}>
                  {slide.subtitle}
                </p>
              ) : null}
              <div className="w-full space-y-1 mt-1.5">
                {steps.map((step, i) => {
                  const data = parsePoint(step);
                  return (
                    <div key={i} className="flex items-start gap-2 min-w-0">
                      <div className={`w-4.5 h-4.5 rounded-full ${stepBadgeClass} text-[8.5px] font-bold flex items-center justify-center shrink-0 shadow-2xs mt-0.5`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[9px] font-bold truncate block leading-tight">
                          {data.title}
                        </span>
                        {data.detail && (
                          <span className={`text-[8px] leading-tight line-clamp-1 block break-words ${subtitleClass}`}>
                            {data.detail}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className={`w-[43%] ${compact ? 'h-[96px]' : 'h-[118px]'} shrink-0`}>
              <VisualArtwork
                visual={slide.visual}
                customImageUrl={slide.customImageUrl}
                imageUrl={slide.imageUrl}
                fallbackImageUrl={resolvedFallbackUrl}
                compact={compact}
              />
            </div>
          </div>
        );
      }

      // No image: 3 horizontal milestone cards across the slide
      return (
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            {getCleanTag(slide.tag, 'PROCESS') && (
              <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold mb-1 ${tagClass}`}>
                {getCleanTag(slide.tag, 'PROCESS')}
              </span>
            )}
            <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {(slide.title || '').replace(/\n/g, ' ')}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10px] font-bold leading-snug mt-0.5 w-full max-w-[92%] ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9px] leading-snug mt-0.5 w-full max-w-[92%] line-clamp-1 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {steps.map((step, i) => {
              const data = parsePoint(step);
              return (
                <div
                  key={i}
                  className={`rounded-xl p-2 border shadow-xs flex flex-col justify-between min-w-0 ${cardBgClass}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold ${cardBadgeClass}`}>
                      0{i + 1}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold leading-tight truncate">
                      {data.title}
                    </div>
                    <div className={`text-[8.5px] leading-snug line-clamp-2 mt-0.5 break-words ${subtitleClass}`}>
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
        <div className="relative z-10 w-full flex flex-col justify-center min-w-0">
          <div className="min-w-0">
            {getCleanTag(slide.tag, layout === 'three-column' ? 'PILLARS' : 'COMPARISON') && (
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1 ${tagClass}`}>
                {getCleanTag(slide.tag, layout === 'three-column' ? 'PILLARS' : 'COMPARISON')}
              </span>
            )}
            <h2 className={`${compact ? 'text-[16px]' : 'text-[19px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
              {(slide.title || '').replace(/\n/g, ' ')}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[10.5px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9.5px] leading-snug mt-1 w-full max-w-[92%] line-clamp-2 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9.5px] leading-snug mt-1 w-full max-w-[92%] line-clamp-2 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className={`grid ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-2.5 mt-2.5`}>
            {items.map((item, idx) => {
              const data = parsePoint(item);
              return (
                <div
                  key={idx}
                  className={`rounded-xl p-2.5 border shadow-xs flex flex-col justify-between ${cardBgClass}`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className={`w-4 h-4 rounded-full ${cardBadgeClass} text-[8px] font-bold flex items-center justify-center shrink-0`}>
                      ✓
                    </div>
                    <span className="text-[10.5px] font-bold truncate">{data.title}</span>
                  </div>
                  {/* <p className={`text-[9px] leading-relaxed line-clamp-2 ${subtitleClass}`}>
                    {data.detail || 'Operational framework and strategic execution factor.'}
                  </p> */}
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
            <div className="w-[53%] flex flex-col items-start min-w-0">
              {getCleanTag(slide.tag, 'HIGHLIGHTS') && (
                <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold mb-1.5 ${tagClass}`}>
                  {getCleanTag(slide.tag, 'HIGHLIGHTS')}
                </span>
              )}
              <h2 className={`${compact ? 'text-[15px]' : 'text-[18px]'} font-extrabold leading-tight tracking-tight w-full line-clamp-2 break-words`}>
                {(slide.title || '').replace(/\n/g, ' ')}
              </h2>
              {slide.subtitle && slide.subtitle !== slide.description && (
                <p className={`text-[10px] font-bold leading-snug mt-0.5 w-full ${slide.description ? 'line-clamp-1' : 'line-clamp-2'} break-words ${accentSubtitleClass}`}>
                  {slide.subtitle}
                </p>
              )}
              {slide.description ? (
                <p className={`text-[9.5px] leading-[1.35] mt-1 w-full line-clamp-2 break-words ${subtitleClass}`}>
                  {slide.description}
                </p>
              ) : slide.subtitle ? (
                <p className={`text-[9.5px] leading-[1.35] mt-1 w-full line-clamp-2 break-words ${subtitleClass}`}>
                  {slide.subtitle}
                </p>
              ) : null}
              <div className="w-full space-y-1.5 mt-2">
                {points.map((pt, i) => {
                  const data = parsePoint(pt);
                  return (
                    <div
                      key={i}
                      className={`rounded-lg px-2 py-1 text-[9px] font-semibold flex items-center gap-1.5 shadow-2xs border ${cardBgClass}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${bulletDotClass} shrink-0`} />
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
                fallbackImageUrl={resolvedFallbackUrl}
                compact={compact}
              />
            </div>
          </div>
        );
      }

      // No image: 50% left header + 47% right stacked cards
      return (
        <div className="relative z-10 w-full flex items-center justify-between gap-3">
          <div className="w-[50%] min-w-0">
            {getCleanTag(slide.tag, 'HIGHLIGHTS') && (
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-bold mb-1.5 ${tagClass}`}>
                {getCleanTag(slide.tag, 'HIGHLIGHTS')}
              </span>
            )}
            <h2 className={`${compact ? 'text-[16px]' : 'text-[19px]'} font-extrabold leading-[1.15] whitespace-pre-line w-full line-clamp-2 break-words`}>
              {slide.title}
            </h2>
            {slide.subtitle && slide.subtitle !== slide.description && (
              <p className={`text-[11px] font-bold leading-snug mt-1 w-full ${slide.description ? 'line-clamp-2' : 'line-clamp-2'} break-words ${accentSubtitleClass}`}>
                {slide.subtitle}
              </p>
            )}
            {slide.description ? (
              <p className={`text-[9.5px] leading-[1.4] mt-1 w-full line-clamp-3 break-words ${subtitleClass}`}>
                {slide.description}
              </p>
            ) : slide.subtitle ? (
              <p className={`text-[9.5px] leading-[1.4] mt-1 w-full line-clamp-3 break-words ${subtitleClass}`}>
                {slide.subtitle}
              </p>
            ) : null}
          </div>
          <div className="w-[47%] space-y-1.5">
            {points.map((pt, i) => {
              const data = parsePoint(pt);
              return (
                <div
                  key={i}
                  className={`rounded-xl px-2.5 py-1.5 text-[9px] font-semibold flex flex-col gap-0.5 shadow-2xs border ${cardBgClass}`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${bulletDotClass} shrink-0`} />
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
        <div className="w-[53%] flex flex-col items-start min-w-0">
          {getCleanTag(slide.tag, 'OVERVIEW') && (
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-1.5 ${tagClass}`}>
              {getCleanTag(slide.tag, 'OVERVIEW')}
            </span>
          )}
          <h2
            className={`${
              compact ? 'text-[17px]' : 'text-[20px]'
            } font-extrabold leading-[1.15] tracking-tight whitespace-pre-line w-full line-clamp-2 break-words`}
          >
            {slide.title}
          </h2>
          {slide.subtitle && slide.subtitle !== slide.description && (
            <p className={`text-[11px] font-bold leading-snug mt-1 w-full line-clamp-2 break-words ${accentSubtitleClass}`}>
              {slide.subtitle}
            </p>
          )}
          {slide.description ? (
            <p className={`text-[9.5px] leading-[1.4] mt-1 w-full line-clamp-3 break-words ${subtitleClass}`}>
              {slide.description}
            </p>
          ) : slide.subtitle ? (
            <p className={`text-[10px] leading-[1.4] mt-1 w-full line-clamp-3 break-words ${subtitleClass}`}>
              {slide.subtitle}
            </p>
          ) : null}
          {slide.points && slide.points.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {slide.points.slice(0, 2).map((pt, i) => {
                const data = parsePoint(pt);
                return (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[8.5px] font-semibold border ${pillChipClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${bulletDotClass}`} />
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
            fallbackImageUrl={resolvedFallbackUrl}
            compact={compact}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      style={stageInlineStyle}
      className={`relative w-full ${
        fullBleed
          ? 'h-full px-6 py-4 rounded-none border-0'
          : compact
          ? 'aspect-[16/8.6] px-4 py-3 rounded-2xl border'
          : 'aspect-[16/9.5] px-5 py-4 rounded-2xl border'
      } overflow-hidden flex items-center transition-all ${stageBgClass}`}
    >
      {/* ─── Default SlideFlow Ambient Glowing Circles (Active when template feature is NOT selected) ─── */}
      {!isTemplate && !isMinimal && !customBgHex && designMatch && (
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

      {/* ─── Template-Specific Decorative Elements (Active ONLY when template feature IS selected) ─── */}
      {isPitchDeck && (
        <>
          {/* Freesia Organic Fluid Wave Accents */}
          <svg
            className="pointer-events-none absolute -right-6 -top-6 w-48 h-48 opacity-75"
            viewBox="0 0 200 200"
            fill="none"
          >
            <path
              d="M50 0C100 45 130 15 170 70C210 125 180 180 200 200L200 0Z"
              fill={`url(#${gradId})`}
            />
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#F52572" />
                <stop offset="1" stopColor="#FA66BD" />
              </linearGradient>
            </defs>
          </svg>
          {/* Halftone / Stripe Pattern Overlay */}
          <div
            className="pointer-events-none absolute -left-2 -bottom-2 w-28 h-20 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, #F52572 0, #F52572 2px, transparent 2px, transparent 8px)',
            }}
          />
        </>
      )}

      {isCaseStudy && (
        <>
          {/* Clinical Case Study: Clean Ice Mint Accents */}
          <div className="pointer-events-none absolute right-4 top-3.5 flex items-center gap-1.5 opacity-60">
            <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
            <span className="w-8 h-1 rounded-full bg-[#90C4E1]" />
          </div>
          <div className="pointer-events-none absolute left-0 bottom-0 w-28 h-28 bg-gradient-to-tr from-[#90C4E1]/20 via-[#D4EFE1]/10 to-transparent rounded-tr-full" />
        </>
      )}

      {isClientReview && (
        <>
          {/* Client Review: Hand-drawn / Doodle Scrum Accents matching Client Review.pptx */}
          <div className="pointer-events-none absolute right-4 top-4 flex items-center gap-1.5 opacity-70">
            <span className="w-2 h-2 rounded-full border border-[#1E1B4B] bg-[#A694FF]" />
            <span className="w-2 h-2 rounded-full border border-[#1E1B4B] bg-white" />
            <span className="w-2 h-2 rounded-full border border-[#1E1B4B] bg-[#1E1B4B]" />
          </div>
          {/* Subtle Post-it doodle sticker in bottom-left */}
          <div className="pointer-events-none absolute left-3 bottom-2.5 opacity-60 flex items-center gap-1">
            <div className="w-4 h-4 bg-[#FEF08A] border border-[#1E1B4B]/40 rounded-xs -rotate-6 shadow-2xs" />
            <div className="w-4 h-4 bg-[#DDD6FE] border border-[#1E1B4B]/40 rounded-xs rotate-3 shadow-2xs" />
          </div>
        </>
      )}

      {renderBody()}
    </div>
  );
}


