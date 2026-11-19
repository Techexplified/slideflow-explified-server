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
    <div className="w-[46%] h-11 rounded-md bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] flex items-end justify-center overflow-hidden p-1">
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
          <div className="h-2.5 w-4/5 rounded-full bg-[var(--sf-wire-1)]" />
          <div className="h-1.5 w-3/5 rounded-full bg-[var(--sf-wire-2)]" />
        </div>
      );
    case 'title-image':
      return (
        <div className="w-full h-14 flex items-center justify-between gap-2 px-2.5">
          <div className="w-[48%] space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[var(--sf-wire-1)]" />
            <div className="h-1.5 w-4/5 rounded-full bg-[var(--sf-wire-2)]" />
            <div className="h-1.5 w-3/5 rounded-full bg-[var(--sf-wire-3)]" />
          </div>
          <MiniMountainBox />
        </div>
      );
    case 'two-column':
      return (
        <div className="w-full h-14 grid grid-cols-2 gap-2.5 px-2.5 items-center">
          {[0, 1].map((col) => (
            <div key={col} className="space-y-1.5">
              <div className="h-2 w-4/5 rounded-full bg-[var(--sf-wire-1)]" />
              <div className="h-1.5 w-full rounded-full bg-[var(--sf-wire-2)]" />
              <div className="h-1.5 w-3/4 rounded-full bg-[var(--sf-wire-3)]" />
            </div>
          ))}
        </div>
      );
    case 'image-left':
      return (
        <div className="w-full h-14 flex items-center justify-between gap-2 px-2.5">
          <MiniMountainBox />
          <div className="w-[48%] space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[var(--sf-wire-1)]" />
            <div className="h-1.5 w-4/5 rounded-full bg-[var(--sf-wire-2)]" />
            <div className="h-1.5 w-3/5 rounded-full bg-[var(--sf-wire-3)]" />
          </div>
        </div>
      );
    case 'image-right':
      return (
        <div className="w-full h-14 flex items-center justify-between gap-2 px-2.5">
          <div className="w-[48%] space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[var(--sf-wire-1)]" />
            <div className="h-1.5 w-4/5 rounded-full bg-[var(--sf-wire-2)]" />
            <div className="h-1.5 w-3/5 rounded-full bg-[var(--sf-wire-3)]" />
          </div>
          <MiniMountainBox />
        </div>
      );
    case 'three-column':
      return (
        <div className="w-full h-14 grid grid-cols-3 gap-1.5 px-2 items-center">
          {[0, 1, 2].map((col) => (
            <div key={col} className="space-y-1.5">
              <div className="h-2 w-4/5 rounded-full bg-[var(--sf-wire-1)]" />
              <div className="h-1.5 w-full rounded-full bg-[var(--sf-wire-2)]" />
              <div className="h-1.5 w-3/4 rounded-full bg-[var(--sf-wire-3)]" />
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
              <div className="h-1.5 flex-1 rounded-full bg-[var(--sf-wire-2)]" />
            </div>
          ))}
        </div>
      );
    case 'quote':
      return (
        <div className="w-full h-14 flex flex-col items-center justify-center px-3">
          <div className="flex items-center gap-1.5 w-full justify-center">
            <span className="text-[22px] leading-none font-black text-[var(--sf-accent)]">“</span>
            <div className="flex-1 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-[var(--sf-wire-2)]" />
              <div className="h-1.5 w-4/5 rounded-full bg-[var(--sf-wire-3)]" />
            </div>
          </div>
          <div className="h-1.5 w-2/5 rounded-full bg-[var(--sf-wire-3)] mt-1.5" />
        </div>
      );
    case 'process':
      return (
        <div className="w-full h-14 flex items-center justify-center px-3">
          <div className="flex items-center w-full justify-between">
            <span className="w-4.5 h-4.5 rounded-full bg-[#8B5CF6]" />
            <span className="h-0.5 flex-1 bg-[#A78BFA]/45" />
            <span className="w-4.5 h-4.5 rounded-full bg-[#A78BFA]" />
            <span className="h-0.5 flex-1 bg-[#A78BFA]/45" />
            <span className="w-4.5 h-4.5 rounded-full bg-[#C4B5FD]" />
          </div>
        </div>
      );
    case 'comparison':
      return (
        <div className="w-full h-14 grid grid-cols-2 gap-2 px-2.5 items-center">
          {[0, 1].map((card) => (
            <div
              key={card}
              className="rounded-lg bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] p-1.5 flex flex-col items-center gap-1"
            >
              <span className="text-[9px] font-bold text-[var(--sf-accent-text)]">✓</span>
              <div className="h-1 w-4/5 rounded-full bg-[#A78BFA]/70" />
              <div className="h-1 w-3/5 rounded-full bg-[var(--sf-wire-2)]" />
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
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow-[0_4px_14px_rgba(124,58,237,0.38)]'
                    : 'bg-[var(--sf-surface-2)] border border-[var(--sf-border)] text-[var(--sf-text-muted)] hover:border-[var(--sf-border-hover)] hover:text-[var(--sf-text)]'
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
                  style={isSelected ? { boxShadow: 'var(--sf-shadow-active)' } : undefined}
                  className={`relative w-full py-2.5 rounded-2xl border transition-all ${
                    isSelected
                      ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] border-[1.5px]'
                      : 'bg-[var(--sf-surface)] border-[var(--sf-border)] group-hover:border-[var(--sf-border-hover)] group-hover:bg-[var(--sf-surface-hover)]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[var(--sf-accent)] text-white flex items-center justify-center shadow-sm ring-2 ring-[var(--sf-bg)]">
                      <CheckIcon className="w-3 h-3" />
                    </span>
                  )}
                  <LayoutWireframe id={item.id} />
                </div>
                <span
                  className={`text-[12px] ${
                    isSelected ? 'font-bold text-[var(--sf-text)]' : 'font-semibold text-[var(--sf-text-muted)]'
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
      <div className="shrink-0 px-4 pt-2.5 pb-4 bg-[var(--sf-bg)] border-t border-[var(--sf-border-subtle)] transition-colors">
        <button
          type="button"
          onClick={handleApply}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 transition-all cursor-pointer"
        >
          <CheckIcon className="w-4 h-4" />
          <span>Apply Layout</span>
        </button>
      </div>
    </div>
  );
}
