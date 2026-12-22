import { useEffect, useState } from "react";

import { useLocale } from "../../hooks/useLocale";
import { neonSurface } from "../neon/neonArt";
import { MEMORY_SIGNS, type MemoryPad } from "./memoryArt";
import { SignShape } from "./SignShape";

/** Dokunulan tuşun parlak kaldığı süre. */
const FLASH_MS = 170;

interface Props {
  disabled: boolean;
  onTap: (pad: number) => void;
}

/**
 * Telefondaki dört tuş: TV'deki tabelalarla aynı şekil, ton ve sıra
 * (TV'de soldan sağa = sol üst, sağ üst, sol alt, sağ alt).
 */
export function MemoryPadGrid({ disabled, onTap }: Props) {
  const { t } = useLocale();
  const [flash, setFlash] = useState<{ pad: number; n: number } | null>(null);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash]);

  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3">
      {MEMORY_SIGNS.map((sign) => {
        const on = flash?.pad === sign.pad;
        return (
          <button
            key={sign.pad}
            type="button"
            data-testid={`memory-pad-${sign.pad}`}
            aria-label={t(`memory.sign.${sign.pad as MemoryPad}`)}
            disabled={disabled}
            onClick={() => {
              setFlash((prev) => ({ pad: sign.pad, n: (prev?.n ?? 0) + 1 }));
              onTap(sign.pad);
            }}
            className="flex min-h-24 touch-manipulation select-none items-center justify-center rounded-3xl border-2 transition-transform duration-100 active:scale-95 disabled:opacity-40"
            style={neonSurface(sign.color, on)}
          >
            <SignShape pad={sign.pad} mode={on ? "solid" : "lit"} className="h-3/5 max-h-32 w-3/5" />
          </button>
        );
      })}
    </div>
  );
}

/** Dizinin kaç ışığının girildiği: dolu yuvada dokunulan tabela görünür. */
export function MemorySlots({ length, entered }: { length: number; entered: readonly number[] }) {
  return (
    <ol className="flex list-none items-center justify-center gap-1.5" data-testid="memory-slots" data-entered={entered.length}>
      {Array.from({ length }, (_, index) => {
        const pad = entered[index];
        const next = index === entered.length;
        return (
          <li
            key={index}
            className={`flex aspect-square w-10 min-w-0 shrink items-center justify-center rounded-xl border-2 ${
              pad !== undefined ? "border-line bg-surface-2" : next ? "border-accent bg-surface" : "border-line bg-surface"
            }`}
          >
            {pad !== undefined && <SignShape pad={pad} mode="lit" className="h-3/4 w-3/4" />}
          </li>
        );
      })}
    </ol>
  );
}
