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
        <div className="grid grid-cols-3 p-1 rounded-full bg-[#F5F6FA] border border-[#ECEEF4]">
          {VISUAL_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`py-1.5 rounded-full text-[12.5px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white shadow-[0_3px_10px_rgba(124,58,237,0.3)]'
                    : 'text-[#374151] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative">
          <SearchIcon className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeSubTab}...`}
            className="w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-3.5 py-2 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#7C3AED] focus:outline-none"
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
                    ? 'bg-[#6D28D9] text-white shadow-2xs'
                    : 'bg-[#F5F6FA] text-[#374151] hover:bg-[#EDE9FE] hover:text-[#6D28D9]'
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
                      ? 'bg-[#FAF7FF] border-[#7C3AED] border-[1.5px]'
                      : 'bg-white border-[#E5E7EB] hover:border-[#C4B5FD]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-sm">
                      <CheckIcon className="w-3 h-3" />
                    </span>
                  )}
                  <Icon className="w-6 h-6 text-[#7C3AED]" />
                  <span className="text-[11px] font-semibold text-[#374151]">{item.label}</span>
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
                    ? 'ring-2 ring-[#7C3AED] ring-offset-1'
                    : 'border border-[#E5E7EB]'
                }`}
              >
                <img
                  src={uploadedPreviewUrl}
                  alt="Uploaded visual"
                  className="w-full h-full object-cover"
                />
                {selectedVisual === 'custom-upload' && (
                  <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-sm">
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
                  className={`relative h-[96px] rounded-2xl p-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#F5F0FF] border-2 border-[#7C3AED] shadow-[0_4px_14px_rgba(124,58,237,0.18)]'
                      : 'bg-white border border-[#E5E7EB] hover:border-[#C4B5FD]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-sm">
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
            className="w-full py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:border-[#C4B5FD] hover:bg-[#FAF7FF] text-[13px] font-semibold text-[#1F2937] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <UploadIcon className="w-4 h-4 text-[#4B5563]" />
            <span>Upload Image</span>
          </button>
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
          <span>Replace Visual</span>
        </button>
      </div>
    </div>
  );
}

