import { useEffect, useState } from 'react';
import TopBar from './components/TopBar';
import CreateTab from './components/CreateTab';
import PreviewTab from './components/PreviewTab';
import ExportTab from './components/ExportTab';
import EditContentView from './components/preview/EditContentView';
import ChangeLayoutView from './components/preview/ChangeLayoutView';
import ReplaceVisualsView from './components/preview/ReplaceVisualsView';
import DesignMatchView from './components/preview/DesignMatchView';
import { EXAMPLE_PROMPTS, INITIAL_SLIDES } from './data/mockSlides';

export default function App() {
  const [uiMode, setUiMode] = useState('dark');
  const [activeTab, setActiveTab] = useState('create');
  const [previewSubView, setPreviewSubView] = useState(null);
  const [isPinned, setIsPinned] = useState(false);

  // Create tab state
  const [inputSource, setInputSource] = useState('prompt');
  const [prompt, setPrompt] = useState(EXAMPLE_PROMPTS[0]);
  const [slideCount, setSlideCount] = useState(12);
  const [slideLayout, setSlideLayout] = useState('Modern');
  const [theme, setTheme] = useState('auto');
  const [presentationType, setPresentationType] = useState('pitch');
  const [customType, setCustomType] = useState('');
  const [v2Features, setV2Features] = useState({
    designMatch: true,
    smartContent: true,
    autoVisuals: true,
  });

  // Preview & Export state
  const [slides, setSlides] = useState(INITIAL_SLIDES);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedExport, setSelectedExport] = useState('figma');

  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', uiMode === 'light');
  }, [uiMode]);

  const currentSlide = slides[activeSlideIndex] || slides[0];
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
            slideCount={slideCount}
            onSlideCountChange={setSlideCount}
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
            onGenerate={() => {
              setPreviewSubView(null);
              setActiveTab('preview');
            }}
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
            designMatchEnabled={v2Features.designMatch}
            onOpenSubView={setPreviewSubView}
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
            designMatch={v2Features.designMatch}
            onApply={handleUpdateSlide}
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'preview' && previewSubView === 'change-layout' && (
          <ChangeLayoutView
            currentLayout={currentSlide.layout}
            onApplyLayout={(newLayout) =>
              handleUpdateSlide(currentSlide.id, { layout: newLayout })
            }
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'preview' && previewSubView === 'replace-visuals' && (
          <ReplaceVisualsView
            currentVisual={currentSlide.visual}
            currentCustomImageUrl={currentSlide.customImageUrl}
            onReplaceVisual={({ visual, customImageUrl }) =>
              handleUpdateSlide(currentSlide.id, { visual, customImageUrl })
            }
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'preview' && previewSubView === 'design-match' && (
          <DesignMatchView
            uiMode={uiMode}
            slide={currentSlide}
            theme={theme}
            designMatchEnabled={v2Features.designMatch}
            onApplyDesignMatch={({ enabled }) =>
              setV2Features((prev) => ({ ...prev, designMatch: enabled }))
            }
            onBack={() => setPreviewSubView(null)}
          />
        )}

        {activeTab === 'export' && (
          <ExportTab
            uiMode={uiMode}
            slides={slides}
            selectedExport={selectedExport}
            onSelectExport={setSelectedExport}
          />
        )}
      </div>
    </div>
  );
}
