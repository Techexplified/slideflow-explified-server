import { ArrowLeftIcon } from '../Icons';

export default function SubScreenHeader({ title, onBack }) {
  return (
    <div className="shrink-0 bg-white px-4 pt-2 pb-2.5 flex items-center gap-2.5 border-b border-[#F3F4F6]">
      <button
        type="button"
        onClick={onBack}
        title="Back to Preview & Edit"
        className="w-8 h-8 -ml-1.5 rounded-xl flex items-center justify-center text-[#1F2937] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
      >
        <ArrowLeftIcon className="w-[18px] h-[18px]" />
      </button>
      <h1 className="text-[16px] font-extrabold tracking-tight text-[#111827]">
        {title}
      </h1>
    </div>
  );
}

