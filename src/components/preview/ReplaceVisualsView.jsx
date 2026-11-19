/* global FileReader */
import { useRef, useState } from 'react';
import {
  BoltIcon,
  CheckIcon,
  LayersIcon,
  LayoutIcon,
  PaletteIcon,
  SearchIcon,
  SparklesIcon,
  UploadIcon,
} from '../Icons';
import SubScreenHeader from './SubScreenHeader';
import { VisualArtwork } from './SlideCanvas';

const VISUAL_TABS = [
  { id: 'images', label: 'Images' },
  { id: 'icons', label: 'Icons' },
  { id: 'illustrations', label: 'Illustrations' },
];

const FILTER_TAGS = ['All', 'Product', 'Team', 'Tech', 'UI'];

const IMAGE_ITEMS = [
  { id: 'ui-card', label: 'UI Mockup', tags: ['Product', 'UI'] },
  { id: 'workspace', label: 'Modern Workspace', tags: ['Tech', 'Team'] },
  { id: 'waves', label: 'Purple Silk Waves', tags: ['UI', 'Product'] },
  { id: 'cubes', label: '3D Purple Cubes', tags: ['Tech', 'UI'] },
  { id: 'mountain', label: 'Alpine Peak', tags: ['Product', 'Team'] },
  { id: 'plant', label: 'Minimal Plant', tags: ['Team', 'UI'] },
  { id: 'architecture', label: 'Clean Architecture', tags: ['Tech', 'Product'] },
  { id: 'ribbons', label: 'Lavender Ribbons', tags: ['UI'] },
];

const ICON_ITEMS = [
  { id: 'sparkles', label: 'AI Sparkles', tags: ['Tech', 'UI'], icon: SparklesIcon },
  { id: 'layers', label: 'Design Layers', tags: ['Product', 'UI'], icon: LayersIcon },
  { id: 'bolt', label: 'Fast Speed', tags: ['Product', 'Tech'], icon: BoltIcon },
  { id: 'layout', label: 'Smart Grid', tags: ['UI'], icon: LayoutIcon },
  { id: 'palette', label: 'Brand Theme', tags: ['Team', 'UI'], icon: PaletteIcon },
  { id: 'ui-card', label: 'Slide Card', tags: ['Product'], icon: LayersIcon },
];

export default function ReplaceVisualsView({
  currentVisual,
  currentCustomImageUrl,
  onReplaceVisual,
  onBack,
}) {
  const [activeSubTab, setActiveSubTab] = useState('images');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState('All');
  const [selectedVisual, setSelectedVisual] = useState(currentVisual || 'ui-card');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(currentCustomImageUrl || '');
  const fileInputRef = useRef(null);

  const filteredImages = IMAGE_ITEMS.filter((item) => {
    const matchesTag = activeTag === 'All' || item.tags.includes(activeTag);
    const matchesQuery =
      !searchQuery.trim() ||
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTag && matchesQuery;
  });

  const filteredIcons = ICON_ITEMS.filter((item) => {
    const matchesTag = activeTag === 'All' || item.tags.includes(activeTag);
    const matchesQuery =
      !searchQuery.trim() || item.label.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTag && matchesQuery;
  });

  const handleUploadChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPreviewUrl(reader.result);
        setSelectedVisual('custom-upload');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApply = () => {
    if (selectedVisual === 'custom-upload' && uploadedPreviewUrl) {
      onReplaceVisual({ visual: 'ui-card', customImageUrl: uploadedPreviewUrl });
    } else {
      onReplaceVisual({ visual: selectedVisual, customImageUrl: '' });
    }
    onBack();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <SubScreenHeader title="Replace Visuals" onBack={onBack} />

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-4 space-y-3">
        {/* 3-Tab Segmented Switcher */}
        <div className="grid grid-cols-3 p-1 rounded-full bg-[var(--sf-surface-2)] border border-[var(--sf-border)]">
          {VISUAL_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`py-1.5 rounded-full text-[12.5px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow-[0_4px_14px_rgba(124,58,237,0.38)]'
                    : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative">
          <SearchIcon className="w-4 h-4 text-[var(--sf-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeSubTab}...`}
            className="w-full rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] pl-9 pr-3.5 py-2 text-[13px] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:border-[var(--sf-accent)] focus:ring-2 focus:ring-[#8B5CF6]/20 focus:outline-none"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {FILTER_TAGS.map((tag) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--sf-accent)] text-white shadow-2xs'
                    : 'bg-[var(--sf-surface-2)] border border-[var(--sf-border)] text-[var(--sf-text-muted)] hover:border-[var(--sf-border-hover)] hover:text-[var(--sf-text)]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        {activeSubTab === 'icons' ? (
          <div className="grid grid-cols-3 gap-2.5">
            {filteredIcons.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedVisual === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedVisual(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] border-[1.5px]'
                      : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[var(--sf-accent)] text-white flex items-center justify-center shadow-sm ring-2 ring-[var(--sf-bg)]">
                      <CheckIcon className="w-3 h-3" />
                    </span>
                  )}
                  <Icon className="w-6 h-6 text-[var(--sf-accent-text)]" />
                  <span className="text-[11px] font-semibold text-[var(--sf-text)]">{item.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {uploadedPreviewUrl && (
              <button
                type="button"
                onClick={() => setSelectedVisual('custom-upload')}
                className={`relative h-[96px] rounded-2xl overflow-hidden transition-all cursor-pointer ${
                  selectedVisual === 'custom-upload'
                    ? 'ring-2 ring-[var(--sf-accent)] ring-offset-2 ring-offset-[var(--sf-bg)]'
                    : 'border border-[var(--sf-border)]'
                }`}
              >
                <img
                  src={uploadedPreviewUrl}
                  alt="Uploaded visual"
                  className="w-full h-full object-cover"
                />
                {selectedVisual === 'custom-upload' && (
                  <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--sf-accent)] text-white flex items-center justify-center shadow-sm">
                    <CheckIcon className="w-3 h-3" />
                  </span>
                )}
              </button>
            )}

            {(activeSubTab === 'illustrations'
              ? filteredImages.filter((i) => ['ui-card', 'waves', 'cubes', 'ribbons'].includes(i.id))
              : filteredImages
            ).map((item) => {
              const isSelected = selectedVisual === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedVisual(item.id)}
                  title={item.label}
                  style={isSelected ? { boxShadow: 'var(--sf-shadow-active)' } : undefined}
                  className={`relative h-[96px] rounded-2xl p-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--sf-surface-active)] border-2 border-[var(--sf-accent)]'
                      : 'bg-[var(--sf-surface)] border border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-[var(--sf-accent)] text-white flex items-center justify-center shadow-sm ring-2 ring-[var(--sf-bg)]">
                      <CheckIcon className="w-3 h-3" />
                    </span>
                  )}
                  <div className="w-full h-full rounded-xl overflow-hidden">
                    <VisualArtwork visual={item.id} compact />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Upload Image Button */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2.5 rounded-xl border border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] text-[13px] font-semibold text-[var(--sf-accent-text)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <UploadIcon className="w-4 h-4" />
            <span>Upload Image</span>
          </button>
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
          <span>Replace Visual</span>
        </button>
      </div>
    </div>
  );
}
