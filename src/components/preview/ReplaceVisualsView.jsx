/* global FileReader */
import { useEffect, useRef, useState } from 'react';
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

const API_BASE_URL = 'http://localhost:3000';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB matching backend express payload limit

const VISUAL_TABS = [
  { id: 'ai-upload', label: 'AI & Upload' },
  { id: 'presets', label: 'Presets' },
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
  currentSlide,
  theme = 'auto',
  topic = '',
  onReplaceVisual,
  onBack,
}) {
  const existingCustomUrl = currentSlide?.customImageUrl || '';
  const existingGeneratedUrl = currentSlide?.imageUrl || currentSlide?.fallbackImageUrl || '';
  const initialSourceMode = existingCustomUrl
    ? 'upload'
    : existingGeneratedUrl
    ? 'existing'
    : 'preset';

  const [activeTab, setActiveTab] = useState('ai-upload');
  const [sourceMode, setSourceMode] = useState(initialSourceMode);
  const [selectedPreset, setSelectedPreset] = useState(currentSlide?.visual || 'ui-card');

  // Local PC upload state
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(existingCustomUrl);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // AI prompt generation state
  const [imagePrompt, setImagePrompt] = useState(
    currentSlide?.imagePrompt ||
      (currentSlide?.title ? `${String(currentSlide.title).replace(/\n/g, ' ')}, editorial presentation photography` : '')
  );
  const [generatedResult, setGeneratedResult] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  // Preset gallery filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState('All');

  const fileInputRef = useRef(null);

  // Sync local state if currentSlide changes externally
  useEffect(() => {
    const nextCustom = currentSlide?.customImageUrl || '';
    const nextExisting = currentSlide?.imageUrl || currentSlide?.fallbackImageUrl || '';
    setSourceMode(nextCustom ? 'upload' : nextExisting ? 'existing' : 'preset');
    setSelectedPreset(currentSlide?.visual || 'ui-card');
    setUploadedPreviewUrl(nextCustom);
    setUploadedFileName('');
    setGeneratedResult(null);
    setErrorMessage(null);
    setImagePrompt(
      currentSlide?.imagePrompt ||
        (currentSlide?.title ? `${String(currentSlide.title).replace(/\n/g, ' ')}, editorial presentation photography` : '')
    );
  }, [currentSlide?.id]);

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

  const handleFileSelected = (file) => {
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (PNG, JPG, WEBP, SVG).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage('Image is too large (max 10 MB). Please choose a smaller image.');
      return;
    }

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPreviewUrl(reader.result);
        setUploadedFileName(file.name);
        setSourceMode('upload');
      }
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read the selected file from your computer.');
    };
    reader.readAsDataURL(file);
  };

  const handleUploadChange = (e) => {
    handleFileSelected(e.target.files?.[0]);
    // Reset input so choosing the same filename again still triggers onChange
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelected(e.dataTransfer?.files?.[0]);
  };

  const handleGenerateImage = async () => {
    const trimmedPrompt = imagePrompt.trim();
    if (!trimmedPrompt) {
      setErrorMessage('Please enter a prompt describing the image you want to generate.');
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/changeImage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          slide: currentSlide,
          theme,
          topic,
        }),
      });

      if (!res.ok) {
        let errText = `Server returned HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson && errJson.error) errText = errJson.error;
        } catch {
          // ignore parse errors
        }
        throw new Error(errText);
      }

      const data = await res.json();
      if (data && data.success && data.imageUrl) {
        setGeneratedResult({
          imageUrl: data.imageUrl,
          fallbackImageUrl: data.fallbackImageUrl || '',
          imageBytes: data.imageBytes || null,
          imagePrompt: data.imagePrompt || trimmedPrompt,
          source: data.source || 'ai',
        });
        setSourceMode('ai');
      } else {
        throw new Error(data?.error || 'Backend did not return a generated image.');
      }
    } catch (err) {
      console.error('[ReplaceVisualsView] Error generating image:', err);
      setErrorMessage(
        err.message ||
          'Failed to generate new image. Make sure the backend server is running on port 3000.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (sourceMode === 'upload' && uploadedPreviewUrl) {
      onReplaceVisual({
        visual: 'ui-card',
        customImageUrl: uploadedPreviewUrl,
        visualType: 'image',
        needsImage: true,
        visualReplaced: true,
      });
    } else if (sourceMode === 'ai' && generatedResult?.imageUrl) {
      onReplaceVisual({
        visual: currentSlide?.visual || 'ui-card',
        customImageUrl: '',
        imageUrl: generatedResult.imageUrl,
        fallbackImageUrl: generatedResult.fallbackImageUrl,
        imageBytes: generatedResult.imageBytes,
        imagePrompt: generatedResult.imagePrompt,
        visualType: 'image',
        needsImage: true,
        visualReplaced: true,
      });
    } else if (sourceMode === 'preset') {
      onReplaceVisual({
        visual: selectedPreset,
        customImageUrl: '',
        imageUrl: '',
        fallbackImageUrl: '',
        visualReplaced: true,
      });
    }
    onBack();
  };

  // Determine preview props cleanly based on active sourceMode
  const previewCustomUrl = sourceMode === 'upload' ? uploadedPreviewUrl : '';
  const previewImageUrl =
    sourceMode === 'ai'
      ? generatedResult?.imageUrl || ''
      : sourceMode === 'existing'
      ? currentSlide?.imageUrl || ''
      : '';
  const previewFallbackUrl =
    sourceMode === 'ai'
      ? generatedResult?.fallbackImageUrl || ''
      : sourceMode === 'existing'
      ? currentSlide?.fallbackImageUrl || ''
      : '';

  const previewBadgeLabel =
    sourceMode === 'ai'
      ? 'AI Generated'
      : sourceMode === 'upload'
      ? 'Uploaded from PC'
      : sourceMode === 'existing'
      ? 'Current Slide Image'
      : 'Preset Visual';

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <SubScreenHeader title="Replace Visuals" onBack={onBack} />

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pt-3 pb-4 space-y-3.5">
        {/* Live Preview of Selected Slide Visual */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--sf-text-muted)]">
              Visual Preview
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] text-[10px] font-bold">
              {previewBadgeLabel}
            </span>
          </div>
          <div className="relative h-[124px] w-full rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)] p-1.5 overflow-hidden">
            <VisualArtwork
              visual={selectedPreset}
              customImageUrl={previewCustomUrl}
              imageUrl={previewImageUrl}
              fallbackImageUrl={previewFallbackUrl}
              compact
            />
            {isGenerating && (
              <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 z-20 rounded-2xl">
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span className="text-[11.5px] font-semibold text-white">
                  Generating image with AI...
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-[var(--sf-surface-2)] border border-[var(--sf-border)]">
          {VISUAL_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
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

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-[12px] flex items-start justify-between gap-2">
            <span className="font-medium leading-snug">⚠️ {errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-red-300 hover:text-white font-bold px-1 shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {activeTab === 'ai-upload' ? (
          <div className="space-y-3.5">
            {/* Option 1: Upload from Local PC */}
            <div className="p-3 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-bold text-[var(--sf-text)]">
                  Upload from Computer
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  {uploadedFileName && (
                    <span className="text-[10.5px] font-medium text-[var(--sf-text-muted)] truncate max-w-[115px]">
                      {uploadedFileName}
                    </span>
                  )}
                  {uploadedPreviewUrl && sourceMode !== 'upload' && (
                    <button
                      type="button"
                      onClick={() => setSourceMode('upload')}
                      className="text-[10.5px] font-semibold text-[var(--sf-accent-text)] hover:underline shrink-0 cursor-pointer"
                    >
                      Use uploaded
                    </button>
                  )}
                </div>
              </div>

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
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`w-full py-3.5 px-3 rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  isDragging
                    ? 'border-[var(--sf-accent)] bg-[var(--sf-surface-active)]'
                    : sourceMode === 'upload' && uploadedPreviewUrl
                    ? 'border-[var(--sf-accent-soft-border)] bg-[var(--sf-accent-soft)]'
                    : 'border-[var(--sf-border-strong)] bg-[var(--sf-surface-2)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)]'
                }`}
              >
                <UploadIcon className="w-5 h-5 text-[var(--sf-accent-text)]" />
                <span className="text-[12.5px] font-semibold text-[var(--sf-text)]">
                  {uploadedPreviewUrl ? 'Choose another image from PC' : 'Click or drag image from your PC'}
                </span>
                <span className="text-[10.5px] text-[var(--sf-text-muted)]">
                  PNG, JPG, WEBP, SVG up to 10 MB
                </span>
              </button>
            </div>

            {/* Option 2: Generate New Image from AI Prompt */}
            <div className="p-3 rounded-2xl border border-[var(--sf-accent-soft-border)] bg-[var(--sf-surface-active)] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <SparklesIcon className="w-4 h-4 text-[var(--sf-accent-text)]" />
                  <span className="text-[12.5px] font-bold text-[var(--sf-text)]">
                    Generate Image with Prompt
                  </span>
                </div>
                {generatedResult && (
                  <button
                    type="button"
                    onClick={() => setSourceMode('ai')}
                    className="text-[10.5px] font-semibold text-[var(--sf-accent-text)] hover:underline cursor-pointer"
                  >
                    Use AI result
                  </button>
                )}
              </div>

              <div className="relative rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20 transition-all">
                <textarea
                  id="replaceVisualPrompt"
                  rows={3}
                  maxLength={500}
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                  disabled={isGenerating}
                  placeholder="Describe the new image for this slide (e.g. Clean editorial photo of coral reefs at sunset, cinematic lighting, 3:2)..."
                  className="w-full resize-none bg-transparent px-3 pt-2.5 pb-6 text-[12.5px] leading-[1.4] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none disabled:opacity-60"
                />
                <span className="absolute right-3 bottom-1.5 text-[10.5px] font-medium text-[var(--sf-text-faint)]">
                  {imagePrompt.length} / 500
                </span>
              </div>

              <button
                type="button"
                disabled={isGenerating || !imagePrompt.trim()}
                onClick={handleGenerateImage}
                className="w-full py-2.5 px-3 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-accent-soft-border)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-accent-soft)] text-[var(--sf-accent-text)] text-[12.5px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[var(--sf-accent-text)]/30 border-t-[var(--sf-accent-text)] rounded-full animate-spin" />
                    <span>Generating New Image...</span>
                  </>
                ) : (
                  <>
                    <SparklesIcon className="w-4 h-4" />
                    <span>{generatedResult ? 'Regenerate Image' : 'Generate Image'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Search Input */}
            <div className="relative">
              <SearchIcon className="w-4 h-4 text-[var(--sf-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search presets & illustrations..."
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

            {/* Preset Artwork Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              {filteredImages.map((item) => {
                const isSelected = sourceMode === 'preset' && selectedPreset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(item.id);
                      setSourceMode('preset');
                    }}
                    title={item.label}
                    style={isSelected ? { boxShadow: 'var(--sf-shadow-active)' } : undefined}
                    className={`relative h-[92px] rounded-2xl p-1 transition-all cursor-pointer ${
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

            {/* Quick Icons */}
            <div className="grid grid-cols-3 gap-2">
              {filteredIcons.map((item) => {
                const Icon = item.icon;
                const isSelected = sourceMode === 'preset' && selectedPreset === item.id;
                return (
                  <button
                    key={`icon-${item.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(item.id);
                      setSourceMode('preset');
                    }}
                    className={`relative flex flex-col items-center justify-center gap-1 py-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] border-[1.5px]'
                        : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                    }`}
                  >
                    <Icon className="w-5 h-5 text-[var(--sf-accent-text)]" />
                    <span className="text-[10.5px] font-semibold text-[var(--sf-text)]">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Primary CTA */}
      <div className="shrink-0 px-4 pt-2.5 pb-4 bg-[var(--sf-bg)] border-t border-[var(--sf-border-subtle)] transition-colors">
        <button
          type="button"
          disabled={isGenerating}
          onClick={handleApply}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <CheckIcon className="w-4 h-4" />
          <span>Replace Visual</span>
        </button>
      </div>
    </div>
  );
}
