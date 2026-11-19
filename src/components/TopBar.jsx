import {
  CloseIcon,
  DownloadIcon,
  ImageIcon,
  MoonIcon,
  PinIcon,
  SlideFlowLogo,
  SparklesIcon,
  SunIcon,
} from './Icons';

const TABS = [
  { id: 'create', label: 'Create', icon: SparklesIcon },
  { id: 'preview', label: 'Preview', icon: ImageIcon },
  { id: 'export', label: 'Export', icon: DownloadIcon },
];

export default function TopBar({
  activeTab,
  onTabChange,
  uiMode,
  onToggleUiMode,
  isPinned,
  onTogglePin,
  onClose,
  hideTabs = false,
}) {
  const isLight = uiMode === 'light';

  return (
    <div
      className={`shrink-0 bg-[var(--sf-bg)] pt-3.5 px-4 transition-colors ${
        hideTabs ? 'pb-2' : 'pb-2.5 border-b border-[var(--sf-border-subtle)]'
      }`}
    >
      {/* Brand Row */}
      <div className={`flex items-center justify-between ${hideTabs ? '' : 'mb-3.5'}`}>
        <div className="flex items-center gap-2.5">
          <SlideFlowLogo className="w-8 h-8 ring-1 ring-[#A78BFA]/30" />
          <span className="text-[17px] font-extrabold tracking-tight text-[var(--sf-text)]">
            SlideFlow
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[var(--sf-accent-soft)] border border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)] text-[11px] font-bold leading-tight">
            v2.0
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleUiMode}
            title={isLight ? 'Switch to dark purple theme' : 'Switch to light mode'}
            aria-label={isLight ? 'Switch to dark purple theme' : 'Switch to light mode'}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--sf-surface-2)] border border-[var(--sf-border)] text-[var(--sf-accent-text)] hover:border-[var(--sf-accent)] hover:bg-[var(--sf-surface-hover)] transition-all cursor-pointer"
          >
            {isLight ? (
              <MoonIcon className="w-[15px] h-[15px]" />
            ) : (
              <SunIcon className="w-[16px] h-[16px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onTogglePin}
            title={isPinned ? 'Unpin window' : 'Pin window'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isPinned
                ? 'bg-[var(--sf-accent-soft)] text-[var(--sf-accent-text)] border border-[var(--sf-accent-soft-border)]'
                : 'text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-hover)] hover:text-[var(--sf-text)]'
            }`}
          >
            <PinIcon className="w-[17px] h-[17px]" filled={isPinned} />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close plugin"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-hover)] hover:text-[var(--sf-text)] transition-colors cursor-pointer"
          >
            <CloseIcon className="w-[17px] h-[17px]" />
          </button>
        </div>
      </div>

      {/* 3-Tab Segmented Navigation */}
      {!hideTabs && (
        <div className="grid grid-cols-3 p-1 rounded-full bg-[var(--sf-surface-2)] border border-[var(--sf-border)]">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#8B5CF6] via-[#7C3AED] to-[#6366F1] text-white shadow-[0_4px_16px_rgba(124,58,237,0.4)]'
                    : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
