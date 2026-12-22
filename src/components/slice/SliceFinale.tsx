import { motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE } from "../../lib/motion";
import type { SliceStanding } from "../../lib/slice";
import { DessertImage } from "./SliceArt";

/** Podyumun yanındaki listede görünen satır sayısı. */
const LIST_ROWS = 5;

/** Podyum soldan sağa 2. · 1. · 3.; basamaklar sondan başa yükselir. */
const PODIUM = [
  { place: 1, height: 300, delay: 0.5 },
  { place: 0, height: 400, delay: 0.9 },
  { place: 2, height: 220, delay: 0.2 },
] as const;

interface Props {
  standings: readonly SliceStanding[];
  nameOf: (id: string) => string;
  /** Şampiyonun önüne konan dilim (son vitrinin en pahalı tatlısı). */
  trophy: number | null;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

/** Bitiş: ilk üç podyumda, kalanlar listede. */
export function SliceFinale({ standings, nameOf, trophy, onPlayAgain, onBackToLobby }: Props) {
  const { t } = useLocale();
  const rest = standings.slice(3, 3 + LIST_ROWS);
  const more = standings.length - 3 - rest.length;
  const anyPoints = (standings[0]?.score ?? 0) > 0;

  return (
    <>
      <div className="absolute bottom-0 left-0 top-0 flex w-[1200px] flex-col">
        <h2 className="text-center text-5xl font-extrabold text-ink">{t(anyPoints ? "slice.champion" : "slice.nobodyAte")}</h2>
        <div className="mt-auto flex items-end justify-center gap-6">
          {PODIUM.map(({ place, height, delay }) => {
            const row = standings[place];
            if (!row) return <div key={place} className="w-[370px]" />;
            const first = place === 0;
            return (
              <motion.div
                key={row.id}
                className="flex w-[370px] flex-col items-center"
                initial={{ opacity: 0, y: 80 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.cinematic / 2, ease: EASE.out, delay }}
              >
                {first && anyPoints && trophy !== null && <DessertImage dessert={trophy} className="mb-4 h-44 w-64" />}
                <p className={`max-w-full truncate font-extrabold leading-tight ${first ? "text-7xl text-accent" : "text-5xl text-ink"}`}>{nameOf(row.id)}</p>
                <p className={`mt-2 font-semibold tabular-nums text-ink-2 ${first ? "text-4xl" : "text-3xl"}`}>{t("slice.points", row.score)}</p>
                <div className="surface mt-5 flex w-full justify-center rounded-t-3xl pt-6" style={{ height }}>
                  <span className={`text-8xl font-extrabold tabular-nums ${first ? "text-accent" : "text-ink-2"}`}>{row.rank}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="absolute bottom-0 right-0 top-0 flex w-[480px] flex-col gap-4">
        <ol className="flex flex-col gap-3">
          {rest.map((row) => (
            <li key={row.id} className="surface flex items-center gap-4 rounded-2xl px-6 py-4 text-3xl">
              <span className="w-10 shrink-0 font-extrabold tabular-nums text-ink-2">{row.rank}.</span>
              <span className="min-w-0 flex-1 truncate font-semibold text-ink">{nameOf(row.id)}</span>
              <span className="font-extrabold tabular-nums text-ink">{row.score}</span>
            </li>
          ))}
        </ol>
        {more > 0 && <p className="px-6 text-2xl font-semibold text-ink-2">{t("slice.more", more)}</p>}
        <div className="mt-auto flex flex-col gap-4">
          <button type="button" className="btn-primary px-10 py-5 text-3xl" onClick={onPlayAgain}>
            {t("race.playAgain")}
          </button>
          <button type="button" className="btn-secondary px-10 py-5 text-3xl" onClick={onBackToLobby}>
            {t("race.backToLobby")}
          </button>
        </div>
      </div>
    </>
  );
}
