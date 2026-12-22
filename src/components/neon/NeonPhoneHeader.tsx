import { useLocale } from "../../hooks/useLocale";
import { NeonTimerBar } from "./NeonTimerBar";

interface Props {
  round: number;
  rounds: number;
  score: number;
  /** Süre çubuğu; süresiz anlarda null (yer boş kalır, düzen oynamaz). */
  timer: { key: string; endsAt: number; totalMs: number } | null;
}

/** Telefonun üst şeridi: süre, tur ve oyuncunun puanı. */
export function NeonPhoneHeader({ round, rounds, score, timer }: Props) {
  const { t } = useLocale();
  return (
    <header className="flex flex-col gap-3">
      <div className="h-1.5">{timer && <NeonTimerBar key={timer.key} endsAt={timer.endsAt} totalMs={timer.totalMs} className="h-1.5" />}</div>
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold tabular-nums text-accent">{t("neon.round", round + 1, rounds)}</p>
        <p className="surface rounded-full px-4 py-1.5 text-sm font-bold tabular-nums text-ink" data-testid="neon-my-score" data-score={score}>
          {t("neon.points", score)}
        </p>
      </div>
    </header>
  );
}
