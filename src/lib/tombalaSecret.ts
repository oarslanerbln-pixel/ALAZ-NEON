import { doc, getDoc, setDoc } from "firebase/firestore";

import { db } from "./firebase";
import { retentionExpiry } from "./retention";
import { secureRandom } from "./secureRandom";
import { isTombalaBag, shuffleBag } from "./tombala";

/**
 * Tombala torbası (taşların çekiliş sırası): rooms/{id}/secret/tombala — yalnız
 * odanın host'u okur (firestore.rules → rooms/secret). Oda belgesi herkese
 * açık olduğu için sıra oraya yazılırsa telefondan sıradaki taş görülürdü.
 */
const bagRef = (roomId: string) => doc(db, "rooms", roomId, "secret", "tombala");

/** Yeni oyunun torbasını karıştırıp saklar. Oyun odaya yazılmadan ÖNCE çağrılmalı. */
export async function saveNewTombalaBag(roomId: string, gameId: number): Promise<number[]> {
  const bag = shuffleBag(secureRandom);
  await setDoc(bagRef(roomId), { game_id: gameId, bag, expires_at: retentionExpiry() });
  return bag;
}

/** Oyunun torbası; kayıt yoksa ya da başka oyuna aitse yenisi karıştırılır. */
export async function loadTombalaBag(roomId: string, gameId: number): Promise<number[]> {
  const data = (await getDoc(bagRef(roomId))).data();
  if (data && data.game_id === gameId && isTombalaBag(data.bag)) return data.bag;
  return saveNewTombalaBag(roomId, gameId);
}
