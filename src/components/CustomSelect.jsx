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

  const findNextEnabledIndex = (startIdx, step) => {
    if (!options.length) return -1;
    for (let i = 1; i <= options.length; i += 1) {
      const nextIdx = (startIdx + i * step + options.length) % options.length;
      if (!options[nextIdx]?.disabled) return nextIdx;
    }
    return -1;
  };

  const handleToggle = () => {
    setOpen((prev) => {
      if (!prev) {
        const firstEnabled = options.findIndex((opt) => !opt.disabled);
        setHighlightedIndex(selectedOption?.disabled && firstEnabled >= 0 ? firstEnabled : selectedIndex);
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
        const next = findNextEnabledIndex(highlightedIndex, 1);
        if (next >= 0) setHighlightedIndex(next);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = findNextEnabledIndex(highlightedIndex, -1);
        if (prev >= 0) setHighlightedIndex(prev);
      } else if (event.key === 'Home') {
        event.preventDefault();
        const first = options.findIndex((opt) => !opt.disabled);
        if (first >= 0) setHighlightedIndex(first);
      } else if (event.key === 'End') {
        event.preventDefault();
        for (let i = options.length - 1; i >= 0; i -= 1) {
          if (!options[i]?.disabled) {
            setHighlightedIndex(i);
            break;
          }
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const chosen = options[highlightedIndex];
        if (chosen && !chosen.disabled) {
          onChange(chosen.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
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
            ? 'bg-[var(--sf-surface-active)] border-[var(--sf-accent)] ring-2 ring-[#8B5CF6]/20 shadow-[var(--sf-shadow-active)]'
            : 'bg-[var(--sf-surface)] border-[var(--sf-border)] hover:border-[var(--sf-border-hover)] hover:bg-[var(--sf-surface-hover)]'
        } ${triggerClassName}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {triggerIcon && (
            <span
              className={`shrink-0 flex items-center justify-center transition-colors ${
                open ? 'text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-muted)]'
              }`}
            >
              {triggerIcon}
            </span>
          )}
          <span className="font-semibold text-[var(--sf-text)] truncate">
            {renderTriggerValue ? renderTriggerValue(selectedOption) : selectedOption?.label}
          </span>
        </div>

        <ChevronDownIcon
          className={`shrink-0 transition-transform duration-200 ${
            size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${open ? 'rotate-180 text-[var(--sf-accent-text)]' : 'text-[var(--sf-text-faint)]'}`}
        />
      </button>

      {/* Elevated Popover Menu */}
      {open && (
        <div
          role="listbox"
          style={{ boxShadow: 'var(--sf-shadow-popover)' }}
          className={`absolute ${positionClass} ${alignClass} min-w-full z-50 rounded-2xl bg-[var(--sf-popover)] border border-[var(--sf-border-strong)] p-1.5 ${menuClassName}`}
        >
          {headerLabel && (
            <div className="px-2.5 pt-1 pb-1.5 mb-0.5 text-[10px] font-bold uppercase tracking-[0.07em] text-[var(--sf-text-faint)] border-b border-[var(--sf-border-subtle)]">
              {headerLabel}
            </div>
          )}

          <div className="space-y-0.5 max-h-[232px] overflow-y-auto custom-scrollbar pr-0.5">
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = !opt.disabled && idx === highlightedIndex;
              const isDisabled = Boolean(opt.disabled);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  disabled={isDisabled}
                  aria-disabled={isDisabled || undefined}
                  aria-selected={isSelected}
                  onMouseEnter={() => {
                    if (!isDisabled) setHighlightedIndex(idx);
                  }}
                  onClick={() => {
                    if (isDisabled) return;
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all duration-100 ${
                    isDisabled
                      ? 'opacity-45 cursor-not-allowed text-[var(--sf-text-muted)]'
                      : isSelected
                        ? 'bg-[var(--sf-popover-active)] text-[var(--sf-text)] cursor-pointer'
                        : isHighlighted
                          ? 'bg-[var(--sf-popover-hover)] text-[var(--sf-text)] cursor-pointer'
                          : 'text-[var(--sf-text-2)] hover:bg-[var(--sf-popover-hover)] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {opt.icon && (
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                          isSelected
                            ? 'bg-[var(--sf-accent-soft)] border-[var(--sf-accent-soft-border)] text-[var(--sf-accent-text)]'
                            : 'bg-[var(--sf-surface-2)] border-[var(--sf-border)] text-[var(--sf-text-muted)]'
                        }`}
                      >
                        {opt.icon}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[12.5px] leading-tight truncate ${
                            isSelected ? 'font-bold text-[var(--sf-text)]' : 'font-semibold text-[var(--sf-text)]'
                          }`}
                        >
                          {opt.label}
                        </span>
                        {opt.badge && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none ${
                              isDisabled
                                ? 'bg-[var(--sf-surface-2)] text-[var(--sf-text-faint)] border border-[var(--sf-border)]'
                                : isSelected
                                  ? 'bg-[var(--sf-accent)] text-white'
                                  : 'bg-[var(--sf-accent-soft)] text-[var(--sf-accent-text)] border border-[var(--sf-accent-soft-border)]'
                            }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <div className="text-[10.5px] text-[var(--sf-text-muted)] leading-tight mt-0.5 truncate">
                          {opt.description}
                        </div>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <span className="w-[18px] h-[18px] rounded-full bg-[var(--sf-accent)] text-white flex items-center justify-center shrink-0">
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
