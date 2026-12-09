'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface GlassTabOption<T extends string> {
  value: T;
  label: React.ReactNode;
  title?: string;
  ariaLabel?: string;
}

export type GlassTabsSize = 'sm' | 'md' | 'lg';
export type GlassTabsMaterial = 'clear' | 'frosted';
export type GlassTabsLens = 'light' | 'ink' | 'tinted';

export interface GlassTabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly GlassTabOption<T>[];
  layoutId: string;
  size?: GlassTabsSize;
  material?: GlassTabsMaterial;
  lens?: GlassTabsLens;
  fullWidth?: boolean;
  className?: string;
  itemClassName?: string;
  ariaLabel?: string;
}

const CONTAINER_HEIGHT: Record<GlassTabsSize, string> = {
  sm: 'h-9 p-1',
  md: 'h-10 p-1',
  lg: 'h-12 p-1',
};

const ITEM_TEXT: Record<GlassTabsSize, string> = {
  sm: 'text-[12px] px-2.5',
  md: 'text-[13px] px-3',
  lg: 'text-[13.5px] px-3.5',
};

const LENS_CLASS: Record<GlassTabsLens, { pill: string; activeText: string; inactiveText: string }> = {
  light: {
    pill: 'glass-lens',
    activeText: 'text-ink font-semibold',
    inactiveText: 'text-muted hover:text-ink',
  },
  ink: {
    pill: 'glass-lens-ink',
    activeText: 'text-white font-medium',
    inactiveText: 'text-ink-2 hover:text-ink',
  },
  tinted: {
    pill: 'glass-tinted',
    activeText: 'text-white font-medium',
    inactiveText: 'text-ink-2 hover:text-ink',
  },
};

export function GlassTabs<T extends string>({
  value,
  onValueChange,
  options,
  layoutId,
  size = 'md',
  material = 'frosted',
  lens = 'light',
  fullWidth = false,
  className = '',
  itemClassName = '',
  ariaLabel,
}: GlassTabsProps<T>) {
  const reduceMotion = useReducedMotion();
  const trackClass = material === 'clear' ? 'glass-clear' : 'glass-track';
  const lensTheme = LENS_CLASS[lens];

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`relative rounded-full select-none ${trackClass} ${CONTAINER_HEIGHT[size]} ${
        fullWidth ? 'grid' : 'inline-flex items-center gap-0.5'
      } ${className}`}
      style={fullWidth ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            title={opt.title}
            aria-label={opt.ariaLabel}
            aria-pressed={isActive}
            onClick={() => onValueChange(opt.value)}
            className={`relative h-full rounded-full inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              ITEM_TEXT[size]
            } ${isActive ? lensTheme.activeText : lensTheme.inactiveText} ${itemClassName}`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }
                }
                className={`absolute inset-0 rounded-full ${lensTheme.pill}`}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
