import { useEffect, useRef, useState } from 'react';
import TopBar from './components/TopBar';
import CreateTab from './components/CreateTab';
import PreviewTab from './components/PreviewTab';
import ExportTab from './components/ExportTab';
import EditContentView from './components/preview/EditContentView';
import ChangeLayoutView from './components/preview/ChangeLayoutView';
import ReplaceVisualsView from './components/preview/ReplaceVisualsView';
import DesignMatchView from './components/preview/DesignMatchView';
import { EXAMPLE_PROMPTS, INITIAL_SLIDES } from './data/mockSlides';
import {
  DEFAULT_GENERATE_SLIDES,
  MAX_GENERATE_SLIDES,
  clampGenerateSlideCount,
  isPresetTemplateDeck,
} from './utils/exportSlideHelpers';

const API_BASE_URL = 'http://localhost:3000';

export default function App() {
  const [uiMode, setUiMode] = useState('dark');
  const [activeTab, setActiveTab] = useState('create');
  const [previewSubView, setPreviewSubView] = useState(null);
  const [isPinned, setIsPinned] = useState(false);

  // Create tab state
  const [inputSource, setInputSource] = useState('prompt');
  const [prompt, setPrompt] = useState(EXAMPLE_PROMPTS[0]);
  const [docFile, setDocFile] = useState(null);
  const [slideCount, setSlideCount] = useState(DEFAULT_GENERATE_SLIDES);
  const inputSourceRef = useRef(inputSource);
  inputSourceRef.current = inputSource;
  const hasUserSetSlideCountRef = useRef(false);
  const [slideLayout, setSlideLayout] = useState('auto');
  const [theme, setTheme] = useState('auto');
  const [presentationType, setPresentationType] = useState('pitch');
  const [customType, setCustomType] = useState('');
  const [v2Features, setV2Features] = useState({
    designMatch: true,
    smartContent: true,
    autoVisuals: true,
  });

  // Generation loading & error state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState(null);

  // Figma Frames selection & document styles state
  const [selectedFrames, setSelectedFrames] = useState([]);
  const [figmaColors, setFigmaColors] = useState([]);
  const [figmaFonts, setFigmaFonts] = useState([]);

  // Preview & Export state
  const [slides, setSlides] = useState(INITIAL_SLIDES);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedExport, setSelectedExport] = useState('figma');

  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', uiMode === 'light');
  }, [uiMode]);

  useEffect(() => {
    const handlePluginMessage = (event) => {
      const msg = event.data?.pluginMessage;
      if (!msg) return;

      if (msg.type === 'selection-change') {
        const frames = msg.frames || [];
        setSelectedFrames(frames);

        // Suggest slide count only when generating from frames and before manual override,
        // snapped to valid dropdown options [4, 6, 8] so UI & API stay in sync.
        if (frames.length > 0 && inputSourceRef.current === 'frames' && !hasUserSetSlideCountRef.current) {
          const suggestedCount = clampGenerateSlideCount(Math.max(4, frames.length + 2), DEFAULT_GENERATE_SLIDES);
          setSlideCount((prev) => clampGenerateSlideCount(prev < suggestedCount ? suggestedCount : prev));
        }
      } else if (msg.type === 'figma-colors' && Array.isArray(msg.colors)) {
        setFigmaColors(msg.colors);
      } else if (msg.type === 'figma-fonts' && Array.isArray(msg.fonts)) {
        setFigmaFonts(msg.fonts);
      }
    };

    window.addEventListener('message', handlePluginMessage);
    // Request initial selection and document styles from Figma canvas
    parent.postMessage({ pluginMessage: { type: 'request-selection' } }, '*');
    parent.postMessage({ pluginMessage: { type: 'request-figma-colors' } }, '*');
    parent.postMessage({ pluginMessage: { type: 'request-figma-fonts' } }, '*');

    return () => window.removeEventListener('message', handlePluginMessage);
  }, []);

  const handleSyncSelection = () => {
    parent.postMessage({ pluginMessage: { type: 'request-selection' } }, '*');
  };

  const handleSelectAllPageFrames = () => {
    parent.postMessage({ pluginMessage: { type: 'select-page-frames' } }, '*');
  };

  const handleRemoveFrame = (frameId) => {
    setSelectedFrames((prev) => prev.filter((f) => f.id !== frameId));
  };

  const handleFocusFrame = (frameId) => {
    parent.postMessage({ pluginMessage: { type: 'focus-frame', frameId } }, '*');
  };

  const currentSlide = slides[activeSlideIndex] || slides[0];
  const isTemplateDeck = isPresetTemplateDeck(slides);
  const effectiveDesignMatch = isTemplateDeck ? false : v2Features.designMatch;
  const isInPreviewSubView = activeTab === 'preview' && Boolean(previewSubView);

  const handleTabChange = (nextTab) => {
    setPreviewSubView(null);
    setActiveTab(nextTab);
  };

  const handleClose = () => {
    parent.postMessage({ pluginMessage: { type: 'close' } }, '*');
  };

  const handleToggleV2Feature = (key) => {
    setV2Features((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleUpdateSlide = (id, patch) => {
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleDuplicateSlide = () => {
    const current = slides[activeSlideIndex];
    if (!current) return;
    const copy = {
      ...current,
      id: Date.now(),
    };
    const nextSlides = [
      ...slides.slice(0, activeSlideIndex + 1),
      copy,
      ...slides.slice(activeSlideIndex + 1),
    ];
    setSlides(nextSlides);
    setActiveSlideIndex(activeSlideIndex + 1);
  };

  const handleDeleteSlide = () => {
    if (slides.length <= 1) return;
    const nextSlides = slides.filter((_, idx) => idx !== activeSlideIndex);
    setSlides(nextSlides);
    setActiveSlideIndex(Math.max(0, activeSlideIndex - 1));
  };

  // ─── API: Generate Presentation ──────────────────────────────────
  const handleGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setGenerateError(null);

    try {
      if (inputSource === 'frames' && selectedFrames.length === 0) {
        throw new Error('Please select at least one frame on your Figma canvas (or click "Select All on Page").');
      }

      // Auto-synthesize topic if user didn't enter one and frames are provided
      let resolvedTopic = prompt ? prompt.trim() : '';
      if (!resolvedTopic && inputSource === 'frames' && selectedFrames.length > 0) {
        const validNames = selectedFrames
          .map((f) => f.displayName || f.name)
          .filter(
            (name) =>
              Boolean(name) &&
              !/^image(\s*\d+)?$/i.test(name) &&
              !/^rectangle(\s*\d+)?$/i.test(name)
          );

        if (validNames.length > 0) {
          resolvedTopic = `${validNames.join(', ')}: Product Showcase & Design Walkthrough`;
        } else {
          resolvedTopic = 'Product Design Showcase & Feature Walkthrough';
        }
      }
      if (!resolvedTopic) {
        resolvedTopic = 'Modern Digital Product';
      }

      const isFramesSource = inputSource === 'frames';
      const isTemplateSource = inputSource === 'template';

      let resolvedTemplateId = 'default';
      if (isTemplateSource) {
        if (presentationType === 'case' || presentationType === 'case-study') {
          resolvedTemplateId = 'clinical-case-study';
        } else if (presentationType === 'client' || presentationType === 'review' || presentationType === 'client-review') {
          resolvedTemplateId = 'client-review';
        } else {
          resolvedTemplateId = 'freesia-pitch-deck';
        }
      }

      const resolvedV2Features = isTemplateSource
        ? { ...v2Features, designMatch: false }
        : v2Features;

      const payload = {
        topic: resolvedTopic,
        description: resolvedTopic,
        prompt: prompt || resolvedTopic,
        templateId: resolvedTemplateId,
        isTemplatePresentation: isTemplateSource,
        slideCount: clampGenerateSlideCount(slideCount, DEFAULT_GENERATE_SLIDES),
        theme: theme || 'auto',
        layout: isTemplateSource ? 'auto' : slideLayout || 'auto',
        presentationType: presentationType === 'custom' ? customType || 'custom' : presentationType,
        v2Features: resolvedV2Features,
        inputSource,
        frames: isFramesSource ? selectedFrames : [],
        document: inputSource === 'document' && docFile ? {
          name: docFile.name,
          filename: docFile.name,
          size: docFile.size,
          type: docFile.type,
          mimeType: docFile.mimeType,
          base64: docFile.base64,
          text: docFile.text || '',
        } : null,
      };

      const endpoint =
        inputSource === 'frames'
          ? `${API_BASE_URL}/api/presentation/generate-from-frames`
          : inputSource === 'template'
          ? `${API_BASE_URL}/api/presentation/generate-v2`
          : `${API_BASE_URL}/api/presentation/generate`;

      console.log(`[SlideFlow] 📥 INPUT PAYLOAD (${endpoint}):`, payload);

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errorMsg = `Server returned HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson && errJson.error) {
            errorMsg = errJson.error;
          }
        } catch {
          // ignore parsing error
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();
      console.log('[SlideFlow] 📤 OUTPUT RESPONSE:', data);

      if (data && data.success && Array.isArray(data.slides) && data.slides.length > 0) {
        setSlides(data.slides);
        setActiveSlideIndex(0);
        setPreviewSubView(null);
        // Redirect to preview tab
        setActiveTab('preview');
      } else {
        throw new Error(data?.error || 'Invalid or empty slide deck returned by the server.');
      }
    } catch (err) {
      console.error('[SlideFlow] Generation failed:', err);
      setGenerateError(
        err.message ||
          'Failed to connect to backend server. Make sure it is running on port 3000 (npm run server).'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[var(--sf-backdrop)] flex items-center justify-center transition-colors">
      <div
        style={{ boxShadow: 'var(--sf-shadow-shell)' }}
        className="w-full max-w-[430px] h-screen bg-[var(--sf-bg)] text-[var(--sf-text)] flex flex-col overflow-hidden border-x border-[var(--sf-border-subtle)] transition-colors"
      >
        <TopBar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          uiMode={uiMode}
          onToggleUiMode={() => setUiMode((m) => (m === 'dark' ? 'light' : 'dark'))}
          isPinned={isPinned}
          onTogglePin={() => setIsPinned((p) => !p)}
          onClose={handleClose}
          hideTabs={isInPreviewSubView}
        />

        {activeTab === 'create' && (
          <CreateTab
            uiMode={uiMode}
            inputSource={inputSource}
            onInputSourceChange={setInputSource}
            prompt={prompt}
            onPromptChange={setPrompt}
            docFile={docFile}
            onDocFileChange={setDocFile}
            slideCount={slideCount}
            onSlideCountChange={(val) => {
              hasUserSetSlideCountRef.current = true;
              setSlideCount(clampGenerateSlideCount(val));
            }}
            slideLayout={slideLayout}
            onSlideLayoutChange={setSlideLayout}
            theme={theme}
            onThemeChange={setTheme}
            presentationType={presentationType}
            onPresentationTypeChange={setPresentationType}
            customType={customType}
            onCustomTypeChange={setCustomType}
            v2Features={v2Features}
            onToggleV2Feature={handleToggleV2Feature}
            isGenerating={isGenerating}
            generateError={generateError}
            onGenerate={handleGenerate}
            selectedFrames={selectedFrames}
            onSyncSelection={handleSyncSelection}
            onSelectAllPageFrames={handleSelectAllPageFrames}
            onRemoveFrame={handleRemoveFrame}
            onFocusFrame={handleFocusFrame}
          />
        )}

        {activeTab === 'preview' && !previewSubView && (
          <PreviewTab
            uiMode={uiMode}
            slides={slides}
            activeSlideIndex={activeSlideIndex}
            onSelectSlide={setActiveSlideIndex}
            onDuplicateSlide={handleDuplicateSlide}
            onDeleteSlide={handleDeleteSlide}
            theme={theme}
            onThemeChange={setTheme}
            designMatchEnabled={effectiveDesignMatch}
            isTemplateDeck={isTemplateDeck}
            onOpenSubView={(view) => {
              if ((view === 'design-match' || view === 'change-layout') && isTemplateDeck) return;
              if (view === 'design-match') {
                parent.postMessage({ pluginMessage: { type: 'request-figma-colors' } }, '*');
                parent.postMessage({ pluginMessage: { type: 'request-figma-fonts' } }, '*');
              }
              setPreviewSubView(view);
            }}
            onInsertFigma={() => {
              setSelectedExport('figma');
              setActiveTab('export');
            }}
            onQuickExport={(exportId) => {
              setSelectedExport(exportId);
              setActiveTab('export');
            }}
          />
        )}

        {activeTab === 'preview' && previewSubView === 'edit-content' && (
          <EditContentView
            uiMode={uiMode}
            slides={slides}
            activeSlideIndex={activeSlideIndex}
            onSelectSlide={setActiveSlideIndex}
            theme={theme}
            designMatch={effectiveDesignMatch}
            onApply={handleUpdateSlide}
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'preview' && previewSubView === 'change-layout' && (
          <ChangeLayoutView
            currentSlide={currentSlide}
            currentLayout={currentSlide.layout}
            presentationType={presentationType === 'custom' ? customType : presentationType}
            theme={theme}
            topic={prompt}
            isFirstSlide={activeSlideIndex === 0}
            isLastSlide={activeSlideIndex === slides.length - 1}
            onApplyLayout={(updated) => {
              if (typeof updated === 'string') {
                handleUpdateSlide(currentSlide.id, { layout: updated });
              } else if (updated && updated.id) {
                setSlides((prev) =>
                  prev.map((s) =>
                    s.id === updated.id
                      ? {
                          ...updated,
                          backgroundColor: updated.backgroundColor || s.backgroundColor || '',
                          fontFamily: updated.fontFamily || s.fontFamily || '',
                        }
                      : s
                  )
                );
              }
            }}
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'preview' && previewSubView === 'replace-visuals' && (
          <ReplaceVisualsView
            currentSlide={currentSlide}
            theme={theme}
            topic={prompt}
            onReplaceVisual={(patch) => handleUpdateSlide(currentSlide.id, patch)}
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'preview' && previewSubView === 'design-match' && (
          <DesignMatchView
            uiMode={uiMode}
            slide={currentSlide}
            slidesCount={slides.length}
            slideIndex={activeSlideIndex}
            theme={theme}
            designMatchEnabled={effectiveDesignMatch}
            figmaColors={figmaColors}
            figmaFonts={figmaFonts}
            onApplyDesignMatch={({ enabled, backgroundColor = '', fontFamily = '' }) => {
              setV2Features((prev) => ({ ...prev, designMatch: enabled }));
              setSlides((prev) =>
                prev.map((s) => ({
                  ...s,
                  backgroundColor: enabled ? backgroundColor : '',
                  fontFamily: enabled ? fontFamily : '',
                }))
              );
            }}
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'export' && (
          <ExportTab
            uiMode={uiMode}
            slides={slides}
            theme={theme}
            designMatch={effectiveDesignMatch}
            slideLayout={slideLayout}
            presentationType={presentationType}
            selectedExport={selectedExport}
            onSelectExport={setSelectedExport}
          />
        )}
      </div>
    </div>
  );
}
