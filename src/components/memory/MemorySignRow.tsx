import { motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE } from "../../lib/motion";
import { neonSurface } from "../neon/neonArt";
import { MEMORY_SIGNS, type MemoryPad } from "./memoryArt";
import { NeonSign } from "./NeonSign";

interface Props {
  /** Yanan tabela; hiçbiri yanmıyorsa null. */
  lit: number | null;
  /** Cevap sırası telefonlarda: tabelalar geri çekilir. */
  dimmed: boolean;
}

/** TV'deki dört tabela: soldan sağa ay, yıldız, kalp, şimşek. */
export function MemorySignRow({ lit, dimmed }: Props) {
  const { t } = useLocale();
  return (
    <motion.ul
      className="flex list-none items-center justify-center gap-9"
      initial={false}
      animate={{ opacity: dimmed ? 0.32 : 1, scale: dimmed ? 0.9 : 1 }}
      transition={{ duration: DURATION.slow, ease: EASE.out }}
    >
      {MEMORY_SIGNS.map((sign) => {
        const on = lit === sign.pad;
        return (
          <motion.li
            key={sign.pad}
            data-testid={`memory-sign-${sign.pad}`}
            data-lit={on}
            aria-label={t(`memory.sign.${sign.pad as MemoryPad}`)}
            className="flex h-[330px] w-[280px] items-center justify-center rounded-[40px] border-2"
            style={neonSurface(sign.color, false)}
            initial={false}
            animate={{ scale: on ? 1.05 : 1 }}
            transition={{ duration: on ? 0.08 : 0.18, ease: EASE.out }}
          >
            <NeonSign pad={sign.pad} size={210} lit={on} />
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

/** Dizinin kaç ışığının oynadığı: hangileri olduğu değil, yalnız sayısı. */
export function MemoryDots({ total, filled }: { total: number; filled: number }) {
  return (
    <ol className="flex list-none items-center justify-center gap-4" data-testid="memory-dots" data-filled={filled} aria-hidden="true">
      {Array.from({ length: total }, (_, index) => (
        <li key={index} className={`h-7 w-7 rounded-full border-2 ${index < filled ? "border-accent bg-accent" : "border-line bg-surface-2"}`} />
      ))}
    </ol>
  );
}
