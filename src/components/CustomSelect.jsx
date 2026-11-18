import { useEffect, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon } from './Icons';

export default function CustomSelect({
  id,
  value,
  options,
  onChange,
  leadingIcon,
  renderTriggerValue,
  headerLabel,
  align = 'left',
  size = 'md',
  menuClassName = '',
  triggerClassName = '',
  openDirection = 'down',
}) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const selectedOption = options[selectedIndex] || options[0];

  const handleToggle = () => {
    setOpen((prev) => {
      if (!prev) {
        setHighlightedIndex(selectedIndex);
      }
      return !prev;
    });
  };

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setHighlightedIndex(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setHighlightedIndex(options.length - 1);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const chosen = options[highlightedIndex];
        if (chosen) {
          onChange(chosen.value);
        }
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, options, highlightedIndex, onChange]);

  const positionClass =
    openDirection === 'up'
      ? 'bottom-full mb-2 dropdown-pop-up'
      : 'top-full mt-2 dropdown-pop-down';

  const alignClass = align === 'right' ? 'right-0' : 'left-0';

  const sizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 rounded-xl text-[12.5px] gap-1.5'
      : 'w-full px-3 py-2.5 rounded-xl text-[13px] gap-2';

  const triggerIcon = leadingIcon || selectedOption?.triggerIcon || selectedOption?.icon;

  return (
    <div ref={containerRef} className={`relative ${size === 'sm' ? 'inline-block' : 'w-full'}`}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={handleToggle}
        className={`flex items-center justify-between border text-left transition-all duration-150 cursor-pointer select-none ${sizeClass} ${
          open
            ? 'bg-[#FDFBFF] border-[#7C3AED] ring-2 ring-[#7C3AED]/15 shadow-[0_3px_12px_rgba(124,58,237,0.12)]'
            : 'bg-white border-[#E5E7EB] hover:border-[#C4B5FD] hover:bg-[#FCFBFF] shadow-[0_1px_2px_rgba(16,24,40,0.04)]'
        } ${triggerClassName}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {triggerIcon && (
            <span
              className={`shrink-0 flex items-center justify-center transition-colors ${
                open ? 'text-[#7C3AED]' : 'text-[#4B5563]'
              }`}
            >
              {triggerIcon}
            </span>
          )}
          <span className="font-semibold text-[#111827] truncate">
            {renderTriggerValue ? renderTriggerValue(selectedOption) : selectedOption?.label}
          </span>
        </div>

        <ChevronDownIcon
          className={`shrink-0 transition-transform duration-200 ${
            size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${open ? 'rotate-180 text-[#7C3AED]' : 'text-[#6B7280]'}`}
        />
      </button>

      {/* Elevated Popover Menu */}
      {open && (
        <div
          role="listbox"
          className={`absolute ${positionClass} ${alignClass} min-w-full z-50 rounded-2xl bg-white border border-[#E9E4F5] shadow-[0_18px_40px_rgba(91,33,182,0.16),0_2px_8px_rgba(15,23,42,0.06)] p-1.5 ${menuClassName}`}
        >
          {headerLabel && (
            <div className="px-2.5 pt-1 pb-1.5 mb-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#9CA3AF] border-b border-[#F3F4F6]">
              {headerLabel}
            </div>
          )}

          <div className="space-y-0.5 max-h-[232px] overflow-y-auto no-scrollbar">
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all duration-100 cursor-pointer ${
                    isSelected
                      ? 'bg-[#F5F0FF] text-[#6D28D9]'
                      : isHighlighted
                        ? 'bg-[#F8F7FC] text-[#111827]'
                        : 'text-[#1F2937] hover:bg-[#F8F7FC]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {opt.icon && (
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                          isSelected
                            ? 'bg-white border-[#DDD6FE] text-[#7C3AED] shadow-2xs'
                            : 'bg-[#F8F9FC] border-[#ECEEF4] text-[#4B5563]'
                        }`}
                      >
                        {opt.icon}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[12.5px] leading-tight truncate ${
                            isSelected ? 'font-bold text-[#5B21B6]' : 'font-semibold text-[#111827]'
                          }`}
                        >
                          {opt.label}
                        </span>
                        {opt.badge && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none ${
                              isSelected
                                ? 'bg-[#7C3AED] text-white'
                                : 'bg-[#F3E8FF] text-[#7C3AED]'
                            }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <div className="text-[10.5px] text-[#6B7280] leading-tight mt-0.5 truncate">
                          {opt.description}
                        </div>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <span className="w-[18px] h-[18px] rounded-full bg-[#7C3AED] text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <CheckIcon className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

