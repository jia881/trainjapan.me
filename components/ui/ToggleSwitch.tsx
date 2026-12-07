'use client';

export function ToggleSwitch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 ${
        on ? 'bg-clay' : 'bg-line-strong'
      }`}
    >
      <span
        className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-[0_1px_2px_rgb(31_30_29/0.25)] transition-transform duration-200 ease-[var(--ease-out)]"
        style={{ transform: on ? 'translateX(16px)' : 'translateX(0)' }}
      />
    </span>
  );
}
