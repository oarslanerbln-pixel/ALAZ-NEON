import { useState } from "react";
import { motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { memoryVerdict, type MemoryRevealRow } from "../../lib/memory";
import { DURATION, EASE, SPRING } from "../../lib/motion";
import { NeonStamp } from "../neon/NeonStamp";
import { NeonSign } from "./NeonSign";

/** Satır sayısı; fazlası "+N" olur. */
const VISIBLE_ROWS = 8;
/** Dizi: ilk tabelanın anı, tabelalar arası en uzun aralık ve bütün dizinin payı (sn). */
const SIGN_START = 0.1;
const SIGN_STEP = 0.17;
const SIGNS_TOTAL = 0.55;
/** Hüküm son tabeladan bu kadar sonra iner (sn). */
const STAMP_GAP = 0.25;
/** Damganın vuruşu bu kadar sürede oturur; satırlar bunu bekler (sn). */
const STAMP_LAND = 0.3;
/** Satırlar sondan başa: aralık ve hepsine ayrılan pay (sn). */
const ROW_STEP = 0.17;
const ROWS_TOTAL = 0.36;
const DOT_STEP = 0.025;

/**
 * Sahne 1300×692 px. Az oyuncuda dizi büyür, çok oyuncuda satırlar daralır:
 * dizi + damga şeridi + satırlar her zaman sahneye sığar.
 */
const LARGE = { sign: 116, signGap: 34, answer: 164, stamp: 92, gap: 18, rowGap: 12, rows: 396, maxRow: 100 };
const COMPACT = { sign: 80, signGap: 40, answer: 108, stamp: 84, gap: 17, rowGap: 8, rows: 464, maxRow: 84 };

interface Props {
  sequence: readonly number[];
  rows: readonly MemoryRevealRow[];
  nameOf: (id: string) => string;
  /** Önce doğru dizi ve hüküm görünür; satırlar bundan sonra gelir. */
  showRows: boolean;
  /** Telefonlar sonucu söylüyor: damga gecikmiş olsa da satırlar artık beklemez. */
  resultsOut: boolean;
  /** Turun anahtarı: hüküm her turda yeniden vurulur. */
  roundKey: string;
}

/** Açılış: doğru dizi tabela tabela yanar, hüküm iner, satırlar sondan başa gelir. */
export function MemoryRevealPanel({ sequence, rows, nameOf, showRows, resultsOut, roundKey }: Props) {
  const { t } = useLocale();
  // Yavaş TV'de çizim gecikirse süreölçer damgayı geçmesin: sıra animasyonun kendi saatinden okunur.
  const [stamped, setStamped] = useState(false);
  const rowsVisible = showRows && (stamped || resultsOut);
  const visible = rows.slice(0, VISIBLE_ROWS);
  const more = rows.length - visible.length;
  const size = visible.length <= 4 ? LARGE : COMPACT;
  const count = Math.max(1, visible.length);
  const rowHeight = Math.min(size.maxRow, Math.floor((size.rows - size.rowGap * (count - 1)) / count));
  const roomy = rowHeight >= 70;

  const signStep = Math.min(SIGN_STEP, SIGNS_TOTAL / Math.max(1, sequence.length));
  const stampDelay = SIGN_START + signStep * Math.max(0, sequence.length - 1) + STAMP_GAP;
  const rowStep = Math.min(ROW_STEP, ROWS_TOTAL / Math.max(1, count - 1));

  const verdict = memoryVerdict(rows);
  const stamp =
    verdict.kind === "perfect" ? t("memory.stampPerfect") : verdict.kind === "best" ? t("memory.stampBest", verdict.correct, sequence.length) : t("memory.stampNone");

  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div
        className="surface flex shrink-0 items-center justify-center rounded-3xl"
        style={{ height: size.answer }}
        data-testid="memory-answer"
        data-sequence={sequence.join("")}
      >
        <ol className="flex list-none items-center" style={{ gap: size.signGap }} aria-label={t("memory.sequenceLabel")}>
          {sequence.map((pad, index) => (
            <motion.li
              key={index}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SPRING.bouncy, delay: SIGN_START + index * signStep }}
            >
              <NeonSign pad={pad} size={size.sign} lit animated={false} />
            </motion.li>
          ))}
        </ol>
      </div>

      <div className="relative flex shrink-0 items-center justify-center" style={{ height: size.stamp, marginBlock: size.gap }}>
        <NeonStamp text={stamp} stampKey={roundKey} tone={verdict.kind === "perfect" ? "accent" : "muted"} delay={stampDelay} />
        <motion.span
          aria-hidden="true"
          className="absolute h-0 w-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.01, delay: stampDelay + STAMP_LAND }}
          onAnimationComplete={() => setStamped(true)}
        />
        {rowsVisible && more > 0 && <p className="absolute bottom-0 right-6 text-2xl font-semibold text-ink-2">{t("neon.more", more)}</p>}
      </div>

      {/* Satırların yeri baştan ayrılır: geldiklerinde dizi ve damga kaymaz. */}
      <div className="shrink-0" style={{ height: rowHeight * count + size.rowGap * (count - 1) }}>
        {rowsVisible && (
          <ol className="flex list-none flex-col" style={{ gap: size.rowGap }}>
            {visible.map((row, index) => {
              const delay = (visible.length - 1 - index) * rowStep;
              return (
                <motion.li
                  key={row.id}
                  data-testid={`memory-row-${row.id}`}
                  data-correct={row.correct ?? "none"}
                  data-gain={row.gain}
                  data-perfect={row.perfect}
                  className={`flex items-center gap-6 rounded-2xl border-2 px-8 ${row.perfect ? "border-accent bg-surface-2" : "border-transparent bg-surface"}`}
                  style={{ height: rowHeight }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: row.correct === null ? 0.6 : 1, y: 0 }}
                  transition={{ duration: DURATION.base, ease: EASE.out, delay }}
                >
                  <span className={`w-[320px] shrink-0 truncate font-semibold text-ink ${roomy ? "text-4xl" : "text-3xl"}`}>{nameOf(row.id)}</span>
                  <span className={`flex shrink-0 items-center ${roomy ? "gap-3" : "gap-2.5"}`} aria-hidden="true">
                    {sequence.map((_, light) => (
                      <span key={light} className={`relative rounded-full border-2 border-line bg-surface-2 ${roomy ? "h-8 w-8" : "h-6 w-6"}`}>
                        {light < (row.correct ?? 0) && (
                          <motion.span
                            className="absolute -inset-0.5 rounded-full bg-accent"
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ ...SPRING.snappy, delay: delay + 0.1 + light * DOT_STEP }}
                          />
                        )}
                      </span>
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
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
