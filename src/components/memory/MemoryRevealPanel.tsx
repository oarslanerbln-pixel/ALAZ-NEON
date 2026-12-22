import { motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import type { MemoryRevealRow } from "../../lib/memory";
import { DURATION, EASE } from "../../lib/motion";
import { NeonSign } from "./NeonSign";

/** Satır sayısı; fazlası "+N" olur. */
const VISIBLE_ROWS = 8;
/** Satırların tek tek belirme aralığı (sn). */
const ROW_STAGGER = 0.09;

interface Props {
  sequence: readonly number[];
  rows: readonly MemoryRevealRow[];
  nameOf: (id: string) => string;
  /** Önce doğru dizi görünür; satırlar bundan sonra gelir. */
  showRows: boolean;
}

/** Açılış: doğru dizi, altında oyuncu başına kaç ışığı bildiği. */
export function MemoryRevealPanel({ sequence, rows, nameOf, showRows }: Props) {
  const { t } = useLocale();
  const visible = rows.slice(0, VISIBLE_ROWS);
  const more = rows.length - visible.length;
  const roomy = visible.length <= 5;

  return (
    <div className="flex h-full w-full flex-col">
      <div
        className={`surface flex items-center gap-8 rounded-3xl px-8 ${roomy ? "py-7" : "py-5"}`}
        data-testid="memory-answer"
        data-sequence={sequence.join("")}
      >
        <p className={`shrink-0 font-bold text-ink-2 ${roomy ? "max-w-[260px] text-4xl leading-tight" : "text-3xl"}`}>{t("memory.sequenceLabel")}</p>
        <ol className={`flex list-none items-center ${roomy ? "gap-9" : "gap-7"}`}>
          {sequence.map((pad, index) => (
            <motion.li
              key={index}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: DURATION.base, ease: EASE.out, delay: 0.15 + index * 0.1 }}
            >
              <NeonSign pad={pad} size={roomy ? 84 : 68} lit animated={false} />
            </motion.li>
          ))}
        </ol>
      </div>

      {showRows && (
        <ol className={`mt-5 flex list-none flex-col ${roomy ? "gap-3" : "gap-2"}`}>
          {visible.map((row, index) => (
            <motion.li
              key={row.id}
              data-testid={`memory-row-${row.id}`}
              data-correct={row.correct ?? "none"}
              data-gain={row.gain}
              data-perfect={row.perfect}
              className={`flex items-center gap-6 rounded-2xl border-2 ${roomy ? "h-[88px] px-8" : "h-[56px] px-6"} ${
                row.perfect ? "border-accent bg-surface-2" : "border-transparent bg-surface"
              }`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: row.correct === null ? 0.6 : 1, y: 0 }}
              transition={{ duration: DURATION.slow, ease: EASE.out, delay: index * ROW_STAGGER }}
            >
              <span className={`w-[320px] shrink-0 truncate font-semibold text-ink ${roomy ? "text-4xl" : "text-3xl"}`}>{nameOf(row.id)}</span>
              <span className={`flex shrink-0 items-center ${roomy ? "gap-3" : "gap-2.5"}`} aria-hidden="true">
                {sequence.map((_, light) => (
                  <span
                    key={light}
                    className={`rounded-full border-2 ${roomy ? "h-8 w-8" : "h-6 w-6"} ${
                      light < (row.correct ?? 0) ? "border-accent bg-accent" : "border-line bg-surface-2"
                    }`}
                  />
                ))}
              </span>
              {row.perfect && (
                <span className="shrink-0 rounded-full bg-accent px-5 py-1 text-2xl font-extrabold text-bg" data-testid="memory-perfect">
                  {t("memory.perfect")}
                </span>
              )}
              <span
                className={`ml-auto shrink-0 text-right font-extrabold tabular-nums ${roomy ? "text-4xl" : "text-3xl"} ${
                  row.gain > 0 ? "text-accent" : "text-ink-2"
                }`}
              >
                {row.correct === null ? <span className="text-2xl font-semibold">{t("memory.noAnswerTag")}</span> : t("neon.gain", row.gain)}
              </span>
            </motion.li>
          ))}
        </ol>
      )}
      {showRows && more > 0 && <p className="mt-3 px-6 text-2xl font-semibold text-ink-2">{t("neon.more", more)}</p>}
    </div>
  );
}
