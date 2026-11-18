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
        <p className="text-[12.5px] text-[#4B5563] leading-snug">
          Apply your Figma styles to slides for a consistent look.
        </p>

        {/* Live Slide Preview */}
        <SlideCanvas slide={slide} theme={theme} compact designMatch={useFigmaStyles} />

        {/* Use Figma Styles Toggle */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-[14px] font-bold text-[#111827]">Use Figma Styles</span>
          <button
            type="button"
            role="switch"
            aria-checked={useFigmaStyles}
            onClick={() => setUseFigmaStyles((v) => !v)}
            className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer ${
              useFigmaStyles ? 'bg-[#7C3AED]' : 'bg-[#D1D5DB]'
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
            className={`rounded-2xl border bg-white overflow-hidden transition-all duration-150 ${
              expandedRow === 'colors'
                ? 'border-[#C4B5FD] ring-2 ring-[#7C3AED]/10 shadow-[0_6px_18px_rgba(124,58,237,0.08)]'
                : 'border-[#E5E7EB] hover:border-[#C4B5FD]'
            }`}
          >
            <button
              type="button"
              aria-expanded={expandedRow === 'colors'}
              onClick={() => toggleRow('colors')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors cursor-pointer ${
                expandedRow === 'colors' ? 'bg-[#FAF7FF]' : 'hover:bg-[#FCFBFF]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#F5F0FF] flex items-center justify-center">
                  <span className="w-4 h-4 rounded-[5px] bg-[#7C3AED] shadow-2xs" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[13.5px] font-bold text-[#111827]">Colors</span>
                  <span className="text-[12px] text-[#6B7280]">(3 styles)</span>
                </div>
              </div>
              <ChevronRightIcon
                className={`w-4 h-4 transition-transform duration-200 ${
                  expandedRow === 'colors' ? 'rotate-90 text-[#7C3AED]' : 'text-[#6B7280]'
                }`}
              />
            </button>
            {expandedRow === 'colors' && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[#EFEAFD] flex items-center gap-2 dropdown-pop-down">
                {[
                  { name: 'Primary', hex: '#7C3AED' },
                  { name: 'Surface', hex: '#F5F3FF' },
                  { name: 'Ink', hex: '#111827' },
                ].map((c) => (
                  <div
                    key={c.name}
                    className="flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-[#FAFAFC] border border-[#E5E7EB]"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="text-[11px] font-semibold text-[#374151] truncate">
                      {c.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Typography */}
          <div
            className={`rounded-2xl border bg-white overflow-hidden transition-all duration-150 ${
              expandedRow === 'typography'
                ? 'border-[#C4B5FD] ring-2 ring-[#7C3AED]/10 shadow-[0_6px_18px_rgba(124,58,237,0.08)]'
                : 'border-[#E5E7EB] hover:border-[#C4B5FD]'
            }`}
          >
            <button
              type="button"
              aria-expanded={expandedRow === 'typography'}
              onClick={() => toggleRow('typography')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors cursor-pointer ${
                expandedRow === 'typography' ? 'bg-[#FAF7FF]' : 'hover:bg-[#FCFBFF]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#F5F6FA] flex items-center justify-center text-[13px] font-bold text-[#374151]">
                  Aa
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[13.5px] font-bold text-[#111827]">Typography</span>
                  <span className="text-[12px] text-[#6B7280]">(2 styles)</span>
                </div>
              </div>
              <ChevronRightIcon
                className={`w-4 h-4 transition-transform duration-200 ${
                  expandedRow === 'typography' ? 'rotate-90 text-[#7C3AED]' : 'text-[#6B7280]'
                }`}
              />
            </button>
            {expandedRow === 'typography' && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[#EFEAFD] space-y-1.5 text-[11.5px] dropdown-pop-down">
                <div className="flex justify-between text-[#374151]">
                  <span className="font-bold">Display Heading</span>
                  <span className="text-[#6B7280]">Plus Jakarta Sans / Bold</span>
                </div>
                <div className="flex justify-between text-[#374151]">
                  <span className="font-medium">Body Copy</span>
                  <span className="text-[#6B7280]">Plus Jakarta Sans / Regular</span>
                </div>
              </div>
            )}
          </div>

          {/* Components */}
          <div
            className={`rounded-2xl border bg-white overflow-hidden transition-all duration-150 ${
              expandedRow === 'components'
                ? 'border-[#C4B5FD] ring-2 ring-[#7C3AED]/10 shadow-[0_6px_18px_rgba(124,58,237,0.08)]'
                : 'border-[#E5E7EB] hover:border-[#C4B5FD]'
            }`}
          >
            <button
              type="button"
              aria-expanded={expandedRow === 'components'}
              onClick={() => toggleRow('components')}
              className={`w-full px-3.5 py-3 flex items-center justify-between transition-colors cursor-pointer ${
                expandedRow === 'components' ? 'bg-[#FAF7FF]' : 'hover:bg-[#FCFBFF]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#F5F6FA] flex items-center justify-center text-[#374151]">
                  <GridIcon className="w-4 h-4" />
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[13.5px] font-bold text-[#111827]">Components</span>
                  <span className="text-[12px] text-[#6B7280]">(4 found)</span>
                </div>
              </div>
              <ChevronRightIcon
                className={`w-4 h-4 transition-transform duration-200 ${
                  expandedRow === 'components' ? 'rotate-90 text-[#7C3AED]' : 'text-[#6B7280]'
                }`}
              />
            </button>
            {expandedRow === 'components' && (
              <div className="px-3.5 pb-3 pt-2.5 border-t border-[#EFEAFD] flex flex-wrap gap-1.5 dropdown-pop-down">
                {['Section Pill', 'Feature Card', 'Metric Bar', 'Mockup Frame'].map((comp) => (
                  <span
                    key={comp}
                    className="px-2.5 py-1 rounded-lg bg-[#F5F0FF] text-[#6D28D9] text-[11px] font-semibold"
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
          <label htmlFor="applyDesignTo" className="block text-[13px] font-bold text-[#111827] mb-1.5">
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
      <div className="shrink-0 px-4 pt-2 pb-4 bg-white border-t border-[#F3F4F6]">
        <button
          type="button"
          onClick={handleApply}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#7341F0] to-[#6366F1] hover:brightness-105 text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(109,40,217,0.35)] transition-all cursor-pointer"
        >
          <CheckIcon className="w-4 h-4" />
          <span>Apply Design Match</span>
        </button>
      </div>
    </div>
  );
}
