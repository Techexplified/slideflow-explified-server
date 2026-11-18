import { useState } from 'react';
import { CheckIcon } from '../Icons';
import SubScreenHeader from './SubScreenHeader';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'text', label: 'Text' },
  { id: 'image', label: 'Image' },
  { id: 'chart', label: 'Chart' },
];

const LAYOUT_OPTIONS = [
  { id: 'title-only', label: 'Title Only', category: 'text' },
  { id: 'title-image', label: 'Title + Image', category: 'image' },
  { id: 'two-column', label: 'Two Column', category: 'text' },
  { id: 'image-left', label: 'Image Left', category: 'image' },
  { id: 'image-right', label: 'Image Right', category: 'image' },
  { id: 'three-column', label: 'Three Column', category: 'text' },
  { id: 'list', label: 'List', category: 'text' },
  { id: 'quote', label: 'Quote', category: 'text' },
  { id: 'process', label: 'Process', category: 'chart' },
  { id: 'comparison', label: 'Comparison', category: 'chart' },
];

function MiniMountainBox() {
  return (
    <div className="w-[46%] h-11 rounded-md bg-gradient-to-br from-[#F3E8FF] to-[#DDD6FE] flex items-end justify-center overflow-hidden p-1">
      <svg width="40" height="28" viewBox="0 0 46 32" fill="none">
        <circle cx="14" cy="9" r="3" fill="#C4B5FD" />
        <path d="M2 30L16 14L27 24L35 16L44 30H2Z" fill="#A78BFA" />
        <path d="M20 30L34 15L44 30H20Z" fill="#7C3AED" />
      </svg>
    </div>
  );
}

function LayoutWireframe({ id }) {
  switch (id) {
    case 'title-only':
      return (
        <div className="w-full h-14 flex flex-col items-center justify-center gap-2 px-4">
          <div className="h-2.5 w-4/5 rounded-full bg-[#CBD5E1]" />
          <div className="h-1.5 w-3/5 rounded-full bg-[#E5E7EB]" />
        </div>
      );
    case 'title-image':
      return (
        <div className="w-full h-14 flex items-center justify-between gap-2 px-2.5">
          <div className="w-[48%] space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[#94A3B8]" />
            <div className="h-1.5 w-4/5 rounded-full bg-[#CBD5E1]" />
            <div className="h-1.5 w-3/5 rounded-full bg-[#E2E8F0]" />
          </div>
          <MiniMountainBox />
        </div>
      );
    case 'two-column':
      return (
        <div className="w-full h-14 grid grid-cols-2 gap-2.5 px-2.5 items-center">
          {[0, 1].map((col) => (
            <div key={col} className="space-y-1.5">
              <div className="h-2 w-4/5 rounded-full bg-[#94A3B8]" />
              <div className="h-1.5 w-full rounded-full bg-[#E2E8F0]" />
              <div className="h-1.5 w-3/4 rounded-full bg-[#E2E8F0]" />
            </div>
          ))}
        </div>
      );
    case 'image-left':
      return (
        <div className="w-full h-14 flex items-center justify-between gap-2 px-2.5">
          <MiniMountainBox />
          <div className="w-[48%] space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[#CBD5E1]" />
            <div className="h-1.5 w-4/5 rounded-full bg-[#E2E8F0]" />
            <div className="h-1.5 w-3/5 rounded-full bg-[#E2E8F0]" />
          </div>
        </div>
      );
    case 'image-right':
      return (
        <div className="w-full h-14 flex items-center justify-between gap-2 px-2.5">
          <div className="w-[48%] space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[#CBD5E1]" />
            <div className="h-1.5 w-4/5 rounded-full bg-[#E2E8F0]" />
            <div className="h-1.5 w-3/5 rounded-full bg-[#E2E8F0]" />
          </div>
          <MiniMountainBox />
        </div>
      );
    case 'three-column':
      return (
        <div className="w-full h-14 grid grid-cols-3 gap-1.5 px-2 items-center">
          {[0, 1, 2].map((col) => (
            <div key={col} className="space-y-1.5">
              <div className="h-2 w-4/5 rounded-full bg-[#94A3B8]" />
              <div className="h-1.5 w-full rounded-full bg-[#E2E8F0]" />
              <div className="h-1.5 w-3/4 rounded-full bg-[#E2E8F0]" />
            </div>
          ))}
        </div>
      );
    case 'list':
      return (
        <div className="w-full h-14 flex flex-col justify-center gap-2 px-3">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] shrink-0" />
              <div className="h-1.5 flex-1 rounded-full bg-[#CBD5E1]" />
            </div>
          ))}
        </div>
      );
    case 'quote':
      return (
        <div className="w-full h-14 flex flex-col items-center justify-center px-3">
          <div className="flex items-center gap-1.5 w-full justify-center">
            <span className="text-[22px] leading-none font-black text-[#7C3AED]">“</span>
            <div className="flex-1 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-[#CBD5E1]" />
              <div className="h-1.5 w-4/5 rounded-full bg-[#E2E8F0]" />
            </div>
          </div>
          <div className="h-1.5 w-2/5 rounded-full bg-[#E2E8F0] mt-1.5" />
        </div>
      );
    case 'process':
      return (
        <div className="w-full h-14 flex items-center justify-center px-3">
          <div className="flex items-center w-full justify-between">
            <span className="w-4.5 h-4.5 rounded-full bg-[#C4B5FD]" />
            <span className="h-0.5 flex-1 bg-[#DDD6FE]" />
            <span className="w-4.5 h-4.5 rounded-full bg-[#A78BFA]" />
            <span className="h-0.5 flex-1 bg-[#DDD6FE]" />
            <span className="w-4.5 h-4.5 rounded-full bg-[#DDD6FE]" />
          </div>
        </div>
      );
    case 'comparison':
      return (
        <div className="w-full h-14 grid grid-cols-2 gap-2 px-2.5 items-center">
          {[0, 1].map((card) => (
            <div
              key={card}
              className="rounded-lg bg-[#F5F3FF] border border-[#EDE9FE] p-1.5 flex flex-col items-center gap-1"
            >
              <span className="text-[9px] font-bold text-[#7C3AED]">✓</span>
              <div className="h-1 w-4/5 rounded-full bg-[#C4B5FD]" />
              <div className="h-1 w-3/5 rounded-full bg-[#DDD6FE]" />
            </div>
          ))}
        </div>
      );
    default:
      return null;
  }
}

export default function ChangeLayoutView({ currentLayout, onApplyLayout, onBack }) {
  const [category, setCategory] = useState('all');
  const [selectedLayout, setSelectedLayout] = useState(currentLayout || 'title-image');

  const visibleLayouts =
    category === 'all'
      ? LAYOUT_OPTIONS
      : LAYOUT_OPTIONS.filter((item) => item.category === category);

  const handleApply = () => {
    onApplyLayout(selectedLayout);
    onBack();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <SubScreenHeader title="Change Layout" onBack={onBack} />

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-4 space-y-3.5">
        {/* Category Pills */}
        <div className="flex items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`flex-1 py-1.5 rounded-full text-[12.5px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white shadow-[0_3px_10px_rgba(124,58,237,0.3)]'
                    : 'bg-[#F5F6FA] text-[#374151] hover:bg-[#EDE9FE] hover:text-[#6D28D9]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* 2-Column Layout Wireframe Grid */}
        <div className="grid grid-cols-2 gap-3">
          {visibleLayouts.map((item) => {
            const isSelected = selectedLayout === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedLayout(item.id)}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div
                  className={`relative w-full py-2.5 rounded-2xl border transition-all ${
                    isSelected
                      ? 'bg-[#FAF7FF] border-[#7C3AED] border-[1.5px] shadow-[0_4px_14px_rgba(124,58,237,0.14)]'
                      : 'bg-white border-[#E5E7EB] group-hover:border-[#C4B5FD]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-sm">
                      <CheckIcon className="w-3 h-3" />
                    </span>
                  )}
                  <LayoutWireframe id={item.id} />
                </div>
                <span
                  className={`text-[12px] ${
                    isSelected ? 'font-bold text-[#111827]' : 'font-semibold text-[#374151]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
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
          <span>Apply Layout</span>
        </button>
      </div>
    </div>
  );
}

