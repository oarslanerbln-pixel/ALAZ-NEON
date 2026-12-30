import { motion } from "framer-motion";

import { useFinalSeconds } from "../../hooks/useFinalSeconds";
import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE, SPRING } from "../../lib/motion";
import { neonSurface } from "../neon/neonArt";
import { NeonFinalCount } from "../neon/NeonFinalCount";
import { MEMORY_SIGNS, type MemoryPad } from "./memoryArt";
import { NeonSign } from "./NeonSign";

interface Props {
  /** Yanan tabela; hiçbiri yanmıyorsa null. */
  lit: number | null;
  /** Cevap sırası telefonlarda: tabelalar geri çekilir. */
  dimmed: boolean;
  /** Cevap süresinin bitişi; cevap sırası dışında null. */
  endsAt: number | null;
}

/**
 * TV'deki dört tabela: soldan sağa ay, yıldız, kalp, şimşek. Sahnenin bütün
 * genişliğini (1300 px) kaplar. Son üç saniyede daha da solar ki ortadaki
 * "3 · 2 · 1" temiz okunsun; o an tabelalarda bilgi yoktur.
 */
export function MemorySignRow({ lit, dimmed, endsAt }: Props) {
  const { t } = useLocale();
  const final = useFinalSeconds(endsAt) !== null;
  return (
    <div className="relative">
      <motion.ul
        className="flex list-none items-center justify-center gap-7"
        initial={false}
        animate={{ opacity: final ? 0.12 : dimmed ? 0.45 : 1, scale: dimmed ? 0.96 : 1 }}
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
              className="flex h-[480px] w-[304px] items-center justify-center rounded-[48px] border-2"
              style={neonSurface(sign.color, false)}
              initial={false}
              // Yanış bir vuruş: hızla büyür, hafif aşar, sönerken yerine oturur.
              animate={{ scale: on ? 1.06 : 1 }}
              transition={on ? SPRING.bouncy : { duration: DURATION.base, ease: EASE.out }}
            >
              <NeonSign pad={sign.pad} size={264} lit={on} />
            </motion.li>
          );
        })}
      </motion.ul>
      <NeonFinalCount endsAt={endsAt} />
    </div>
  );
}

/** Dizinin kaç ışığının oynadığı: hangileri olduğu değil, yalnız sayısı. */
export function MemoryDots({ total, filled }: { total: number; filled: number }) {
  return (
    <ol className="flex list-none items-center justify-center gap-6" data-testid="memory-dots" data-filled={filled} aria-hidden="true">
      {Array.from({ length: total }, (_, index) => (
        <li key={index} className="relative h-11 w-11 rounded-full border-2 border-line bg-surface-2">
          <motion.span
            className="absolute -inset-0.5 rounded-full bg-accent"
            initial={false}
            animate={{ opacity: index < filled ? 1 : 0, scale: index < filled ? 1 : 0.4 }}
            transition={SPRING.snappy}
          />
        </li>
      ))}
    </ol>
  );
}
