import { useState } from 'react';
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
import { downloadAsPptx } from '../utils/exportPptx';
import { downloadAsPdf } from '../utils/exportPdf';
import { downloadAsPng } from '../utils/exportPng';
import { degradeSlideLayoutIfImageFails, fetchProxyImageBytes } from '../utils/imageDegradation';
import {
  DEFAULT_SLIDE_IMAGE,
  ensureFigmaCompatibleImageBytes,
  getCuratedSlidePhoto,
  isPresetTemplateDeck,
  shouldSlideUseCuratedVisual,
} from '../utils/exportSlideHelpers';
import SlideCanvas from './preview/SlideCanvas';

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
  uiMode,
  slides,
  theme,
  designMatch = true,
  slideLayout = 'auto',
  presentationType,
  selectedExport,
  onSelectExport,
}) {
  const isLight = uiMode === 'light';
  const isTemplateDeck = isPresetTemplateDeck(slides);
  const effectiveDesignMatch = isTemplateDeck ? false : designMatch;
  const coverSlide = slides[0] || {
    tag: 'Product Pitch',
    title: 'Design Tool\nfor Faster UX',
  };

  const [exportState, setExportState] = useState('idle'); // 'idle' | 'loading' | 'done' | 'error'
  const [exportError, setExportError] = useState(null);

  const handleExport = async () => {
    if (exportState === 'loading') return;
    setExportError(null);
    setExportState('loading');

    try {
      if (selectedExport === 'figma') {
        // Pre-fetch and transcode visuals (including WebP -> PNG/JPEG) since figma.createImage supports PNG/JPEG/GIF only
        const resolveUrlToBytes = async (url) => {
          try {
            const rawBytes = await fetchProxyImageBytes(url, 4500);
            const safeBytes = await ensureFigmaCompatibleImageBytes(rawBytes);
            return safeBytes && safeBytes.byteLength > 0 ? Array.from(safeBytes) : null;
          } catch (err) {
            console.warn('[FigmaExport] Image fetch/transcode failed:', err.message);
            return null;
          }
        };

        const processedSlides = await Promise.all(
          slides.map(async (rawSlide) => {
            const isPresetVectorOnly = Boolean(
              rawSlide.visualReplaced &&
                !rawSlide.customImageUrl &&
                !rawSlide.imageUrl &&
                !rawSlide.fallbackImageUrl
            );

            const candidateUrls = Array.from(
              new Set(
                [
                  rawSlide.customImageUrl,
                  rawSlide.imageUrl,
                  rawSlide.fallbackImageUrl,
                ]
                  .filter((u) => typeof u === 'string' && u.trim())
                  .map((u) => u.trim())
              )
            );

            const hadExplicitUrl = candidateUrls.length > 0;
            const allowOfflineFallback =
              !isPresetVectorOnly && (hadExplicitUrl || shouldSlideUseCuratedVisual(rawSlide));

            if (!hadExplicitUrl && !rawSlide.imageBytes && !allowOfflineFallback) {
              return rawSlide;
            }

            for (const url of candidateUrls) {
              const imageBytes = await resolveUrlToBytes(url);
              if (imageBytes) {
                return { ...rawSlide, imageBytes };
              }
            }

            if (rawSlide.imageBytes && !rawSlide.customImageUrl) {
              const existingSafe = await ensureFigmaCompatibleImageBytes(rawSlide.imageBytes);
              if (existingSafe && existingSafe.byteLength > 0) {
                return {
                  ...rawSlide,
                  imageBytes: Array.from(existingSafe),
                };
              }
            }

            if (allowOfflineFallback) {
              const fallbackUrls = Array.from(
                new Set(
                  [
                    getCuratedSlidePhoto(
                      rawSlide.imagePrompt || rawSlide.title || String(rawSlide.id || '1')
                    ),
                    DEFAULT_SLIDE_IMAGE,
                  ].filter((u) => typeof u === 'string' && u.trim())
                )
              );
              for (const url of fallbackUrls) {
                const imageBytes = await resolveUrlToBytes(url);
                if (imageBytes) {
                  return { ...rawSlide, imageBytes };
                }
              }
            }

            if (hadExplicitUrl) {
              return degradeSlideLayoutIfImageFails(rawSlide);
            }
            return { ...rawSlide, imageBytes: null };
          })
        );

        const mappedLayout =
          slideLayout === 'Two Screens'
            ? 'two'
            : slideLayout === 'Grid (4)'
            ? 'grid'
            : 'single';

        parent.postMessage(
          {
            pluginMessage: {
              type: 'generate-presentation',
              slides: processedSlides,
              theme,
              uiMode,
              designMatch: effectiveDesignMatch,
              presentationType,
              layout: mappedLayout,
            },
          },
          '*'
        );
        setExportState('done');
        setTimeout(() => setExportState('idle'), 2500);
        return;
      }

      if (selectedExport === 'pptx') {
        await downloadAsPptx(slides, theme || 'auto', presentationType || 'pitch', {
          uiMode,
          designMatch: effectiveDesignMatch,
        });
        setExportState('done');
        setTimeout(() => setExportState('idle'), 2500);
        return;
      }

      if (selectedExport === 'pdf') {
        await downloadAsPdf(slides, theme || 'auto', presentationType || 'pitch', {
          uiMode,
          designMatch: effectiveDesignMatch,
        });
        setExportState('done');
        setTimeout(() => setExportState('idle'), 2500);
        return;
      }

      if (selectedExport === 'png') {
        await downloadAsPng(slides, theme || 'auto', {
          uiMode,
          designMatch: effectiveDesignMatch,
          presentationType: presentationType || 'pitch',
        });
        setExportState('done');
        setTimeout(() => setExportState('idle'), 2500);
        return;
      }

      throw new Error(`Unsupported export format: ${selectedExport}`);
    } catch (err) {
      setExportError(err.message || 'Export failed. Please try again.');
      setExportState('error');
      setTimeout(() => setExportState('idle'), 4000);
    }
  };

  const exportLabel = {
    figma: 'Insert into Figma',
    pptx: 'Download PPTX',
    pdf: 'Download PDF',
    png: 'Export Images',
  }[selectedExport] || 'Export';

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pt-3 pb-4 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        {/* Heading */}
        <div>
          <h1 className="text-[19px] font-extrabold tracking-tight text-[var(--sf-text)] leading-tight">
            Export Presentation
          </h1>
          <p className="text-[12.5px] text-[var(--sf-text-muted)] mt-0.5">
            Choose how you want to use your presentation.
          </p>
        </div>

        {/* Stacked Slide Deck Fan Preview */}
        <div className="relative py-2 flex items-center justify-center">
          {!isLight && (
            <div className="pointer-events-none absolute inset-x-10 top-6 bottom-4 rounded-full bg-[#7C3AED]/20 blur-2xl" />
          )}
          <div className="pointer-events-none absolute right-2 top-0 text-[var(--sf-accent-text)]">
            <SparklesIcon className="w-6 h-6" />
          </div>

          <div className="relative w-full max-w-[348px] h-[168px] flex items-center justify-center">
            <div
              className={`absolute inset-x-0 top-5 bottom-4 rounded-2xl border ${
                isLight ? 'bg-[#F4F0FF] border-[#E9E2FE]' : 'bg-[#1A1338] border-[#31255E]'
              }`}
            />
            <div
              className={`absolute inset-x-3 top-2.5 bottom-2 rounded-2xl border ${
                isLight ? 'bg-[#EDE7FE] border-[#DDD6FE]' : 'bg-[#231A4B] border-[#453482]'
              }`}
            />

            {/* Live First-Slide Preview Matching Theme & Template */}
            <div className="relative z-10 w-[86%] shadow-[0_12px_28px_rgba(0,0,0,0.28)] rounded-2xl overflow-hidden">
              <SlideCanvas
                slide={coverSlide}
                theme={theme}
                uiMode={uiMode}
                compact
                designMatch={effectiveDesignMatch}
              />

              <div
                className={`absolute right-2.5 bottom-2 z-20 px-2.5 py-1 rounded-full border shadow-sm flex items-center gap-1.5 ${
                  isLight ? 'bg-white/95 border-[#EDE9FE]' : 'bg-[#130E29]/90 border-[#8B5CF6]/45'
                }`}
              >
                <LayersIcon className={`w-3.5 h-3.5 ${isLight ? 'text-[#374151]' : 'text-[#C4B5FD]'}`} />
                <span className={`text-[11px] font-bold ${isLight ? 'text-[#111827]' : 'text-[#F5F3FF]'}`}>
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
                style={isSelected ? { boxShadow: 'var(--sf-shadow-active)' } : undefined}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] border-[1.5px]'
                    : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)] hover:bg-[var(--sf-surface-hover)]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[var(--sf-surface-2)] border border-[var(--sf-border)] flex items-center justify-center shrink-0">
                    <Icon className={opt.iconClass} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-[var(--sf-text)] leading-tight">{opt.title}</div>
                    <div className="text-[12px] text-[var(--sf-text-muted)] mt-0.5 truncate">{opt.subtitle}</div>
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    isSelected
                      ? 'bg-[var(--sf-accent)] text-white'
                      : 'border-[1.5px] border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)]'
                  }`}
                >
                  {isSelected && <CheckIcon className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom section: error + feature strip + CTA */}
      <div className="space-y-3">
        {exportState === 'error' && exportError && (
          <div className="px-3 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-[11.5px] font-medium leading-snug">
            ⚠ {exportError}
          </div>
        )}

        <div
          style={{
            background: 'linear-gradient(135deg, var(--sf-feature-from), var(--sf-feature-to))',
            borderColor: 'var(--sf-feature-border)',
          }}
          className="rounded-2xl border px-3 py-3.5 grid grid-cols-3 gap-2 text-center"
        >
          <div className="flex flex-col items-center">
            <BoltIcon className="w-5 h-5 text-[var(--sf-accent-text)] mb-1.5" />
            <div className="text-[11.5px] font-bold text-[var(--sf-text)] leading-tight">Editable Slides</div>
            <div className="text-[10.5px] text-[var(--sf-text-muted)] leading-tight mt-0.5">Fully customizable</div>
          </div>
          <div className={`flex flex-col items-center ${isTemplateDeck ? 'opacity-50' : ''}`}>
            <LayersIcon className="w-5 h-5 text-[var(--sf-accent-text)] mb-1.5" />
            <div className="text-[11.5px] font-bold text-[var(--sf-text)] leading-tight">
              {isTemplateDeck ? 'Template Styled' : 'Design Matched'}
            </div>
            <div className="text-[10.5px] text-[var(--sf-text-muted)] leading-tight mt-0.5">
              {isTemplateDeck ? 'Disabled for templates' : 'Uses your Figma styles'}
            </div>
          </div>
          <div className="flex flex-col items-center">
            <SparklesIcon className="w-5 h-5 text-[var(--sf-accent-text)] mb-1.5" />
            <div className="text-[11.5px] font-bold text-[var(--sf-text)] leading-tight">Multi-Format</div>
            <div className="text-[10.5px] text-[var(--sf-text-muted)] leading-tight mt-0.5">PPT, PDF &amp; PNG</div>
          </div>
        </div>

        {/* Primary Export CTA */}
        <button
          type="button"
          onClick={handleExport}
          disabled={exportState === 'loading'}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 active:scale-[0.99] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          {exportState === 'loading' && (
            <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
          )}
          {exportState === 'done' && <CheckIcon className="w-5 h-5" />}
          {(exportState === 'idle' || exportState === 'error') && <SparklesIcon className="w-5 h-5" />}
          <span>
            {exportState === 'loading' ? 'Exporting...' : exportState === 'done' ? 'Done!' : exportLabel}
          </span>
        </button>
      </div>
    </div>
  );
}
