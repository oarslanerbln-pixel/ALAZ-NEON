import { AnimatePresence, LayoutGroup, motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { SPRING } from "../../lib/motion";
import { rankClimbs, type Standing } from "../../lib/standings";
import { AnimatedNumber } from "../AnimatedNumber";

/** Tabloda görünen satır sayısı; fazlası "+N" olur. */
const VISIBLE_ROWS = 8;

const NO_ONE: ReadonlySet<string> = new Set();
const NO_GAINS: Readonly<Record<string, number>> = {};

interface Props {
  standings: readonly Standing[];
  nameOf: (id: string) => string;
  /** Bu turda puan alanlar: puanları vurgu renginde. */
  gained: ReadonlySet<string>;
  /** Tur sürerken cevabını gönderenler: adlarının yanında onay belirir. */
  answered?: ReadonlySet<string>;
  /** Sonuç anında bu turun kazançları: "+180" rozeti ve sıra yükselişi. */
  gains?: Readonly<Record<string, number>>;
  /** `data-testid` öneki ("count" → count-standing-<id>). */
  testId: string;
}

/**
 * TV'nin sağındaki canlı puan tablosu. Tur sürerken kimin cevapladığını,
 * sonuçta kimin ne kazandığını ve kimin yükseldiğini aynı satırda gösterir.
 */
export function NeonStandings({ standings, nameOf, gained, answered = NO_ONE, gains = NO_GAINS, testId }: Props) {
  const { t } = useLocale();
  const rows = standings.slice(0, VISIBLE_ROWS);
  const more = standings.length - rows.length;
  const climbs = rankClimbs(standings, gains);
  return (
    <aside className="surface absolute right-0 top-0 w-[420px] rounded-3xl px-4 py-6">
      <h2 className="px-3 text-3xl font-extrabold text-ink">{t("neon.standings")}</h2>
      <LayoutGroup>
        <ol className="mt-4 flex flex-col gap-2">
          {rows.map((row) => {
            const gain = gains[row.id] ?? 0;
            const climbed = (climbs[row.id] ?? 0) > 0;
            return (
              <motion.li
                key={row.id}
                layout
                transition={SPRING.layout}
                data-testid={`${testId}-standing-${row.id}`}
                data-score={row.score}
                data-answered={answered.has(row.id)}
                className={`flex items-center gap-2 rounded-2xl px-3 py-3 text-3xl ${row.rank === 1 && row.score > 0 ? "surface-2" : ""}`}
              >
                <span className={`w-12 shrink-0 font-extrabold tabular-nums ${climbed ? "text-accent" : "text-ink-2"}`}>
                  {climbed ? `▲${row.rank}` : `${row.rank}.`}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">{nameOf(row.id)}</span>
                <AnimatePresence mode="popLayout" initial={false}>
                  {gain > 0 ? (
                    <motion.span
                      key="gain"
                      className="shrink-0 text-2xl font-extrabold tabular-nums text-accent"
                      initial={{ opacity: 0, scale: 0.5, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={SPRING.bouncy}
                    >
                      +{gain}
                    </motion.span>
                  ) : answered.has(row.id) ? (
                    <motion.span
                      key="answered"
                      aria-label={t("neon.sent")}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-extrabold leading-none text-bg"
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0 }}
                      transition={SPRING.bouncy}
                    >
                      ✓
                    </motion.span>
                  ) : null}
                </AnimatePresence>
                <AnimatedNumber value={row.score} duration={0.6} className={`shrink-0 font-extrabold ${gained.has(row.id) ? "text-accent" : "text-ink"}`} />
              </motion.li>
            );
          })}
        </ol>
      </LayoutGroup>
      {more > 0 && <p className="mt-3 px-4 text-2xl font-semibold text-ink-2">{t("neon.more", more)}</p>}
    </aside>
  );
}
