import {
  CloseIcon,
  DownloadIcon,
  ImageIcon,
  PinIcon,
  SlideFlowLogo,
  SparklesIcon,
} from './Icons';

const TABS = [
  { id: 'create', label: 'Create', icon: SparklesIcon },
  { id: 'preview', label: 'Preview', icon: ImageIcon },
  { id: 'export', label: 'Export', icon: DownloadIcon },
];

export default function TopBar({
  activeTab,
  onTabChange,
  isPinned,
  onTogglePin,
  onClose,
  hideTabs = false,
}) {
  return (
    <div
      className={`shrink-0 bg-white pt-3.5 px-4 ${
        hideTabs ? 'pb-2' : 'pb-2.5 border-b border-[#F3F4F6]'
      }`}
    >
      {/* Brand Row */}
      <div className={`flex items-center justify-between ${hideTabs ? '' : 'mb-3.5'}`}>
        <div className="flex items-center gap-2.5">
          <SlideFlowLogo className="w-8 h-8" />
          <span className="text-[17px] font-extrabold tracking-tight text-[#111827]">
            SlideFlow
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#F3E8FF] text-[#7C3AED] text-[11px] font-bold leading-tight">
            v2.0
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onTogglePin}
            title={isPinned ? 'Unpin window' : 'Pin window'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isPinned
                ? 'bg-[#F3E8FF] text-[#7C3AED]'
                : 'text-[#374151] hover:bg-[#F3F4F6]'
            }`}
          >
            <PinIcon className="w-[17px] h-[17px]" filled={isPinned} />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close plugin"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#374151] hover:bg-[#F3F4F6] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <CloseIcon className="w-[17px] h-[17px]" />
          </button>
        </div>
      </div>

      {/* 3-Tab Segmented Navigation */}
      {!hideTabs && (
        <div className="grid grid-cols-3 p-1 rounded-full bg-[#F5F6FA] border border-[#ECEEF4]">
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
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white shadow-[0_4px_14px_rgba(124,58,237,0.35)]'
                    : 'text-[#374151] hover:text-[#111827]'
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
