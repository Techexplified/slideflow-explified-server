import { useState, useRef } from 'react';
import {
  CheckIcon,
  CloseIcon,
  DocumentIcon,
  DocxBadgeIcon,
  FigmaMonoIcon,
  GridIcon,
  ImageIcon,
  LayersIcon,
  PdfBadgeIcon,
  SmartContentIcon,
  SparklesIcon,
  UploadIcon,
} from './Icons';
import CustomSelect from './CustomSelect';
import { EXAMPLE_PROMPTS } from '../data/mockSlides';
import {
  DEFAULT_GENERATE_SLIDES,
  MAX_DOCUMENT_BYTES,
  clampGenerateSlideCount,
  getUtf8ByteLength,
  truncateTextToMaxBytes,
  validateDocumentFile,
} from '../utils/exportSlideHelpers';
import { API_BASE_URL } from '../config/api';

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
];

export const SLIDE_COUNT_OPTIONS = [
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
    badge: 'Best',
    icon: <span className="text-[11px] font-extrabold">8</span>,
  },
  {
    value: 10,
    label: '10 Slides',
    description: 'Max 8 slides for now',
    badge: 'Disabled',
    disabled: true,
    icon: <span className="text-[11px] font-extrabold">10</span>,
  },
  {
    value: 12,
    label: '12 Slides',
    description: 'Max 8 slides for now',
    badge: 'Disabled',
    disabled: true,
    icon: <span className="text-[11px] font-extrabold">12</span>,
  },
  {
    value: 15,
    label: '15 Slides',
    description: 'Max 8 slides for now',
    badge: 'Disabled',
    disabled: true,
    icon: <span className="text-[11px] font-extrabold">15</span>,
  },
];

const SLIDE_LAYOUT_OPTIONS = [
  {
    value: 'auto',
    label: 'Auto',
    description: 'AI decides for each slide',
    badge: 'Smart',
    icon: (
      <svg className="w-5 h-4" viewBox="0 0 24 18" fill="none">
        <rect x="0.5" y="0.5" width="23" height="17" rx="3" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
        <path d="M12 4L13.2 7.8L17 9L13.2 10.2L12 14L10.8 10.2L7 9L10.8 7.8L12 4Z" fill="currentColor" />
        <circle cx="5" cy="5" r="1" fill="currentColor" fillOpacity="0.8" />
        <circle cx="19" cy="13" r="1" fill="currentColor" fillOpacity="0.8" />
      </svg>
    ),
  },
  {
    value: 'title-only',
    label: 'Title Only',
    description: 'Headline and subtitle',
    icon: (
      <svg className="w-5 h-4" viewBox="0 0 24 18" fill="none">
        <rect x="0.5" y="0.5" width="23" height="17" rx="3" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
        <rect x="4" y="6" width="16" height="2.5" rx="1.25" fill="currentColor" />
        <rect x="6.5" y="10.5" width="11" height="1.8" rx="0.9" fill="currentColor" fillOpacity="0.6" />
      </svg>
    ),
  },
  {
    value: 'title-image',
    label: 'Title + Image',
    description: 'Headline & hero visual',
    icon: (
      <svg className="w-5 h-4" viewBox="0 0 24 18" fill="none">
        <rect x="0.5" y="0.5" width="23" height="17" rx="3" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
        <rect x="3" y="4.5" width="8" height="2" rx="1" fill="currentColor" />
        <rect x="3" y="8" width="7" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.6" />
        <rect x="3" y="11" width="5.5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
        <rect x="12.5" y="3.5" width="8.5" height="11" rx="1.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
        <circle cx="15" cy="6.5" r="1" fill="currentColor" fillOpacity="0.9" />
        <path d="M13.5 13L16 9.5L18.5 13H13.5Z" fill="currentColor" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    value: 'two-column',
    label: 'Two Column',
    description: 'Side-by-side columns',
    icon: (
      <svg className="w-5 h-4" viewBox="0 0 24 18" fill="none">
        <rect x="0.5" y="0.5" width="23" height="17" rx="3" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
        <rect x="3" y="4.5" width="7.5" height="2" rx="1" fill="currentColor" />
        <rect x="3" y="8" width="7.5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.6" />
        <rect x="3" y="11" width="5.5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
        <rect x="13.5" y="4.5" width="7.5" height="2" rx="1" fill="currentColor" />
        <rect x="13.5" y="8" width="7.5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.6" />
        <rect x="13.5" y="11" width="5.5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
      </svg>
    ),
  },
  {
    value: 'image-left',
    label: 'Image Left',
    description: 'Visual on left, copy on right',
    icon: (
      <svg className="w-5 h-4" viewBox="0 0 24 18" fill="none">
        <rect x="0.5" y="0.5" width="23" height="17" rx="3" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
        <rect x="3" y="3.5" width="8.5" height="11" rx="1.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
        <circle cx="5.5" cy="6.5" r="1" fill="currentColor" fillOpacity="0.9" />
        <path d="M4 13L6.5 9.5L9 13H4Z" fill="currentColor" fillOpacity="0.9" />
        <rect x="13.5" y="4.5" width="7.5" height="2" rx="1" fill="currentColor" />
        <rect x="13.5" y="8" width="6.5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.6" />
        <rect x="13.5" y="11" width="5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
      </svg>
    ),
  },
  {
    value: 'image-right',
    label: 'Image Right',
    description: 'Copy on left, visual on right',
    icon: (
      <svg className="w-5 h-4" viewBox="0 0 24 18" fill="none">
        <rect x="0.5" y="0.5" width="23" height="17" rx="3" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
        <rect x="3" y="4.5" width="7.5" height="2" rx="1" fill="currentColor" />
        <rect x="3" y="8" width="6.5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.6" />
        <rect x="3" y="11" width="5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
        <rect x="12.5" y="3.5" width="8.5" height="11" rx="1.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
        <circle cx="15" cy="6.5" r="1" fill="currentColor" fillOpacity="0.9" />
        <path d="M13.5 13L16 9.5L18.5 13H13.5Z" fill="currentColor" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    value: 'three-column',
    label: 'Three Column',
    description: '3 balanced content columns',
    icon: (
      <svg className="w-5 h-4" viewBox="0 0 24 18" fill="none">
        <rect x="0.5" y="0.5" width="23" height="17" rx="3" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
        <rect x="2.5" y="4.5" width="4.8" height="2" rx="0.8" fill="currentColor" />
        <rect x="2.5" y="8" width="4.8" height="1.5" rx="0.6" fill="currentColor" fillOpacity="0.6" />
        <rect x="2.5" y="11" width="3.5" height="1.5" rx="0.6" fill="currentColor" fillOpacity="0.4" />
        <rect x="9.6" y="4.5" width="4.8" height="2" rx="0.8" fill="currentColor" />
        <rect x="9.6" y="8" width="4.8" height="1.5" rx="0.6" fill="currentColor" fillOpacity="0.6" />
        <rect x="9.6" y="11" width="3.5" height="1.5" rx="0.6" fill="currentColor" fillOpacity="0.4" />
        <rect x="16.7" y="4.5" width="4.8" height="2" rx="0.8" fill="currentColor" />
        <rect x="16.7" y="8" width="4.8" height="1.5" rx="0.6" fill="currentColor" fillOpacity="0.6" />
        <rect x="16.7" y="11" width="3.5" height="1.5" rx="0.6" fill="currentColor" fillOpacity="0.4" />
      </svg>
    ),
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
  docFile = null,
  onDocFileChange = () => {},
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
  isGenerating = false,
  generateError = null,
  onGenerate,
  selectedFrames = [],
  onSyncSelection,
  onSelectAllPageFrames,
  onRemoveFrame,
  onFocusFrame,
}) {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [docDragOver, setDocDragOver] = useState(false);
  const [docError, setDocError] = useState(null);
  const [showExtractedPreview, setShowExtractedPreview] = useState(false);
  const fileInputRef = useRef(null);

  const isLight = uiMode === 'light';

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    const validation = validateDocumentFile(file);
    if (!validation.valid) {
      setDocError(validation.error);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setDocError(null);
    const { isPdf, isDocx, isText } = validation;

    onDocFileChange({
      name: file.name,
      size: file.size,
      type: isPdf ? 'pdf' : isDocx ? 'docx' : 'text',
      mimeType: file.type || '',
      base64: '',
      text: '',
      isParsing: true,
      wordCount: null,
      error: null,
    });

    if (isText) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        if (getUtf8ByteLength(text) > MAX_DOCUMENT_BYTES) {
          setDocError('File exceeds the 1MB limit. Please upload a file up to 1MB.');
          onDocFileChange(null);
          return;
        }
        const words = text.split(/\s+/).filter(Boolean).length;
        onDocFileChange({
          name: file.name,
          size: file.size,
          type: 'text',
          mimeType: 'text/plain',
          base64: '',
          text,
          isParsing: false,
          wordCount: words,
          error: null,
        });
      };
      reader.readAsText(file);
      return;
    }

    // For PDF and DOCX: read as base64 and parse on backend
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64Data = e.target.result;
      try {
        const res = await fetch(`${API_BASE_URL}/api/presentation/parse-document`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            base64: base64Data,
            mimeType: file.type,
            filename: file.name,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.text) {
            onDocFileChange({
              name: file.name,
              size: file.size,
              type: isPdf ? 'pdf' : 'docx',
              mimeType: file.type,
              base64: base64Data,
              text: data.text,
              wordCount: data.wordCount,
              isParsing: false,
              error: null,
            });
            return;
          }
        }
        throw new Error('Document extraction failed');
      } catch (err) {
        console.warn('Document parse error:', err);
        onDocFileChange({
          name: file.name,
          size: file.size,
          type: isPdf ? 'pdf' : 'docx',
          mimeType: file.type,
          base64: base64Data,
          text: '',
          isParsing: false,
          error: 'Could not automatically extract text. The full document will still be parsed by the server.',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearDocFile = () => {
    setDocError(null);
    onDocFileChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTryExample = () => {
    const nextIdx = (exampleIdx + 1) % EXAMPLE_PROMPTS.length;
    setExampleIdx(nextIdx);
    onPromptChange(EXAMPLE_PROMPTS[nextIdx]);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pt-3 pb-4 space-y-4">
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
              {/* <button
                type="button"
                onClick={handleTryExample}
                className="text-[12px] font-semibold text-[var(--sf-accent-text)] hover:opacity-80 transition-opacity cursor-pointer"
              >
                Try example
              </button> */}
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
          <div className="space-y-3">
            {selectedFrames && selectedFrames.length > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-[var(--sf-text)]">
                      Selected Frames ({selectedFrames.length})
                    </span>
                    <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Synced
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onSyncSelection}
                    className="text-[11px] font-semibold text-[var(--sf-accent-text)] hover:underline flex items-center gap-1 cursor-pointer"
                    title="Refresh selection from canvas"
                  >
                    <span>↻</span>
                    <span>Sync</span>
                  </button>
                </div>

                {/* Scrollable list of frame cards */}
                <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {selectedFrames.map((frame, idx) => (
                    <div
                      key={frame.id || idx}
                      onClick={() => onFocusFrame?.(frame.id)}
                      className="group relative flex items-center gap-2.5 p-2 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-active)] transition-all cursor-pointer shadow-xs"
                      title="Click to focus on canvas"
                    >
                      {/* Thumbnail or Icon */}
                      <div className="w-12 h-12 rounded-lg shrink-0 overflow-hidden bg-[var(--sf-surface-active)] border border-[var(--sf-border)] flex items-center justify-center">
                        {frame.thumbnail ? (
                          <img
                            src={frame.thumbnail}
                            alt={frame.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FigmaMonoIcon className="w-5 h-5 text-[var(--sf-accent-text)] opacity-70" />
                        )}
                      </div>

                      {/* Screen details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-bold text-[var(--sf-text)] truncate">
                            {frame.displayName || frame.name || `Screen ${idx + 1}`}
                          </span>
                          {frame.isImage && (
                            <span className="text-[8.5px] font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.2 rounded shrink-0">
                              Image Frame
                            </span>
                          )}
                          {frame.width && frame.height && (
                            <span className="text-[9px] font-medium text-[var(--sf-text-faint)] bg-[var(--sf-surface-active)] px-1.5 py-0.2 rounded border border-[var(--sf-border)] shrink-0">
                              {frame.width}×{frame.height}
                            </span>
                          )}
                        </div>
                        {frame.textSnippet ? (
                          <p className="text-[10px] text-[var(--sf-text-muted)] truncate mt-0.5" title={frame.textSnippet}>
                            {frame.textSnippet}
                          </p>
                        ) : (
                          <p className="text-[10px] text-[var(--sf-accent-text)]/80 italic mt-0.5">
                            {frame.isImage ? '🖼️ Visual design screenshot' : 'Canvas screen ready'}
                          </p>
                        )}
                      </div>

                      {/* Remove Button */}
                      {onRemoveFrame && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveFrame(frame.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-[var(--sf-text-faint)] hover:text-red-400 hover:bg-red-500/10 transition-all shrink-0 cursor-pointer"
                          title="Exclude this screen"
                        >
                          <CloseIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Optional Guidance Prompt */}
                <div className="mt-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11.5px] font-semibold text-[var(--sf-text)]">
                      {selectedFrames.some((f) => f.isImage || !f.textSnippet)
                        ? 'Screen Topic / Context (Recommended)'
                        : 'Additional Context (Optional)'}
                    </span>
                    <span className="text-[10px] text-[var(--sf-text-faint)]">
                      {prompt.length} / 500
                    </span>
                  </div>
                  <textarea
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    placeholder={
                      selectedFrames.some((f) => f.isImage || !f.textSnippet)
                        ? 'Describe what this image screen is (e.g. Nike product landing page with hero red shoe and buy CTA)...'
                        : 'e.g. Design critique highlighting value proposition, CTA, and UX flow...'
                    }
                    rows={2}
                    className="w-full text-[12px] rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] p-2.5 text-[var(--sf-text)] placeholder:text-[var(--sf-text-faint)] focus:outline-none focus:border-[var(--sf-accent)] resize-none transition-all"
                  />
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[13px] font-bold text-[var(--sf-text)]">Selected Figma Frames</span>
                  <span className="text-[11px] font-semibold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                    0 Selected
                  </span>
                </div>
                <div className="rounded-xl border border-dashed border-[var(--sf-border-hover)] bg-[var(--sf-surface-active)]/50 px-4 py-5 text-center flex flex-col items-center justify-center">
                  <div className="w-10 h-10 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-accent-text)] mb-2 shadow-xs">
                    <FigmaMonoIcon className="w-5 h-5" />
                  </div>
                  <p className="text-[13px] font-bold text-[var(--sf-text)]">
                    Select frames on your Figma canvas
                  </p>
                  <p className="text-[11px] text-[var(--sf-text-muted)] mt-1 max-w-[280px]">
                    Click or drag-select frames on your canvas, and SlideFlow will capture them automatically.
                  </p>

                  <div className="flex items-center gap-2 mt-3.5">
                    <button
                      type="button"
                      onClick={onSyncSelection}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--sf-surface)] border border-[var(--sf-border)] hover:border-[var(--sf-border-hover)] text-[var(--sf-text)] hover:bg-[var(--sf-surface-active)] transition-all shadow-xs cursor-pointer"
                    >
                      ↻ Sync Selection
                    </button>
                    <button
                      type="button"
                      onClick={onSelectAllPageFrames}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] hover:bg-[var(--sf-accent-soft)]/80 transition-all shadow-xs cursor-pointer"
                    >
                      ⚡ Select All on Page
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {inputSource === 'document' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-[var(--sf-text)]">
                Document Source (DOCX or PDF)
              </span>
              <span className="text-[11px] font-medium text-[var(--sf-text-muted)]">
                Smart text extraction
              </span>
            </div>

            {/* Hidden Input */}
            <input
              ref={fileInputRef}
              type="file" 
              accept=".docx,.pdf,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
            />

            {!docFile ? (
              /* Dropzone */
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDocDragOver(true);
                }}
                onDragLeave={() => setDocDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDocDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFileSelect(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-2xl border-2 border-dashed p-4 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 ${
                  docDragOver
                    ? 'border-[var(--sf-accent)] bg-[var(--sf-accent-soft)]'
                    : 'border-[var(--sf-border)] hover:border-[var(--sf-border-hover)] bg-[var(--sf-surface)]/60 hover:bg-[var(--sf-surface)]'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--sf-surface-active)] border border-[var(--sf-border)] flex items-center justify-center text-[var(--sf-accent-text)] shadow-sm">
                  <UploadIcon className="w-5 h-5" />
                </div>

                <div>
                  <p className="text-[13px] font-bold text-[var(--sf-text)]">
                    Upload your Word or PDF file
                  </p>
                  <p className="text-[11px] text-[var(--sf-text-muted)] mt-0.5">
                    Drag and drop, or <span className="text-[var(--sf-accent-text)] font-semibold">browse computer</span>
                  </p>
                </div>

                {/* Badges for DOCX and PDF */}
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/25 text-blue-500 text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    DOCX
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-500 text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    PDF
                  </span>
                  <span className="text-[10.5px] text-[var(--sf-text-faint)]">
                    Up to 1MB
                  </span>
                </div>
              </div>
            ) : (
              /* Uploaded File Card */
              <div className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[var(--sf-surface-active)] border border-[var(--sf-border)] flex items-center justify-center shrink-0">
                      {docFile.type === 'pdf' ? (
                        <PdfBadgeIcon className="w-6 h-6" />
                      ) : (
                        <DocxBadgeIcon className="w-6 h-6" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-bold text-[var(--sf-text)] truncate max-w-[220px]">
                        {docFile.name}
                      </div>
                      <div className="text-[10.5px] text-[var(--sf-text-muted)] flex items-center gap-1.5 mt-0.5">
                        <span>{formatFileSize(docFile.size)}</span>
                        <span>•</span>
                        {docFile.isParsing ? (
                          <span className="text-[var(--sf-accent-text)] font-semibold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full border-2 border-current border-t-transparent animate-spin" />
                            Extracting text...
                          </span>
                        ) : docFile.wordCount ? (
                          <span className="text-emerald-500 font-semibold">
                            {docFile.wordCount} words extracted
                          </span>
                        ) : (
                          <span>Ready</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleClearDocFile}
                    title="Remove file"
                    className="w-7 h-7 rounded-lg hover:bg-[var(--sf-surface-active)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <CloseIcon className="w-3.5 h-3.5" />
                  </button>
                </div>

                {docFile.error && (
                  <div className="text-[11px] text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-lg">
                    {docFile.error}
                  </div>
                )}
              </div>
            )}

            {docError && (
              <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-[11px] font-medium leading-snug">
                {docError}
              </div>
            )}

            {/* Extracted Text / Notes Editor */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-[var(--sf-text-muted)]">
                  {docFile ? 'Presentation Focus & Instructions (Optional)' : 'Or paste document text directly:'}
                </span>
                <span className="text-[10.5px] text-[var(--sf-text-faint)]">
                  {prompt.length} chars
                </span>
              </div>
              <div className="rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface)] focus-within:border-[var(--sf-accent)] p-2.5">
                <textarea
                  rows={2}
                  value={prompt}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    if (getUtf8ByteLength(nextVal) > MAX_DOCUMENT_BYTES) {
                      setDocError('Pasted text exceeds the 1MB limit.');
                      onPromptChange(truncateTextToMaxBytes(nextVal, MAX_DOCUMENT_BYTES));
                    } else {
                      if (docError) setDocError(null);
                      onPromptChange(nextVal);
                    }
                  }}
                  placeholder={
                    docFile
                      ? 'e.g. Focus on product features, market traction, and pricing (or leave blank to summarize whole doc)...'
                      : 'Paste your PRD, report, or outline text here...'
                  }
                  className="w-full resize-none bg-transparent text-[12px] leading-[1.45] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
                />
              </div>

              {/* Collapsible preview of extracted document text */}
              {docFile && docFile.text && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => setShowExtractedPreview((prev) => !prev)}
                    className="text-[10.5px] font-bold text-[var(--sf-accent-text)] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{showExtractedPreview ? '▾ Hide' : '▸ View'} Extracted Document Text ({docFile.wordCount || 0} words)</span>
                  </button>
                  {showExtractedPreview && (
                    <div className="mt-1.5 p-2 rounded-lg bg-[var(--sf-surface-active)] border border-[var(--sf-border)] text-[10.5px] leading-relaxed text-[var(--sf-text-muted)] max-h-36 overflow-y-auto whitespace-pre-wrap font-mono">
                      {docFile.text}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {inputSource === 'template' && (
          <div className="space-y-3">
            <div>
              <span className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
                Choose a Template
              </span>
              <div className="grid grid-cols-3 gap-2">
                {TEMPLATES.map((tpl) => {
                  const active = presentationType === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onPresentationTypeChange(tpl.id)}
                      className={`text-left p-2 rounded-xl border transition-all cursor-pointer relative ${
                        active
                          ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] ring-1 ring-[var(--sf-accent)]'
                          : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <div className="text-[11.5px] font-bold text-[var(--sf-text)] leading-tight">{tpl.name}</div>
                        <div
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? 'bg-[var(--sf-accent)] border-[var(--sf-accent)] text-white'
                              : 'border-[var(--sf-border)] bg-[var(--sf-bg)]'
                          }`}
                        >
                          {active && <CheckIcon className="w-2 h-2" />}
                        </div>
                      </div>
                      <div className="text-[9.5px] text-[var(--sf-text-muted)] line-clamp-2 leading-tight">{tpl.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prompt Input Box for Selected Template */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="templateTopicPrompt" className="text-[13px] font-bold text-[var(--sf-text)]">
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
                  id="templateTopicPrompt"
                  rows={3}
                  maxLength={500}
                  value={prompt}
                  onChange={(e) => onPromptChange(e.target.value)}
                  placeholder={
                    presentationType === 'case'
                      ? 'Describe your UX project, research insights, problem, and solution...'
                      : presentationType === 'client'
                      ? 'Describe the sprint work, deliverables, metrics, and milestones...'
                      : 'Describe your startup, product value proposition, target market...'
                  }
                  className="w-full resize-none bg-transparent px-3.5 pt-3 pb-6 text-[13px] leading-[1.45] text-[var(--sf-text)] placeholder:text-[var(--sf-placeholder)] focus:outline-none"
                />
                <span className="absolute right-3 bottom-2 text-[11px] font-medium text-[var(--sf-text-faint)]">
                  {prompt.length} / 500
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Number of Slides & Slide Layout (Slide Layout hidden for Template feature: LLM decides layout) */}
        <div className={`grid ${inputSource === 'template' ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
          <div>
            <label htmlFor="slideCount" className="block text-[13px] font-bold text-[var(--sf-text)] mb-1.5">
              Number of Slides
            </label>
            <CustomSelect
              id="slideCount"
              value={clampGenerateSlideCount(slideCount, DEFAULT_GENERATE_SLIDES)}
              options={SLIDE_COUNT_OPTIONS}
              onChange={(val) => onSlideCountChange(clampGenerateSlideCount(val, DEFAULT_GENERATE_SLIDES))}
              headerLabel="Slide Count"
              leadingIcon={<LayersIcon className="w-4 h-4" />}
              renderTriggerValue={(opt) => (
                <span className="flex items-baseline gap-1">
                  <span>{opt?.value}</span>
                  <span className="text-[11.5px] font-medium text-[var(--sf-text-muted)]">slides</span>
                </span>
              )}
              align="left"
              menuClassName="min-w-[222px]"
            />
          </div>

          {inputSource !== 'template' && (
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
          )}
        </div>

        {/* Theme Selector */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-bold text-[var(--sf-text)]">Theme</span>
            {/* <button
              type="button"
              onClick={() => onThemeChange(theme === 'dark' ? 'auto' : 'dark')}
              className="text-[12px] font-semibold text-[var(--sf-accent-text)] hover:opacity-80 transition-opacity cursor-pointer"
            >
              View all
            </button> */}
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
              const isDisabledForTemplate = feat.key === 'designMatch' && inputSource === 'template';
              return (
                <div
                  key={feat.key}
                  aria-disabled={isDisabledForTemplate || undefined}
                  style={{
                    backgroundColor: 'var(--sf-feature-card)',
                    borderColor: isDisabledForTemplate ? 'var(--sf-border)' : 'var(--sf-feature-card-border)',
                  }}
                  className={`flex flex-col items-center text-center px-2 py-2.5 rounded-xl border select-none transition-opacity ${
                    isDisabledForTemplate
                      ? 'opacity-45 cursor-not-allowed'
                      : 'shadow-[0_2px_10px_rgba(124,58,237,0.12)]'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 mb-1.5 ${
                      isDisabledForTemplate ? 'text-[var(--sf-text-faint)]' : 'text-[var(--sf-accent-text)]'
                    }`}
                  />
                  <span className="text-[11.5px] font-bold text-[var(--sf-text)] leading-tight">
                    {feat.title}
                  </span>
                  <span className="text-[10px] text-[var(--sf-text-muted)] leading-tight mt-0.5">
                    {isDisabledForTemplate ? 'Disabled for templates' : feat.desc}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Primary CTA */}
      <div className="shrink-0 px-4 pt-2.5 pb-4 bg-[var(--sf-bg)] border-t border-[var(--sf-border-subtle)] transition-colors">
        {generateError && (
          <div className="mb-2.5 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-[11.5px] font-medium leading-snug flex items-start gap-2">
            <span className="shrink-0 text-[13px] leading-tight">⚠️</span>
            <span className="flex-1">{generateError}</span>
          </div>
        )}

        {isGenerating && (
          <div className="mb-2.5 px-3 py-2 rounded-xl bg-purple-500/10 border border-purple-500/25 text-[var(--sf-accent-text)] text-[11.5px] font-semibold leading-snug flex items-center gap-2 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-[var(--sf-accent)] animate-ping shrink-0" />
            <span className="truncate">
              {inputSource === 'frames'
                ? 'AI is analyzing your screens and creating matching slide blueprints...'
                : 'AI is creating your story arc and visual blueprints...'}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] hover:brightness-110 active:scale-[0.99] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(124,58,237,0.42)] ring-1 ring-white/15 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          {isGenerating ? (
            <>
              <span className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin shrink-0" />
              <span>{inputSource === 'frames' ? 'Analyzing Frames & Generating...' : 'Generating Slides...'}</span>
            </>
          ) : (
            <>
              <SparklesIcon className="w-5 h-5" />
              <span>{inputSource === 'frames' ? 'Generate from Frames' : 'Generate Slides'}</span>
              <span className="text-[17px] leading-none">→</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
