'use client';

import React from 'react';
import type { GlassMaterial, GlassSize } from './GlassButton';

const GROUP_MATERIAL_CLASSES: Record<GlassMaterial, string> = {
  clear: 'glass-clear',
  'clear-dark': 'glass-clear-dark',
  tinted: 'glass-tinted',
  frosted: 'glass-frosted',
};

const GROUP_HEIGHT_CLASSES: Record<GlassSize, string> = {
  sm: 'h-8',
  md: 'h-10',
  lg: 'h-12',
};

const ITEM_SIZE_CLASSES: Record<GlassSize, { text: string; iconOnly: string }> = {
  sm: { text: 'h-full px-2.5 text-[12px] gap-1', iconOnly: 'h-full w-8' },
  md: { text: 'h-full px-3 text-[13px] gap-1.5', iconOnly: 'h-full w-10' },
  lg: { text: 'h-full px-3.5 text-[13.5px] gap-1.5', iconOnly: 'h-full w-12' },
};

export interface GlassButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  material?: GlassMaterial;
  size?: GlassSize;
}

export function GlassButtonGroup({
  material = 'clear',
  size = 'md',
  className = '',
  children,
  ...rest
}: GlassButtonGroupProps) {
  return (
    <div
      role="group"
      className={`inline-flex items-center rounded-full overflow-hidden select-none ${GROUP_MATERIAL_CLASSES[material]} ${GROUP_HEIGHT_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface GlassButtonGroupItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: GlassSize;
  iconOnly?: boolean;
  active?: boolean;
}

export function GlassButtonGroupItem({
  size = 'md',
  iconOnly = false,
  active = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: GlassButtonGroupItemProps) {
  const sizeClass = iconOnly ? ITEM_SIZE_CLASSES[size].iconOnly : ITEM_SIZE_CLASSES[size].text;
  const activeClass = active
    ? 'bg-ink/8 text-ink font-semibold'
    : 'text-ink-2 hover:text-ink hover:bg-white/45';

  return (
    <button
      type={type}
      className={`tactile-btn inline-flex items-center justify-center font-medium cursor-pointer transition-colors disabled:pointer-events-none disabled:text-faint ${sizeClass} ${activeClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function GlassButtonGroupSeparator({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`w-px h-5 shrink-0 bg-gradient-to-b from-transparent via-ink/15 to-transparent ${className}`}
    />
  );
}
