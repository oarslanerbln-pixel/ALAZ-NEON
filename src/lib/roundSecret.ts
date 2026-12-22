import { doc, getDoc, setDoc } from "firebase/firestore";

import { isLightCount } from "./count";
import { db } from "./firebase";
import { isMemorySequence } from "./memory";
import { isOddSecret, type OddSecret } from "./odd";
import { retentionExpiry } from "./retention";

/**
 * Turun gizlisi (KAÇ IŞIK? ışık sayısı, AKLINDA TUT dizisi, FARKLI OLAN hücresi):
 * rooms/{id}/secret/<oyun> — yalnız odanın host'u okur (firestore.rules →
 * rooms/secret). Oda belgesi herkese açık olduğu için gizli oraya yazılırsa
 * telefondan okunurdu. TV yenilenirse tur buradan kaldığı yerden sürer.
 */
const secretRef = (roomId: string, game: "count" | "memory" | "odd") => doc(db, "rooms", roomId, "secret", game);

export interface CountSecret {
  count: number;
  seed: number;
}

/** Turun ışıkları. Tur odaya yazılmadan ÖNCE çağrılmalı. */
export async function saveCountSecret(roomId: string, gameId: number, round: number, secret: CountSecret): Promise<void> {
  await setDoc(secretRef(roomId, "count"), { game_id: gameId, round, ...secret, expires_at: retentionExpiry() });
}

/** Bu tura ait kayıt yoksa null: çağıran yeni tur açar. */
export async function loadCountSecret(roomId: string, gameId: number, round: number): Promise<CountSecret | null> {
  const data = (await getDoc(secretRef(roomId, "count"))).data();
  if (!data || data.game_id !== gameId || data.round !== round) return null;
  return isLightCount(data.count) && typeof data.seed === "number" ? { count: data.count, seed: data.seed } : null;
}

/** Turun dizisi. Tur odaya yazılmadan ÖNCE çağrılmalı. */
export async function saveMemorySequence(roomId: string, gameId: number, round: number, sequence: number[]): Promise<void> {
  await setDoc(secretRef(roomId, "memory"), { game_id: gameId, round, sequence, expires_at: retentionExpiry() });
}

/** Bu tura ait kayıt yoksa null: çağıran yeni tur açar. */
export async function loadMemorySequence(roomId: string, gameId: number, round: number, length: number): Promise<number[] | null> {
  const data = (await getDoc(secretRef(roomId, "memory"))).data();
  if (!data || data.game_id !== gameId || data.round !== round) return null;
  return isMemorySequence(data.sequence, length) ? data.sequence : null;
}

/** Turun farklı şekli. Tur odaya yazılmadan ÖNCE çağrılmalı. */
export async function saveOddSecret(roomId: string, gameId: number, round: number, secret: OddSecret): Promise<void> {
  await setDoc(secretRef(roomId, "odd"), { game_id: gameId, round, cell: secret.cell, base: secret.base, expires_at: retentionExpiry() });
}

/** Bu tura ait kayıt yoksa null: çağıran yeni tur açar. */
export async function loadOddSecret(roomId: string, gameId: number, round: number): Promise<OddSecret | null> {
  const data = (await getDoc(secretRef(roomId, "odd"))).data();
  if (!data || data.game_id !== gameId || data.round !== round) return null;
  return isOddSecret(data, round) ? { cell: data.cell, base: data.base } : null;
}
