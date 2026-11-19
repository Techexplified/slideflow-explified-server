import { useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  DocumentIcon,
  FigmaMonoIcon,
  GridIcon,
  ImageIcon,
  LayersIcon,
  LayoutIcon,
  SlidersIcon,
  SmartContentIcon,
  SparklesIcon,
} from './Icons';
import CustomSelect from './CustomSelect';
import { EXAMPLE_PROMPTS } from '../data/mockSlides';

const INPUT_SOURCES = [
  { id: 'prompt', label: 'Prompt', icon: SparklesIcon },
  { id: 'frames', label: 'Figma Frames', icon: FigmaMonoIcon },
  { id: 'document', label: 'Document', icon: DocumentIcon },
  { id: 'template', label: 'Template', icon: GridIcon },
];

const TEMPLATES = [
  { id: 'pitch', name: 'Product Pitch', desc: 'Problem, solution & roadmap' },
  { id: 'case', name: 'Case Study', desc: 'Research, UX process & impact' },
  { id: 'client', name: 'Client Review', desc: 'Sprint work & feedback' },
  { id: 'custom', name: 'Custom Deck', desc: 'Flexible narrative structure' },
];

const SLIDE_COUNT_OPTIONS = [
  {
    value: 4,
    label: '4 Slides',
    description: 'Quick summary',
    icon: <span className="text-[11px] font-extrabold">4</span>,
  },
  {
    value: 6,
    label: '6 Slides',
    description: 'Short pitch',
    icon: <span className="text-[11px] font-extrabold">6</span>,
  },
  {
    value: 8,
    label: '8 Slides',
    description: 'Balanced deck',
    icon: <span className="text-[11px] font-extrabold">8</span>,
  },
  {
    value: 10,
    label: '10 Slides',
    description: 'Full overview',
    icon: <span className="text-[11px] font-extrabold">10</span>,
  },
  {
    value: 12,
    label: '12 Slides',
    description: 'Complete story',
    badge: 'Best',
    icon: <span className="text-[11px] font-extrabold">12</span>,
  },
  {
    value: 15,
    label: '15 Slides',
    description: 'Deep dive',
    icon: <span className="text-[11px] font-extrabold">15</span>,
  },
];

const SLIDE_LAYOUT_OPTIONS = [
  {
    value: 'Modern',
    label: 'Modern',
    description: 'Auto-balanced mix',
    icon: <LayoutIcon className="w-4 h-4" />,
  },
  {
    value: 'Single Screen',
    label: 'Single Screen',
    description: '1 frame per slide',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      </svg>
    ),
  },
  {
    value: 'Two Screens',
    label: 'Two Screens',
    description: 'Side-by-side split',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3" y="5" width="7.5" height="14" rx="2" />
        <rect x="13.5" y="5" width="7.5" height="14" rx="2" />
      </svg>
    ),
  },
  {
    value: 'Grid (4)',
    label: 'Grid (4)',
    description: '2×2 quad layout',
    icon: <GridIcon className="w-4 h-4" />,
  },
];

function ThemeThumbnail({ id }) {
  if (id === 'auto') {
    return (
      <div className="h-9 flex items-center justify-center text-[var(--sf-accent-text)]">
        <SparklesIcon className="w-6 h-6" />
      </div>
    );
  }
  if (id === 'light') {
    return (
      <div className="w-full h-9 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] p-1.5 flex flex-col justify-center gap-1">
        <div className="w-2/3 h-1.5 rounded-full bg-[#64748B]" />
        <div className="w-1/2 h-1 rounded-full bg-[#A78BFA]" />
        <div className="w-3/4 h-1 rounded-full bg-[#CBD5E1]" />
      </div>
    );
  }
  if (id === 'dark') {
    return (
      <div className="w-full h-9 rounded-lg bg-gradient-to-br from-[#130E2E] via-[#271C5C] to-[#5B21B6] border border-[#7C3AED]/40 p-1.5 flex flex-col justify-center gap-1 relative overflow-hidden">
        <div className="absolute -right-2 -bottom-2 w-7 h-7 rounded-full bg-[#A78BFA]/40 blur-[4px]" />
        <div className="w-2/3 h-1.5 rounded-full bg-white/85 relative" />
        <div className="w-1/2 h-1 rounded-full bg-[#C4B5FD]/85 relative" />
        <div className="w-3/4 h-1 rounded-full bg-white/40 relative" />
      </div>
    );
  }
  return (
    <div className="w-full h-9 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8] p-1.5 flex flex-col justify-center gap-1">
      <div className="w-1/2 h-1.5 rounded-full bg-[#78716C]" />
      <div className="w-3/4 h-1 rounded-full bg-[#C7C1B8]" />
      <div className="w-2/5 h-1 rounded-full bg-[#D6D3CD]" />
    </div>
  );
}

export default function CreateTab({
  uiMode,
  inputSource,
  onInputSourceChange,
  prompt,
  onPromptChange,
  slideCount,
  onSlideCountChange,
  slideLayout,
  onSlideLayoutChange,
  theme,
  onThemeChange,
  presentationType,
  onPresentationTypeChange,
  customType,
  onCustomTypeChange,
  v2Features,
  onToggleV2Feature,
  onGenerate,
}) {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [addHeaders, setAddHeaders] = useState(true);
  const [addPageNumbers, setAddPageNumbers] = useState(true);
  const [useFrameNames, setUseFrameNames] = useState(false);
  const [docFileName, setDocFileName] = useState('');

  const isLight = uiMode === 'light';

  const handleTryExample = () => {
    const nextIdx = (exampleIdx + 1) % EXAMPLE_PROMPTS.length;
    setExampleIdx(nextIdx);
    onPromptChange(EXAMPLE_PROMPTS[nextIdx]);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-4 space-y-4">
        {/* Hero Banner */}
        <div
          className={`relative rounded-2xl px-4 py-4 overflow-hidden border transition-all ${
            isLight
              ? 'bg-gradient-to-r from-[#F6F4FF] via-[#F2ECFF] to-[#DFD2FE] border-[#EDE7FE]'
              : 'bg-gradient-to-br from-[#231750] via-[#2C1C69] to-[#4C1D95] border-[#7C3AED]/45 shadow-[0_10px_30px_rgba(76,29,149,0.35)]'
          }`}
        >
          {!isLight && (
            <>
              <div className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#A78BFA]/25 blur-2xl" />
              <div className="pointer-events-none absolute -left-8 -bottom-10 w-36 h-28 rounded-full bg-[#6366F1]/20 blur-2xl" />
            </>
          )}

          <div className="relative z-10 max-w-[63%]">
            <h1
              className={`text-[18px] font-extrabold tracking-tight leading-tight ${
                isLight ? 'text-[#111827]' : 'text-white'
              }`}
            >
              Generate Presentations
            </h1>
            <p
              className={`text-[12px] leading-[1.45] mt-1 ${
                isLight ? 'text-[#4B5563]' : 'text-[#DDD6FE]/85'
              }`}
            >
              Turn your idea, document, or design into beautiful slides in seconds.
            </p>
          </div>

          {/* Stacked Slide Cards Illustration */}
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-[124px] h-[74px]">
            <div
              className={`absolute right-0 top-0.5 w-[96px] h-[60px] rounded-xl border translate-x-1 ${
                isLight ? 'bg-white/60 border-white/80' : 'bg-white/10 border-white/15'
              }`}
            />
            <div
              className={`absolute right-2.5 top-2 w-[96px] h-[60px] rounded-xl border ${
                isLight ? 'bg-white/80 border-white' : 'bg-white/15 border-white/25'
              }`}
            />
            <div
              className={`absolute right-5 top-3.5 w-[96px] h-[60px] rounded-xl border p-2 flex items-center gap-2 ${
                isLight
                  ? 'bg-white border-[#EDE9FE] shadow-[0_8px_20px_rgba(124,58,237,0.18)]'
                  : 'bg-[#191236]/95 border-[#A78BFA]/45 shadow-[0_10px_24px_rgba(0,0,0,0.45)]'
              }`}
            >
              <div className="flex-1 space-y-1.5">
                <div className="h-1.5 w-8 rounded-full bg-[#C4B5FD]" />
                <div
                  className={`h-1 w-10 rounded-full ${isLight ? 'bg-[#E5E7EB]' : 'bg-white/30'}`}
                />
                <div
                  className={`h-1 w-7 rounded-full ${isLight ? 'bg-[#E5E7EB]' : 'bg-white/20'}`}
                />
              </div>
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  isLight
                    ? 'bg-gradient-to-br from-[#F3E8FF] to-[#DDD6FE]'
                    : 'bg-gradient-to-br from-[#3B267E] to-[#6D28D9]'
                }`}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="9" cy="8.5" r="2" fill={isLight ? '#A78BFA' : '#E9D5FF'} />
                  <path
                    d="M3 18l5.5-6 3.5 3.5 3-3L21 18H3z"
                    fill={isLight ? '#8B5CF6' : '#C4B5FD'}
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Create from */}
        <div>
          <label className="block text-[13px] font-bold text-[var(--sf-text)] mb-2">
            Create from
          </label>
          <div className="grid grid-cols-4 gap-2">
            {INPUT_SOURCES.map((src) => {
              const Icon = src.icon;
              const isSelected = inputSource === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => onInputSourceChange(src.id)}
                  style={isSelected ? { boxShadow: 'var(--sf-shadow-active)' } : undefined}
                  className={`relative flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] border-[1.5px]'
                      : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)] hover:bg-[var(--sf-surface-hover)]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[var(--sf-accent)] text-white flex items-center justify-center shadow-sm ring-2 ring-[var(--sf-bg)]">
                      <CheckIcon className="w-3 h-3" />
                    </span>
                  )}
                  <Icon
                    className={`w-5 h-5 ${
                      isSelected ? 'text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-muted)]'
                    }`}
                  />
                  <span
                    className={`text-[11px] font-semibold leading-tight text-center ${
                      isSelected ? 'text-[var(--sf-text)]' : 'text-[var(--sf-text-2)]'
                    }`}
                  >
                    {src.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Input Area by Source */}
        {inputSource === 'prompt' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="topicPrompt" className="text-[13px] font-bold text-[var(--sf-text)]">
                Topic / Prompt
              </label>
              <button
                type="button"
                onClick={handleTryExample}
                className="text-[12px] font-semibold text-[var(--sf-accent-text)] hover:opacity-80 transition-opacity cursor-pointer"
              >
                Try example
              </button>
            </div>
            <div className="relative rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20 transition-all">
              <textarea
                id="topicPrompt"
                rows={3}
                maxLength={500}
                value={prompt}
                onChange={(e) => onPromptChange(e.target.value)}
                placeholder="Describe your presentation topic, audience, and key sections..."
                className="w-full resize-none bg-transparent px-3.5 pt-3 pb-6 text-[13px] leading-[1.45] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
              />
              <span className="absolute right-3 bottom-2 text-[11px] font-medium text-[var(--sf-text-faint)]">
                {prompt.length} / 500
              </span>
            </div>
          </div>
        )}

        {inputSource === 'frames' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">Selected Figma Frames</span>
              <span className="text-[11px] font-semibold text-[var(--sf-accent-text)] bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] px-2 py-0.5 rounded-full">
                Ready to sync
              </span>
            </div>
            <div className="rounded-xl border border-dashed border-[var(--sf-border-hover)] bg-[var(--sf-surface-active)]/60 px-3.5 py-4 text-center">
              <div className="w-8 h-8 mx-auto rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-accent-text)] mb-2">
                <FigmaMonoIcon className="w-4 h-4" />
              </div>
              <p className="text-[12.5px] font-semibold text-[var(--sf-text)]">
                Select frames on your Figma canvas
              </p>
              <p className="text-[11px] text-[var(--sf-text-muted)] mt-0.5">
                SlideFlow will capture your frames and generate matching slide narratives.
              </p>
            </div>
          </div>
        )}

        {inputSource === 'document' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">Upload or Paste Document</span>
              <label className="text-[12px] font-semibold text-[var(--sf-accent-text)] hover:opacity-80 cursor-pointer">
                Browse .txt / .md
                <input
                  type="file"
                  accept=".txt,.md"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setDocFileName(file.name);
                  }}
                />
              </label>
            </div>
            <div className="rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] p-3">
              {docFileName && (
                <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--sf-accent-soft)] text-[var(--sf-accent-text)] text-[11px] font-semibold">
                  <DocumentIcon className="w-3.5 h-3.5" />
                  <span>{docFileName}</span>
                </div>
              )}
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => onPromptChange(e.target.value)}
                placeholder="Paste your PRD, meeting notes, or outline here..."
                className="w-full resize-none bg-transparent text-[12.5px] leading-[1.45] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {inputSource === 'template' && (
          <div>
            <span className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              Choose a Template
            </span>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((tpl) => {
                const active = presentationType === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onPresentationTypeChange(tpl.id)}
                    className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)]'
                        : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                    }`}
                  >
                    <div className="text-[12px] font-bold text-[var(--sf-text)]">{tpl.name}</div>
                    <div className="text-[10.5px] text-[var(--sf-text-muted)] mt-0.5">{tpl.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Number of Slides & Slide Layout */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="slideCount" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              Number of Slides
            </label>
            <CustomSelect
              id="slideCount"
              value={slideCount}
              options={SLIDE_COUNT_OPTIONS}
              onChange={(val) => onSlideCountChange(Number(val))}
              headerLabel="Slide Count"
              leadingIcon={<LayersIcon className="w-4 h-4" />}
              renderTriggerValue={(opt) => (
                <span className="flex items-baseline gap-1">
                  <span>{opt?.value}</span>
                  <span className="text-[11.5px] font-medium text-[var(--sf-text-muted)]">slides</span>
                </span>
              )}
              align="left"
              menuClassName="min-w-[206px]"
            />
          </div>

          <div>
            <label htmlFor="slideLayout" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              Slide Layout
            </label>
            <CustomSelect
              id="slideLayout"
              value={slideLayout}
              options={SLIDE_LAYOUT_OPTIONS}
              onChange={onSlideLayoutChange}
              headerLabel="Layout Preset"
              align="right"
              menuClassName="min-w-[214px]"
            />
          </div>
        </div>

        {/* Theme Selector */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-bold text-[var(--sf-text)]">Theme</span>
            <button
              type="button"
              onClick={() => onThemeChange(theme === 'dark' ? 'auto' : 'dark')}
              className="text-[12px] font-semibold text-[var(--sf-accent-text)] hover:opacity-80 transition-opacity cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { id: 'auto', label: 'Auto' },
              { id: 'light', label: 'Light' },
              { id: 'dark', label: 'Dark' },
              { id: 'minimal', label: 'Minimal' },
            ].map((item) => {
              const isSelected = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onThemeChange(item.id)}
                  style={isSelected ? { boxShadow: 'var(--sf-shadow-active)' } : undefined}
                  className={`relative flex flex-col items-center gap-1.5 p-1.5 pb-2 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] border-[1.5px]'
                      : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)] hover:bg-[var(--sf-surface-hover)]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[var(--sf-accent)] text-white flex items-center justify-center shadow-sm ring-2 ring-[var(--sf-bg)] z-10">
                      <CheckIcon className="w-3 h-3" />
                    </span>
                  )}
                  <ThemeThumbnail id={item.id} />
                  <span
                    className={`text-[11px] font-semibold ${
                      isSelected ? 'text-[var(--sf-text)]' : 'text-[var(--sf-text-2)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Advanced Options Accordion */}
        <div
          className={`rounded-2xl border bg-[var(--sf-surface)] overflow-hidden transition-all duration-150 ${
            advancedOpen
              ? 'border-[var(--sf-accent)] ring-2 ring-[#8B5CF6]/15'
              : 'border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
          }`}
        >
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
              advancedOpen ? 'bg-[var(--sf-surface-active)]' : 'hover:bg-[var(--sf-surface-hover)]'
            }`}
          >
            <span className="flex items-center gap-2 text-[13px] font-bold text-[var(--sf-text)]">
              <SlidersIcon
                className={`w-4 h-4 transition-colors ${
                  advancedOpen ? 'text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-muted)]'
                }`}
              />
              <span>Advanced Options</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] text-[10px] font-bold leading-none">
                {[addHeaders, addPageNumbers, useFrameNames].filter(Boolean).length} on
              </span>
            </span>
            <ChevronDownIcon
              className={`w-4 h-4 transition-transform duration-200 ${
                advancedOpen ? 'rotate-180 text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-faint)]'
              }`}
            />
          </button>

          {advancedOpen && (
            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[var(--sf-border-subtle)] space-y-3 dropdown-pop-down">
              <div>
                <span className="block text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--sf-text-faint)] mb-1.5">
                  Presentation Type
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'pitch', label: 'Product Pitch' },
                    { id: 'case', label: 'Case Study' },
                    { id: 'client', label: 'Client Review' },
                    { id: 'custom', label: 'Custom' },
                  ].map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => onPresentationTypeChange(type.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold border transition-all cursor-pointer ${
                        presentationType === type.id
                          ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] text-[var(--sf-accent-text)]'
                          : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] text-[var(--sf-text-2)] hover:border-[var(--sf-border-hover)]'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
                {presentationType === 'custom' && (
                  <input
                    type="text"
                    value={customType}
                    onChange={(e) => onCustomTypeChange(e.target.value)}
                    placeholder="e.g., Design System Kickoff"
                    className="mt-2 w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-2)] px-3 py-2 text-[12px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:ring-2 focus:ring-[#8B5CF6]/20 focus:outline-none"
                  />
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[var(--sf-border-subtle)]">
                {[
                  { label: 'Add Section Headers', checked: addHeaders, onChange: setAddHeaders },
                  { label: 'Add Page Numbers', checked: addPageNumbers, onChange: setAddPageNumbers },
                  {
                    label: 'Use Frame Names as Titles',
                    checked: useFrameNames,
                    onChange: setUseFrameNames,
                  },
                ].map((opt) => (
                  <div
                    key={opt.label}
                    className="flex items-center justify-between text-[12px] font-semibold text-[var(--sf-text-2)]"
                  >
                    <span>{opt.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={opt.checked}
                      onClick={() => opt.onChange(!opt.checked)}
                      className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer ${
                        opt.checked
                          ? 'bg-[var(--sf-accent)]'
                          : 'bg-[var(--sf-switch-off)]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                          opt.checked ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* New in v2.0 Feature Box */}
        <div
          style={{
            background: 'linear-gradient(135deg, var(--sf-feature-from), var(--sf-feature-to))',
            borderColor: 'var(--sf-feature-border)',
          }}
          className="rounded-2xl p-3 border"
        >
          <div className="flex items-center gap-1.5 mb-2.5">
            <SparklesIcon className="w-4 h-4 text-[var(--sf-accent-text)]" />
            <span className="text-[13px] font-bold text-[var(--sf-accent-text)]">New in</span>
            <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white text-[10px] font-bold leading-tight">
              v2.0
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              {
                key: 'designMatch',
                title: 'Design Match',
                desc: 'Use your Figma styles',
                icon: LayersIcon,
              },
              {
                key: 'smartContent',
                title: 'Smart Content',
                desc: 'Auto-generate text',
                icon: SmartContentIcon,
              },
              {
                key: 'autoVisuals',
                title: 'Auto Visuals',
                desc: 'Add relevant images',
                icon: ImageIcon,
              },
            ].map((feat) => {
              const Icon = feat.icon;
              const enabled = v2Features[feat.key];
              return (
                <button
                  key={feat.key}
                  type="button"
                  onClick={() => onToggleV2Feature(feat.key)}
                  style={
                    enabled
                      ? {
                          backgroundColor: 'var(--sf-feature-card)',
                          borderColor: 'var(--sf-feature-card-border)',
                        }
                      : undefined
                  }
                  className={`flex flex-col items-center text-center px-2 py-2.5 rounded-xl border transition-all cursor-pointer ${
                    enabled
                      ? 'shadow-[0_2px_10px_rgba(124,58,237,0.12)]'
                      : 'bg-[var(--sf-surface-2)]/70 border-[var(--sf-border)] opacity-55'
                  }`}
                >
                  <Icon className="w-5 h-5 text-[var(--sf-accent-text)] mb-1.5" />
                  <span className="text-[11.5px] font-bold text-[var(--sf-text)] leading-tight">
                    {feat.title}
                  </span>
                  <span className="text-[10px] text-[var(--sf-text-muted)] leading-tight mt-0.5">
                    {feat.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Primary CTA */}
      <div className="shrink-0 px-4 pt-2.5 pb-4 bg-[var(--sf-bg)] border-t border-[var(--sf-border-subtle)] transition-colors">
        <button
          type="button"
          onClick={onGenerate}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 active:scale-[0.99] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 transition-all cursor-pointer"
        >
          <SparklesIcon className="w-5 h-5" />
          <span>Generate Slides</span>
          <span className="text-[17px] leading-none">→</span>
        </button>
      </div>
    </div>
  );
}
