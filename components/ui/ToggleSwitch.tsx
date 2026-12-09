'use client';

export function ToggleSwitch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative w-10 h-6 shrink-0 rounded-full transition-colors duration-200 border ${
        on
          ? 'bg-clay border-clay-deep/30 shadow-[inset_0_1px_2px_rgb(0_0_0/0.16)]'
          : 'bg-ink/10 border-ink/10 shadow-[inset_0_1px_2px_rgb(31_30_29/0.10)]'
      }`}
    >
      <span
        className="absolute top-[2px] left-[2px] w-[18px] h-[18px] rounded-full bg-gradient-to-b from-white to-[#f6f4ef] border border-white/90 shadow-[inset_0_1px_0_rgb(255_255_255/1),0_2px_5px_rgb(31_30_29/0.24)] transition-transform duration-200 ease-[var(--ease-out)]"
        style={{ transform: on ? 'translateX(16px)' : 'translateX(0)' }}
      />
    </span>
  );
}
