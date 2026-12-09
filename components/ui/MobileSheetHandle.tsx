'use client';

import { useRef } from 'react';

interface MobileSheetHandleProps {
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  onClose: () => void;
  expandAriaLabel: string;
  collapseAriaLabel: string;
  expandText: string;
  collapseText: string;
}

export default function MobileSheetHandle({
  expanded,
  onExpand,
  onCollapse,
  onClose,
  expandAriaLabel,
  collapseAriaLabel,
  expandText,
  collapseText,
}: MobileSheetHandleProps) {
  const touchStartYRef = useRef<number | null>(null);

  return (
    <div
      className="sm:hidden sticky top-0 z-20 flex items-center justify-center py-2.5 bg-paper/78 backdrop-blur-xl border-b border-white/60 shadow-[inset_0_-1px_0_rgb(31_30_29/0.06)]"
      onTouchStart={(e) => {
        touchStartYRef.current = e.touches[0]?.clientY ?? null;
      }}
      onTouchEnd={(e) => {
        const startY = touchStartYRef.current;
        const endY = e.changedTouches[0]?.clientY;
        touchStartYRef.current = null;
        if (startY == null || endY == null) return;
        const delta = endY - startY;
        if (delta < -32) onExpand();
        else if (delta > 36) {
          if (expanded) onCollapse();
          else onClose();
        }
      }}
    >
      <button
        type="button"
        onClick={() => (expanded ? onCollapse() : onExpand())}
        aria-label={expanded ? collapseAriaLabel : expandAriaLabel}
        className="flex items-center gap-2 px-4 py-0.5 text-[11px] font-medium text-muted cursor-pointer"
      >
        <span className="w-9 h-1 rounded-full bg-line-strong" />
        <span>{expanded ? collapseText : expandText}</span>
      </button>
    </div>
  );
}
