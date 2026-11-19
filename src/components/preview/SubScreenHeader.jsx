import { ArrowLeftIcon } from '../Icons';

export default function SubScreenHeader({ title, onBack }) {
  return (
    <div className="shrink-0 bg-[var(--sf-bg)] px-4 pt-2 pb-2.5 flex items-center gap-2.5 border-b border-[var(--sf-border-subtle)] transition-colors">
      <button
        type="button"
        onClick={onBack}
        title="Back to Preview & Edit"
        className="w-8 h-8 -ml-1.5 rounded-xl flex items-center justify-center text-[var(--sf-text-2)] hover:bg-[var(--sf-surface-hover)] hover:text-[var(--sf-text)] transition-colors cursor-pointer"
      >
        <ArrowLeftIcon className="w-[18px] h-[18px]" />
      </button>
      <h1 className="text-[16px] font-extrabold tracking-tight text-[var(--sf-text)]">
        {title}
      </h1>
    </div>
  );
}
