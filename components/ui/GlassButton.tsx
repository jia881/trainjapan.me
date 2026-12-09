'use client';

import React from 'react';

export type GlassMaterial = 'clear' | 'clear-dark' | 'tinted' | 'frosted';
export type GlassSize = 'sm' | 'md' | 'lg';

const MATERIAL_CLASSES: Record<GlassMaterial, string> = {
  clear: 'glass-clear text-ink-2 hover:text-ink',
  'clear-dark': 'glass-clear-dark text-white hover:bg-black/55',
  tinted: 'glass-tinted text-white',
  frosted: 'glass-frosted text-ink-2 hover:text-ink',
};

const SIZE_CLASSES: Record<GlassSize, { text: string; iconOnly: string }> = {
  sm: { text: 'h-8 px-3 text-[12px] gap-1.5', iconOnly: 'h-8 w-8 p-0' },
  md: { text: 'h-10 px-3.5 text-[13px] gap-1.5', iconOnly: 'h-10 w-10 p-0' },
  lg: { text: 'h-12 px-4 text-[13.5px] gap-2', iconOnly: 'h-12 w-12 p-0' },
};

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  material?: GlassMaterial;
  size?: GlassSize;
  iconOnly?: boolean;
}

export function GlassButton({
  material = 'clear',
  size = 'md',
  iconOnly = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: GlassButtonProps) {
  const sizeClass = iconOnly ? SIZE_CLASSES[size].iconOnly : SIZE_CLASSES[size].text;

  return (
    <button
      type={type}
      className={`tactile-btn inline-flex items-center justify-center rounded-full font-medium select-none cursor-pointer disabled:pointer-events-none disabled:saturate-50 disabled:text-faint ${MATERIAL_CLASSES[material]} ${sizeClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
