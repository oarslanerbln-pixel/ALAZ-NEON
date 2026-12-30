import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { SPRING } from "../../lib/motion";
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
          <motion.button
            key={sign.pad}
            type="button"
            data-testid={`memory-pad-${sign.pad}`}
            aria-label={t(`memory.sign.${sign.pad as MemoryPad}`)}
            disabled={disabled}
            onClick={() => {
              setFlash((prev) => ({ pad: sign.pad, n: (prev?.n ?? 0) + 1 }));
              onTap(sign.pad);
            }}
            className="flex min-h-24 touch-manipulation select-none items-center justify-center rounded-3xl border-2 disabled:opacity-40"
            whileTap={{ scale: 0.94 }}
            transition={SPRING.stiff}
            style={neonSurface(sign.color, on)}
          >
            <SignShape pad={sign.pad} mode={on ? "solid" : "lit"} className="h-3/5 max-h-32 w-3/5" />
          </motion.button>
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
            {pad !== undefined && (
              <motion.span className="flex h-3/4 w-3/4" initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING.bouncy}>
                <SignShape pad={pad} mode="lit" className="h-full w-full" />
              </motion.span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
