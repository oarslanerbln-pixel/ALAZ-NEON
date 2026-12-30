import { useLocale } from "../../hooks/useLocale";
import type { SliceStanding } from "../../lib/slice";
import { NeonFinale } from "../neon/NeonFinale";
import { DessertImage } from "./SliceArt";

interface Props {
  standings: readonly SliceStanding[];
  nameOf: (id: string) => string;
  /** Şampiyonun önüne konan dilim (son vitrinin en pahalı tatlısı). */
  trophy: number | null;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

/** SON DİLİM'in bitişi: ortak podyum, kupa yerine tatlı. */
export function SliceFinale({ trophy, ...finale }: Props) {
  const { t } = useLocale();
  return (
    <NeonFinale
      {...finale}
      title={t("slice.champion")}
      emptyTitle={t("slice.nobodyAte")}
      trophy={trophy !== null && <DessertImage dessert={trophy} className="mb-4 h-44 w-64" />}
    />
  );
}
