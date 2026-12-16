import { doc, getDoc, setDoc } from "firebase/firestore";

import { db } from "./firebase";
import { retentionExpiry } from "./retention";
import { drawTrayLimit, type TrayState } from "./tray";

/**
 * Tepsinin gizli sınırı: rooms/{id}/secret/tray — yalnız odanın host'u okur
 * (firestore.rules → rooms/secret). Oda belgesi herkese açık olduğu için
 * sınır oraya yazılırsa telefondan görülürdü.
 */
const limitRef = (roomId: string) => doc(db, "rooms", roomId, "secret", "tray");

/** Yeni elin sınırını çeker ve saklar. El odaya yazılmadan ÖNCE çağrılmalı. */
export async function saveNewTrayLimit(roomId: string, gameId: number, hand: number, atLeast = 0): Promise<number> {
  const limit = drawTrayLimit(undefined, atLeast);
  await setDoc(limitRef(roomId), { game_id: gameId, hand, limit, expires_at: retentionExpiry() });
  return limit;
}

/** Elin sınırı; kayıt yoksa taşınan yükten küçük olmayan yenisi çekilir. */
export async function loadTrayLimit(roomId: string, state: Pick<TrayState, "game_id" | "hand" | "play">): Promise<number> {
  const data = (await getDoc(limitRef(roomId))).data();
  if (data && data.game_id === state.game_id && data.hand === state.hand && typeof data.limit === "number") return data.limit;
  return saveNewTrayLimit(roomId, state.game_id, state.hand, state.play.load);
}
