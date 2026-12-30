import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE, SPRING, STAGGER } from "../../lib/motion";
import type { Standing } from "../../lib/standings";
import { AnimatedNumber } from "../AnimatedNumber";
import { ConfettiCanvas } from "../ConfettiCanvas";

/** Podyumun yanındaki listede görünen satır sayısı. */
const LIST_ROWS = 5;

/** Podyum soldan sağa 2. · 1. · 3.; basamaklar sondan başa yükselir, şampiyon en son. */
const PODIUM = [
  { place: 1, height: 300, delay: 0.45 },
  { place: 0, height: 400, delay: 0.95 },
  { place: 2, height: 220, delay: 0.1 },
] as const;

/** Basamak yükselişinin süresi; ad, basamak yerine otururken belirir (sn). */
const RISE_S = DURATION.cinematic / 2;
const NAME_AFTER_S = RISE_S * 0.6;

interface Props {
  standings: readonly Standing[];
  nameOf: (id: string) => string;
  /** Başlık (kimse puan alamadıysa `emptyTitle`). */
  title: string;
  emptyTitle: string;
  /** Şampiyonun adının üstündeki süs (oyunun kendi ışığı). */
  trophy?: ReactNode;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

/**
 * Bitiş: ilk üç podyumda, kalanlar listede. Basamaklar 3 · 2 · 1 sırasıyla
 * yükselir; konfeti, şampiyonun adı yerine oturunca patlar.
 */
export function NeonFinale({ standings, nameOf, title, emptyTitle, trophy, onPlayAgain, onBackToLobby }: Props) {
  const { t } = useLocale();
  const [crowned, setCrowned] = useState(false);
  const rest = standings.slice(3, 3 + LIST_ROWS);
  const more = standings.length - 3 - rest.length;
  const anyPoints = (standings[0]?.score ?? 0) > 0;

  return (
    <>
      {anyPoints && <ConfettiCanvas trigger={crowned} autoCannon className="pointer-events-none" />}
      <div className="absolute bottom-0 left-0 top-0 flex w-[1200px] flex-col">
        <h2 className="text-center text-5xl font-extrabold text-ink">{anyPoints ? title : emptyTitle}</h2>
        <div className="mt-auto flex items-end justify-center gap-6">
          {PODIUM.map(({ place, height, delay }) => {
            const row = standings[place];
            if (!row) return <div key={place} className="w-[370px]" />;
            const first = place === 0;
            const nameDelay = delay + NAME_AFTER_S;
            return (
              <div key={row.id} className="flex w-[370px] flex-col items-center">
                <motion.div
                  className="flex w-full flex-col items-center"
                  initial={{ opacity: 0, y: 40, scale: first ? 0.7 : 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ ...(first ? SPRING.bouncy : SPRING.snappy), delay: nameDelay }}
                  onAnimationComplete={first ? () => setCrowned(true) : undefined}
                >
                  {first && anyPoints && trophy}
                  <p className={`max-w-full truncate font-extrabold leading-tight ${first ? "text-7xl text-accent" : "text-5xl text-ink"}`}>{nameOf(row.id)}</p>
                  <p className={`mt-2 font-semibold text-ink-2 ${first ? "text-4xl" : "text-3xl"}`}>
                    <AnimatedNumber value={row.score} from={0} delay={nameDelay} duration={0.7} format={(n) => t("neon.points", n)} />
                  </p>
                </motion.div>
                <div className="mt-5 w-full overflow-hidden rounded-t-3xl" style={{ height }}>
                  <motion.div
                    className="surface flex h-full w-full justify-center rounded-t-3xl pt-6"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    transition={{ duration: RISE_S, ease: EASE.out, delay }}
                  >
                    <span className={`text-8xl font-extrabold tabular-nums ${first ? "text-accent" : "text-ink-2"}`}>{row.rank}</span>
                  </motion.div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute bottom-0 right-0 top-0 flex w-[480px] flex-col gap-4">
        <ol className="flex flex-col gap-3">
          {rest.map((row, index) => (
            <motion.li
              key={row.id}
              className="surface flex items-center gap-4 rounded-2xl px-6 py-4 text-3xl"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: DURATION.slow, ease: EASE.out, delay: index * STAGGER.base }}
            >
              <span className="w-10 shrink-0 font-extrabold tabular-nums text-ink-2">{row.rank}.</span>
              <span className="min-w-0 flex-1 truncate font-semibold text-ink">{nameOf(row.id)}</span>
              <span className="font-extrabold tabular-nums text-ink">{row.score}</span>
            </motion.li>
          ))}
        </ol>
        {more > 0 && <p className="px-6 text-2xl font-semibold text-ink-2">{t("neon.more", more)}</p>}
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
