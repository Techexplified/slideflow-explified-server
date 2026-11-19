import { useState } from 'react';
import {
  CheckIcon,
  ChevronRightIcon,
  GridIcon,
  LayersIcon,
  LayoutIcon,
  SparklesIcon,
} from '../Icons';
import CustomSelect from '../CustomSelect';
import SubScreenHeader from './SubScreenHeader';
import SlideCanvas from './SlideCanvas';

const APPLY_TO_OPTIONS = [
  {
    value: 'All Slides',
    label: 'All Slides',
    description: 'Apply across entire deck',
    badge: 'Recommended',
    icon: <LayersIcon className="w-4 h-4" />,
  },
  {
    value: 'Current Slide Only',
    label: 'Current Slide Only',
    description: 'Only update active slide',
    icon: <LayoutIcon className="w-4 h-4" />,
  },
  {
    value: 'Content Slides Only',
    label: 'Content Slides Only',
    description: 'Keep cover & closing slides',
    icon: <SparklesIcon className="w-4 h-4" />,
  },
];

export default function DesignMatchView({
  uiMode,
  slide,
  theme,
  designMatchEnabled,
  onApplyDesignMatch,
  onBack,
}) {
  const [useFigmaStyles, setUseFigmaStyles] = useState(designMatchEnabled);
  const [expandedRow, setExpandedRow] = useState(null);
  const [applyTo, setApplyTo] = useState('All Slides');

  const toggleRow = (id) => {
    setExpandedRow((prev) => (prev === id ? null : id));
  };

  const handleApply = () => {
    onApplyDesignMatch({ enabled: useFigmaStyles, applyTo });
    onBack();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <SubScreenHeader title="Design Match" onBack={onBack} />

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-2.5 pb-4 space-y-4">
        <p className="text-[12.5px] text-[var(--sf-text-muted)] leading-snug">
          Apply your Figma styles to slides for a consistent look.
        </p>

        {/* Live Slide Preview */}
        <SlideCanvas
          slide={slide}
          theme={theme}
          uiMode={uiMode}
          compact
          designMatch={useFigmaStyles}
        />

        {/* Use Figma Styles Toggle */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-[14px] font-bold text-[var(--sf-text)]">Use Figma Styles</span>
          <button
            type="button"
            role="switch"
            aria-checked={useFigmaStyles}
            onClick={() => setUseFigmaStyles((v) => !v)}
            className={`relative w-12 h-7 rounded-full transition-all cursor-pointer ${
              useFigmaStyles
                ? 'bg-[var(--sf-accent)] shadow-[0_0_12px_rgba(139,92,246,0.4)]'
                : 'bg-[var(--sf-switch-off)]'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                useFigmaStyles ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Detected Figma Style Expandable Dropdown Rows */}
        <div className="space-y-2.5">
          {/* Colors */}
          <div
            className={`rounded-2xl border bg-[var(--sf-surface)] overflow-hidden transition-all duration-150 ${
              expandedRow === 'colors'
                ? 'border-[var(--sf-accent)] ring-2 ring-[#8B5CF6]/15'
                : 'border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
            }`}
          >
            <button
              type="button"
              aria-expanded={expandedRow === 'colors'}
              onClick={() => toggleRow('colors')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors cursor-pointer ${
                expandedRow === 'colors' ? 'bg-[var(--sf-surface-active)]' : 'hover:bg-[var(--sf-surface-hover)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] flex items-center justify-center">
                  <span className="w-4 h-4 rounded-[5px] bg-[#8B5CF6] shadow-2xs" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[13.5px] font-bold text-[var(--sf-text)]">Colors</span>
                  <span className="text-[12px] text-[var(--sf-text-muted)]">(3 styles)</span>
                </div>
              </div>
              <ChevronRightIcon
                className={`w-4 h-4 transition-transform duration-200 ${
                  expandedRow === 'colors' ? 'rotate-90 text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-faint)]'
                }`}
              />
            </button>
            {expandedRow === 'colors' && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[var(--sf-border-subtle)] flex items-center gap-2 dropdown-pop-down">
                {[
                  { name: 'Primary', hex: '#8B5CF6' },
                  { name: 'Surface', hex: '#1E1642' },
                  { name: 'Lavender', hex: '#DDD6FE' },
                ].map((c) => (
                  <div
                    key={c.name}
                    className="flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-[var(--sf-surface-2)] border border-[var(--sf-border)]"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="text-[11px] font-semibold text-[var(--sf-text-2)] truncate">
                      {c.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Typography */}
          <div
            className={`rounded-2xl border bg-[var(--sf-surface)] overflow-hidden transition-all duration-150 ${
              expandedRow === 'typography'
                ? 'border-[var(--sf-accent)] ring-2 ring-[#8B5CF6]/15'
                : 'border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
            }`}
          >
            <button
              type="button"
              aria-expanded={expandedRow === 'typography'}
              onClick={() => toggleRow('typography')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors cursor-pointer ${
                expandedRow === 'typography' ? 'bg-[var(--sf-surface-active)]' : 'hover:bg-[var(--sf-surface-hover)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[var(--sf-surface-2)] border border-[var(--sf-border)] flex items-center justify-center text-[13px] font-bold text-[var(--sf-accent-text)]">
                  Aa
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[13.5px] font-bold text-[var(--sf-text)]">Typography</span>
                  <span className="text-[12px] text-[var(--sf-text-muted)]">(2 styles)</span>
                </div>
              </div>
              <ChevronRightIcon
                className={`w-4 h-4 transition-transform duration-200 ${
                  expandedRow === 'typography' ? 'rotate-90 text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-faint)]'
                }`}
              />
            </button>
            {expandedRow === 'typography' && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[var(--sf-border-subtle)] space-y-1.5 text-[11.5px] dropdown-pop-down">
                <div className="flex justify-between text-[var(--sf-text)]">
                  <span className="font-bold">Display Heading</span>
                  <span className="text-[var(--sf-text-muted)]">Plus Jakarta Sans / Bold</span>
                </div>
                <div className="flex justify-between text-[var(--sf-text)]">
                  <span className="font-medium">Body Copy</span>
                  <span className="text-[var(--sf-text-muted)]">Plus Jakarta Sans / Regular</span>
                </div>
              </div>
            )}
          </div>

          {/* Components */}
          <div
            className={`rounded-2xl border bg-[var(--sf-surface)] overflow-hidden transition-all duration-150 ${
              expandedRow === 'components'
                ? 'border-[var(--sf-accent)] ring-2 ring-[#8B5CF6]/15'
                : 'border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
            }`}
          >
            <button
              type="button"
              aria-expanded={expandedRow === 'components'}
              onClick={() => toggleRow('components')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors cursor-pointer ${
                expandedRow === 'components' ? 'bg-[var(--sf-surface-active)]' : 'hover:bg-[var(--sf-surface-hover)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[var(--sf-surface-2)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-accent-text)]">
                  <GridIcon className="w-4 h-4" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[13.5px] font-bold text-[var(--sf-text)]">Components</span>
                  <span className="text-[12px] text-[var(--sf-text-muted)]">(4 found)</span>
                </div>
              </div>
              <ChevronRightIcon
                className={`w-4 h-4 transition-transform duration-200 ${
                  expandedRow === 'components' ? 'rotate-90 text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-faint)]'
                }`}
              />
            </button>
            {expandedRow === 'components' && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[var(--sf-border-subtle)] flex flex-wrap gap-1.5 dropdown-pop-down">
                {['Section Pill', 'Feature Card', 'Metric Bar', 'Mockup Frame'].map((comp) => (
                  <span
                    key={comp}
                    className="px-2.5 py-1 rounded-lg bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] text-[11px] font-semibold"
                  >
                    {comp}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Apply To Dropdown */}
        <div>
          <label htmlFor="applyDesignTo" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
            Apply To
          </label>
          <CustomSelect
            id="applyDesignTo"
            value={applyTo}
            options={APPLY_TO_OPTIONS}
            onChange={setApplyTo}
            headerLabel="Apply Scope"
            openDirection="up"
          />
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
          <span>Apply Design Match</span>
        </button>
      </div>
    </div>
  );
}
