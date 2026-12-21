import { LayoutGroup, motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { SPRING } from "../../lib/motion";
import type { Standing } from "../../lib/standings";
import { AnimatedNumber } from "../AnimatedNumber";

/** Tabloda görünen satır sayısı; fazlası "+N" olur. */
const VISIBLE_ROWS = 8;

interface Props {
  standings: readonly Standing[];
  nameOf: (id: string) => string;
  /** Bu turda puan alanlar: puanları vurgu renginde. */
  gained: ReadonlySet<string>;
  /** `data-testid` öneki ("count" → count-standing-<id>). */
  testId: string;
}

/** TV'nin sağındaki canlı puan tablosu. */
export function NeonStandings({ standings, nameOf, gained, testId }: Props) {
  const { t } = useLocale();
  const rows = standings.slice(0, VISIBLE_ROWS);
  const more = standings.length - rows.length;
  return (
    <aside className="surface absolute right-0 top-0 w-[420px] rounded-3xl px-6 py-6">
      <h2 className="px-2 text-3xl font-extrabold text-ink">{t("neon.standings")}</h2>
      <LayoutGroup>
        <ol className="mt-4 flex flex-col gap-2">
          {rows.map((row) => (
            <motion.li
              key={row.id}
              layout
              transition={SPRING.layout}
              data-testid={`${testId}-standing-${row.id}`}
              data-score={row.score}
              className={`flex items-center gap-4 rounded-2xl px-4 py-3 text-3xl ${row.rank === 1 && row.score > 0 ? "surface-2" : ""}`}
            >
              <span className="w-10 shrink-0 font-extrabold tabular-nums text-ink-2">{row.rank}.</span>
              <span className="min-w-0 flex-1 truncate font-semibold text-ink">{nameOf(row.id)}</span>
              <AnimatedNumber value={row.score} duration={0.6} className={`font-extrabold ${gained.has(row.id) ? "text-accent" : "text-ink"}`} />
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>
      {more > 0 && <p className="mt-3 px-4 text-2xl font-semibold text-ink-2">{t("neon.more", more)}</p>}
    </aside>
  );
}
