"use client";

import React from 'react';
import { Check } from 'lucide-react';
import { JR_PASSES, type JrPass } from '@/data/jr_passes';
import { useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages } from '@/lib/i18n/ui';

interface JrPassGridProps {
  selectedJrPassId: string | null;
  setSelectedJrPassId: (id: string | null) => void;
  jrPassOpen: boolean;
  selectedPass: JrPass | null;
  selectedPassName: string | null;
}

export default function JrPassSelector({
  selectedJrPassId,
  setSelectedJrPassId,
  jrPassOpen,
  selectedPass,
  selectedPassName,
}: JrPassGridProps) {
  const t = useMessages();
  const locData = useLocalizedData('detail');
  const ex = useExtraMessages();
  const localizedSelectedPass = selectedPass ? locData?.jrPasses?.[selectedPass.id] : undefined;

  return (
    <>
      {jrPassOpen && (
        <div className="grid grid-cols-2 gap-1.5">
          {JR_PASSES.map((pass) => {
            const isPassActive = selectedJrPassId === pass.id;
            const passName = locData?.jrPasses?.[pass.id]?.name ?? pass.name;
            return (
              <button
                key={pass.id}
                onClick={() => setSelectedJrPassId(isPassActive ? null : pass.id)}
                aria-pressed={isPassActive}
                className={`tactile-btn flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left cursor-pointer ${
                  isPassActive
                    ? 'glass-lens border-clay/30!'
                    : 'border-transparent hover:bg-white/60'
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: pass.color }} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] text-ink leading-snug truncate">{passName}</div>
                  <div className="text-[11px] text-muted tabular-nums">¥{pass.price.adult.toLocaleString()}</div>
                </div>
                {isPassActive && <Check size={14} className="text-clay shrink-0" strokeWidth={2.4} />}
              </button>
            );
          })}
        </div>
      )}

      {selectedPass && (
        <div className="rounded-2xl bg-ink/4 border border-line px-3.5 py-3 flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-serif text-[14px] font-bold">{selectedPassName}</span>
            <span className="text-[12px] text-muted shrink-0">
              {localizedSelectedPass?.duration ?? selectedPass.duration}
            </span>
          </div>
          <div className="text-[12px] text-ink-2 tabular-nums">
            {t.control.adult} ¥{selectedPass.price.adult.toLocaleString()} · {t.control.child} ¥{selectedPass.price.child.toLocaleString()}
          </div>
          {(localizedSelectedPass?.note ?? selectedPass.note) && (
            <p className="text-[12px] text-muted leading-relaxed">
              {localizedSelectedPass?.note ?? selectedPass.note}
            </p>
          )}
          <p className="text-[11px] text-faint">
            {ex.controlExtra.verifiedAt(selectedPass.verifiedAt)}
            {selectedPass.verifiedSource === 'secondary' ? ex.controlExtra.sourceSecondary : ex.controlExtra.sourceOfficial}
          </p>
        </div>
      )}
    </>
  );
}
