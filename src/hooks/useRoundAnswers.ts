import { useEffect, useState } from "react";
import { collection, onSnapshot, query, Timestamp, where } from "firebase/firestore";

import { db } from "../lib/firebase";

export interface RoundAnswer {
  playerId: string;
  /** Oyuna özgü içerik; oyunun kendi `parse…` fonksiyonundan geçirilmeli. */
  data: unknown;
  /** Sunucu saati (ms). Damgasız cevap sona atılır. */
  at: number;
}

const NONE: readonly RoundAnswer[] = [];

/**
 * Turun cevapları (yalnız host okuyabilir): geliş sırasıyla, oyuncu başına ilk
 * cevap. `loaded` ilk okuma gelene kadar false kalır; TV yenilendiyse tur ondan
 * önce kapatılmamalı (yoksa verilmiş cevaplar boş sayılırdı). Okuma hatasında
 * `loaded` true olur ve liste boş kalır: oyun takılmaz, süre dolunca tur kapanır.
 */
export function useRoundAnswers(roomId: string, roundKey: string, enabled: boolean): { loaded: boolean; answers: readonly RoundAnswer[] } {
  const [state, setState] = useState<{ key: string; answers: readonly RoundAnswer[] }>({ key: "", answers: NONE });

  useEffect(() => {
    if (!enabled || !roundKey) return;
    const q = query(collection(db, "answers"), where("room_id", "==", roomId), where("round_letter", "==", roundKey));
    return onSnapshot(
      q,
      (snap) => {
        const all: RoundAnswer[] = [];
        snap.forEach((d) => {
          const a = d.data();
          if (typeof a.player_id !== "string") return;
          all.push({ playerId: a.player_id, data: a.data, at: a.created_at instanceof Timestamp ? a.created_at.toMillis() : Number.MAX_SAFE_INTEGER });
        });
        all.sort((x, y) => x.at - y.at);
        const seen = new Set<string>();
        const first = all.filter((a) => (seen.has(a.playerId) ? false : (seen.add(a.playerId), true)));
        setState({ key: roundKey, answers: first });
      },
      (err) => {
        console.error("[useRoundAnswers] Cevaplar okunamadı:", err);
        setState((prev) => (prev.key === roundKey ? prev : { key: roundKey, answers: NONE }));
      },
    );
  }, [enabled, roundKey, roomId]);

  const loaded = state.key === roundKey && roundKey !== "";
  return { loaded, answers: loaded ? state.answers : NONE };
}
