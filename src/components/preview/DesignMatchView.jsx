import { useEffect, useRef, useState } from 'react';
import {
  CheckIcon,
  ChevronRightIcon,
} from '../Icons';
import SubScreenHeader from './SubScreenHeader';
import SlideCanvas from './SlideCanvas';
import {
  hexToHsv,
  hsvToHex,
  isHexColorDark,
  isPresetTemplateDeck,
  mergeAvailableColors,
  mergeAvailableFonts,
  normalizeFontName,
  normalizeHexColor,
} from '../../utils/exportSlideHelpers';

const FONT_CATEGORIES = ['All', 'Sans', 'Display', 'Serif', 'Mono'];

function clampRatio(val) {
  return Math.max(0, Math.min(1, val));
}

export default function DesignMatchView({
  uiMode,
  slide,
  slidesCount = 1,
  slideIndex = 0,
  theme,
  designMatchEnabled,
  figmaColors = [],
  figmaFonts = [],
  onApplyDesignMatch,
  onBack,
}) {
  const isTemplateSlide = isPresetTemplateDeck(slide ? [slide] : []);
  const allColors = mergeAvailableColors(figmaColors);
  const allFonts = mergeAvailableFonts(figmaFonts);
  const currentSlideBg = isTemplateSlide ? '' : normalizeHexColor(slide?.backgroundColor);
  const currentSlideFont = isTemplateSlide ? '' : normalizeFontName(slide?.fontFamily);

  const [useFigmaStyles, setUseFigmaStyles] = useState(
    isTemplateSlide ? false : designMatchEnabled
  );
  const [selectedBgColor, setSelectedBgColor] = useState(currentSlideBg);
  const [selectedFont, setSelectedFont] = useState(currentSlideFont);
  const [fontCategory, setFontCategory] = useState('All');
  const [expandedRow, setExpandedRow] = useState(isTemplateSlide ? null : 'colors');
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(currentSlideBg || '#8B5CF6'));
  const [hexInput, setHexInput] = useState(currentSlideBg || '#8B5CF6');

  const draggingModeRef = useRef(null);

  useEffect(() => {
    const nextBg = isTemplateSlide ? '' : normalizeHexColor(slide?.backgroundColor);
    const nextFont = isTemplateSlide ? '' : normalizeFontName(slide?.fontFamily);
    setSelectedBgColor(nextBg);
    setSelectedFont(nextFont);
    const seedHex = nextBg || '#8B5CF6';
    setHsv(hexToHsv(seedHex));
    setHexInput(seedHex);
  }, [slide?.id, slide?.backgroundColor, slide?.fontFamily, isTemplateSlide]);

  const toggleRow = (id) => {
    if (isTemplateSlide) return;
    setExpandedRow((prev) => (prev === id ? null : id));
  };

  const applyDraftColor = (hex, syncHsv = true) => {
    if (isTemplateSlide) return;
    const nextHex = normalizeHexColor(hex);
    setSelectedBgColor(nextHex);
    if (nextHex) {
      setHexInput(nextHex);
      if (syncHsv) {
        setHsv(hexToHsv(nextHex));
      }
    }
    if (!useFigmaStyles) {
      setUseFigmaStyles(true);
    }
  };

  const applyDraftFont = (fontName) => {
    if (isTemplateSlide) return;
    const nextFont = normalizeFontName(fontName);
    setSelectedFont(nextFont);
    if (!useFigmaStyles) {
      setUseFigmaStyles(true);
    }
  };

  const updateSvFromPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nextS = clampRatio((e.clientX - rect.left) / rect.width) * 100;
    const nextV = (1 - clampRatio((e.clientY - rect.top) / rect.height)) * 100;
    const nextHsv = { h: hsv.h, s: nextS, v: nextV };
    setHsv(nextHsv);
    applyDraftColor(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v), false);
  };

  const updateHueFromPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const nextH = clampRatio((e.clientX - rect.left) / rect.width) * 360;
    const nextHsv = { ...hsv, h: nextH };
    setHsv(nextHsv);
    applyDraftColor(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v), false);
  };

  const handleHexInputChange = (e) => {
    const raw = e.target.value;
    setHexInput(raw);
    const norm = normalizeHexColor(raw);
    if (norm) {
      applyDraftColor(norm, true);
    }
  };

  const handleApply = () => {
    if (isTemplateSlide) return;
    onApplyDesignMatch({
      enabled: useFigmaStyles,
      backgroundColor: useFigmaStyles ? selectedBgColor : '',
      fontFamily: useFigmaStyles ? selectedFont : '',
    });
    onBack();
  };

  const isDefaultDark = theme === 'dark' || (theme === 'auto' && uiMode === 'dark');
  const isMinimalTheme = theme === 'minimal';
  const defaultSwatchBg = isMinimalTheme
    ? '#FCFBF9'
    : isDefaultDark
    ? useFigmaStyles
      ? 'linear-gradient(135deg, #19123E 0%, #251A5C 50%, #4C1D95 100%)'
      : 'linear-gradient(135deg, #141126 0%, #231D3B 100%)'
    : useFigmaStyles
    ? 'linear-gradient(135deg, #FAF9FF 0%, #F7F4FF 50%, #EDE9FE 100%)'
    : 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)';
  const defaultCheckLight = isDefaultDark && !isMinimalTheme;

  const activeColorMeta = allColors.find((c) => c.hex === selectedBgColor);
  const activeColorLabel = !selectedBgColor
    ? 'Default'
    : activeColorMeta?.name && activeColorMeta.name !== selectedBgColor
    ? activeColorMeta.name
    : selectedBgColor;

  const activeFontMeta = allFonts.find(
    (f) => f.name.toLowerCase() === selectedFont.toLowerCase()
  );
  const activeFontLabel = !selectedFont ? 'Default' : activeFontMeta?.name || selectedFont;

  const visibleFonts =
    fontCategory === 'All'
      ? allFonts
      : allFonts.filter((f) => f.category === fontCategory);

  const previewSlide = slide
    ? {
        ...slide,
        backgroundColor: isTemplateSlide || !useFigmaStyles ? '' : selectedBgColor,
        fontFamily: isTemplateSlide || !useFigmaStyles ? '' : selectedFont,
      }
    : slide;
  const isCustomHexActive = Boolean(selectedBgColor && !activeColorMeta);

  const hasColorChange = Boolean(selectedBgColor || currentSlideBg);
  const hasFontChange = Boolean(selectedFont || currentSlideFont);
  const applySummaryLabel =
    selectedBgColor && selectedFont
      ? `${activeColorLabel} & ${activeFontLabel}`
      : selectedBgColor
      ? `${activeColorLabel} background`
      : selectedFont
      ? `${activeFontLabel} font`
      : 'Default design';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <SubScreenHeader title="Design Match" onBack={onBack} />

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pt-2.5 pb-4 space-y-4">
        <p className="text-[12.5px] text-[var(--sf-text-muted)] leading-snug">
          {isTemplateSlide
            ? 'Design Match is disabled for preset template presentations (Product Pitch, Case Study, Client Review).'
            : 'Choose a background color or typography style to preview on this slide, then click Apply Design Match to update all slides.'}
        </p>

        {/* Live Slide Preview */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--sf-text-muted)] px-0.5">
            <span className="shrink-0">
              Previewing Slide {slideIndex + 1}
              {slidesCount > 1 ? ` of ${slidesCount}` : ''}
            </span>
            {!isTemplateSlide && useFigmaStyles && (
              <span className="inline-flex items-center gap-1.5 text-[var(--sf-accent-text)] min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                  style={{ background: selectedBgColor || defaultSwatchBg }}
                />
                <span className="truncate max-w-[175px]">
                  {selectedFont ? `${activeColorLabel} • ${activeFontLabel}` : activeColorLabel}
                </span>
              </span>
            )}
          </div>
          <SlideCanvas
            slide={previewSlide}
            theme={theme}
            uiMode={uiMode}
            compact
            designMatch={isTemplateSlide ? false : useFigmaStyles}
          />
        </div>

        {/* Use Figma Styles Toggle */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-[14px] font-bold text-[var(--sf-text)]">Use Figma Styles</span>
          <button
            type="button"
            role="switch"
            aria-checked={isTemplateSlide ? false : useFigmaStyles}
            disabled={isTemplateSlide}
            onClick={() => !isTemplateSlide && setUseFigmaStyles((v) => !v)}
            className={`relative w-12 h-7 rounded-full transition-all ${
              isTemplateSlide
                ? 'bg-[var(--sf-switch-off)] opacity-50 cursor-not-allowed'
                : useFigmaStyles
                ? 'bg-[var(--sf-accent)] shadow-[0_0_12px_rgba(139,92,246,0.4)] cursor-pointer'
                : 'bg-[var(--sf-switch-off)] cursor-pointer'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                !isTemplateSlide && useFigmaStyles ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Colors & Typography Expandable Dropdown Rows */}
        <div className="space-y-2.5">
          {/* Colors */}
          <div
            className={`rounded-2xl border bg-[var(--sf-surface)] overflow-hidden transition-all duration-150 ${
              expandedRow === 'colors'
                ? 'border-[var(--sf-accent)] ring-2 ring-[#8B5CF6]/15'
                : 'border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
            } ${isTemplateSlide ? 'opacity-50' : ''}`}
          >
            <button
              type="button"
              disabled={isTemplateSlide}
              aria-expanded={expandedRow === 'colors'}
              onClick={() => toggleRow('colors')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors ${
                isTemplateSlide
                  ? 'cursor-not-allowed'
                  : expandedRow === 'colors'
                  ? 'bg-[var(--sf-surface-active)] cursor-pointer'
                  : 'hover:bg-[var(--sf-surface-hover)] cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] flex items-center justify-center shrink-0">
                  <span
                    className="w-4 h-4 rounded-[5px] border border-black/15 shadow-2xs"
                    style={{ background: selectedBgColor || defaultSwatchBg }}
                  />
                </div>
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-[13.5px] font-bold text-[var(--sf-text)]">Colors</span>
                  <span className="text-[12px] text-[var(--sf-text-muted)] truncate">
                    ({allColors.length + 1} colors)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!isTemplateSlide && (
                  <span className="text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-[var(--sf-surface-2)] border border-[var(--sf-border)] text-[var(--sf-text-2)]">
                    {selectedBgColor || 'Default'}
                  </span>
                )}
                <ChevronRightIcon
                  className={`w-4 h-4 transition-transform duration-200 ${
                    expandedRow === 'colors'
                      ? 'rotate-90 text-[var(--sf-accent-text)]'
                      : 'text-[var(--sf-text-faint)]'
                  }`}
                />
              </div>
            </button>

            {expandedRow === 'colors' && !isTemplateSlide && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[var(--sf-border-subtle)] space-y-2.5 dropdown-pop-down">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--sf-text-muted)] truncate">
                    Select background color to preview
                  </span>
                  <button
                    type="button"
                    aria-expanded={showCustomPicker}
                    onClick={() => setShowCustomPicker((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10.5px] font-semibold transition-all cursor-pointer shrink-0 ${
                      showCustomPicker || isCustomHexActive
                        ? 'bg-[var(--sf-accent-soft)] border-[var(--sf-accent)] text-[var(--sf-accent-text)]'
                        : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] text-[var(--sf-text-2)] hover:border-[var(--sf-border-hover)]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                      style={{
                        background:
                          'conic-gradient(from 0deg, #F43F5E, #F59E0B, #10B981, #3B82F6, #8B5CF6, #F43F5E)',
                      }}
                    />
                    <span>{showCustomPicker ? 'Hide Custom' : 'Custom'}</span>
                  </button>
                </div>

                {/* In-Panel Custom Color Picker */}
                {showCustomPicker && (
                  <div className="p-2.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] space-y-2.5">
                    <div
                      role="slider"
                      aria-label="Color saturation and brightness"
                      aria-valuetext={selectedBgColor || '#8B5CF6'}
                      onPointerDown={(e) => {
                        draggingModeRef.current = 'sv';
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        updateSvFromPointer(e);
                      }}
                      onPointerMove={(e) => {
                        if (draggingModeRef.current === 'sv') {
                          updateSvFromPointer(e);
                        }
                      }}
                      onPointerUp={(e) => {
                        if (draggingModeRef.current === 'sv') {
                          draggingModeRef.current = null;
                          e.currentTarget.releasePointerCapture?.(e.pointerId);
                        }
                      }}
                      onPointerCancel={() => {
                        draggingModeRef.current = null;
                      }}
                      className="relative w-full h-24 rounded-lg overflow-hidden cursor-crosshair select-none touch-none border border-white/10"
                      style={{ backgroundColor: `hsl(${Math.round(hsv.h)}, 100%, 50%)` }}
                    >
                      <div
                        className="absolute inset-0"
                        style={{ background: 'linear-gradient(to right, #FFFFFF, transparent)' }}
                      />
                      <div
                        className="absolute inset-0"
                        style={{ background: 'linear-gradient(to top, #000000, transparent)' }}
                      />
                      <div
                        className="pointer-events-none absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
                        style={{
                          left: `${Math.round(hsv.s)}%`,
                          top: `${Math.round(100 - hsv.v)}%`,
                          backgroundColor: hsvToHex(hsv.h, hsv.s, hsv.v),
                        }}
                      />
                    </div>

                    <div
                      role="slider"
                      aria-label="Color hue"
                      aria-valuemin={0}
                      aria-valuemax={360}
                      aria-valuenow={Math.round(hsv.h)}
                      onPointerDown={(e) => {
                        draggingModeRef.current = 'hue';
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        updateHueFromPointer(e);
                      }}
                      onPointerMove={(e) => {
                        if (draggingModeRef.current === 'hue') {
                          updateHueFromPointer(e);
                        }
                      }}
                      onPointerUp={(e) => {
                        if (draggingModeRef.current === 'hue') {
                          draggingModeRef.current = null;
                          e.currentTarget.releasePointerCapture?.(e.pointerId);
                        }
                      }}
                      onPointerCancel={() => {
                        draggingModeRef.current = null;
                      }}
                      className="relative w-full h-3 rounded-full cursor-pointer select-none touch-none border border-white/15"
                      style={{
                        background:
                          'linear-gradient(to right, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF, #FF0000)',
                      }}
                    >
                      <div
                        className="pointer-events-none absolute top-1/2 w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
                        style={{
                          left: `${Math.round((hsv.h / 360) * 100)}%`,
                          backgroundColor: `hsl(${Math.round(hsv.h)}, 100%, 50%)`,
                        }}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className="w-7 h-7 rounded-lg border border-black/20 shrink-0 shadow-2xs"
                        style={{ backgroundColor: selectedBgColor || hsvToHex(hsv.h, hsv.s, hsv.v) }}
                      />
                      <input
                        type="text"
                        aria-label="Custom background color hex"
                        maxLength={7}
                        value={hexInput}
                        onChange={handleHexInputChange}
                        placeholder="#19123E"
                        className="flex-1 min-w-0 h-7 px-2.5 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface)] text-[11.5px] font-mono font-semibold text-[var(--sf-text)] focus:border-[var(--sf-accent)] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5 max-h-[196px] overflow-y-auto custom-scrollbar pr-1.5">
                  <button
                    type="button"
                    aria-pressed={selectedBgColor === ''}
                    title="Default SlideFlow design"
                    onClick={() => applyDraftColor('')}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                      selectedBgColor === ''
                        ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] ring-1 ring-[#8B5CF6]/40'
                        : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/20 shrink-0 flex items-center justify-center shadow-2xs"
                      style={{ background: defaultSwatchBg }}
                    >
                      {selectedBgColor === '' && (
                        <CheckIcon
                          className={`w-2.5 h-2.5 ${defaultCheckLight ? 'text-white' : 'text-[#111827]'}`}
                        />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10.5px] font-semibold text-[var(--sf-text-2)] truncate leading-tight">
                        Default
                      </div>
                      <div className="text-[9px] text-[var(--sf-text-faint)] leading-tight truncate">
                        Theme
                      </div>
                    </div>
                  </button>

                  {allColors.map((c) => {
                    const isSelected = selectedBgColor === c.hex;
                    const checkLight = isHexColorDark(c.hex);
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        aria-pressed={isSelected}
                        title={`${c.name} (${c.hex})`}
                        onClick={() => applyDraftColor(c.hex)}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                          isSelected
                            ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] ring-1 ring-[#8B5CF6]/40'
                            : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-black/20 shrink-0 flex items-center justify-center shadow-2xs"
                          style={{ backgroundColor: c.hex }}
                        >
                          {isSelected && (
                            <CheckIcon
                              className={`w-2.5 h-2.5 ${checkLight ? 'text-white' : 'text-[#111827]'}`}
                            />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10.5px] font-semibold text-[var(--sf-text-2)] truncate leading-tight">
                            {c.name}
                          </div>
                          <div className="text-[9px] font-mono text-[var(--sf-text-faint)] leading-tight">
                            {c.source === 'figma' ? 'Figma' : c.hex}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Typography */}
          <div
            className={`rounded-2xl border bg-[var(--sf-surface)] overflow-hidden transition-all duration-150 ${
              expandedRow === 'typography'
                ? 'border-[var(--sf-accent)] ring-2 ring-[#8B5CF6]/15'
                : 'border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
            } ${isTemplateSlide ? 'opacity-50' : ''}`}
          >
            <button
              type="button"
              disabled={isTemplateSlide}
              aria-expanded={expandedRow === 'typography'}
              onClick={() => toggleRow('typography')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors ${
                isTemplateSlide
                  ? 'cursor-not-allowed'
                  : expandedRow === 'typography'
                  ? 'bg-[var(--sf-surface-active)] cursor-pointer'
                  : 'hover:bg-[var(--sf-surface-hover)] cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  style={{ fontFamily: activeFontMeta?.cssFamily }}
                  className="w-7 h-7 rounded-lg bg-[var(--sf-surface-2)] border border-[var(--sf-border)] flex items-center justify-center text-[13px] font-bold text-[var(--sf-accent-text)] shrink-0"
                >
                  Aa
                </div>
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-[13.5px] font-bold text-[var(--sf-text)]">Typography</span>
                  <span className="text-[12px] text-[var(--sf-text-muted)] truncate">
                    ({allFonts.length + 1} fonts)
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!isTemplateSlide && (
                  <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md bg-[var(--sf-surface-2)] border border-[var(--sf-border)] text-[var(--sf-text-2)] max-w-[96px] truncate">
                    {activeFontLabel}
                  </span>
                )}
                <ChevronRightIcon
                  className={`w-4 h-4 transition-transform duration-200 ${
                    expandedRow === 'typography' ? 'rotate-90 text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-faint)]'
                  }`}
                />
              </div>
            </button>

            {expandedRow === 'typography' && !isTemplateSlide && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[var(--sf-border-subtle)] space-y-2.5 dropdown-pop-down">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--sf-text-muted)] truncate">
                    Select font family to preview
                  </span>
                </div>

                {/* Font Category Filter Pills */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {FONT_CATEGORIES.map((cat) => {
                    const isCatActive = fontCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFontCategory(cat)}
                        className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition-all cursor-pointer shrink-0 ${
                          isCatActive
                            ? 'bg-[var(--sf-accent-soft)] border-[var(--sf-accent)] text-[var(--sf-accent-text)]'
                            : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] text-[var(--sf-text-muted)] hover:border-[var(--sf-border-hover)] hover:text-[var(--sf-text-2)]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                {/* Font Selection List */}
                <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto custom-scrollbar pr-1.5">
                  {fontCategory === 'All' && (
                    <button
                      type="button"
                      aria-pressed={selectedFont === ''}
                      title="Default SlideFlow font (Plus Jakarta Sans)"
                      onClick={() => applyDraftFont('')}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                        selectedFont === ''
                          ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] ring-1 ring-[#8B5CF6]/40'
                          : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                      }`}
                    >
                      <span
                        style={{
                          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                        }}
                        className="w-7 h-7 rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[12px] font-extrabold text-[var(--sf-text)] shrink-0"
                      >
                        Aa
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-[var(--sf-text)] truncate">
                            Default
                          </span>
                          {selectedFont === '' && (
                            <CheckIcon className="w-3 h-3 text-[var(--sf-accent-text)] shrink-0" />
                          )}
                        </div>
                        <div className="text-[9.5px] text-[var(--sf-text-faint)] truncate">
                          Plus Jakarta Sans
                        </div>
                      </div>
                    </button>
                  )}

                  {visibleFonts.map((f) => {
                    const isSelected = selectedFont.toLowerCase() === f.name.toLowerCase();
                    return (
                      <button
                        key={f.name}
                        type="button"
                        aria-pressed={isSelected}
                        title={`${f.name} — ${f.description}`}
                        onClick={() => applyDraftFont(f.name)}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                          isSelected
                            ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] ring-1 ring-[#8B5CF6]/40'
                            : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                        }`}
                      >
                        <span
                          style={{ fontFamily: f.cssFamily }}
                          className="w-7 h-7 rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[12px] font-extrabold text-[var(--sf-text)] shrink-0"
                        >
                          Aa
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              style={{ fontFamily: f.cssFamily }}
                              className="text-[11px] font-bold text-[var(--sf-text)] truncate"
                            >
                              {f.name}
                            </span>
                            {isSelected && (
                              <CheckIcon className="w-3 h-3 text-[var(--sf-accent-text)] shrink-0" />
                            )}
                          </div>
                          <div className="text-[9.5px] text-[var(--sf-text-faint)] truncate">
                            {f.source === 'figma' ? `Figma • ${f.category}` : `${f.category} • ${f.description}`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Primary CTA */}
      <div className="shrink-0 px-4 pt-2.5 pb-4 bg-[var(--sf-bg)] border-t border-[var(--sf-border-subtle)] transition-colors space-y-1.5">
        {!isTemplateSlide && slidesCount > 1 && useFigmaStyles && (hasColorChange || hasFontChange) && (
          <p className="text-[11px] text-center text-[var(--sf-text-muted)] leading-tight truncate">
            Applies <span className="font-semibold text-[var(--sf-text-2)]">{applySummaryLabel}</span> to all {slidesCount} slides
          </p>
        )}
        <button
          type="button"
          disabled={isTemplateSlide}
          onClick={handleApply}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 transition-all cursor-pointer"
        >
          <CheckIcon className="w-4 h-4" />
          <span>Apply Design Match</span>
        </button>
      </div>
    </div>
  );
}
