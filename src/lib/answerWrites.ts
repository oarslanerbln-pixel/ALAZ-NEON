import { addDoc, collection, doc, serverTimestamp, setDoc } from "firebase/firestore";

import { db } from "./firebase";
import { retentionExpiry } from "./retention";

export interface AnswerInput {
  roomId: string;
  playerId: string;
  /** Turu ayıran anahtar (harf, soru sırası, tur kimliği) — en çok 64 karakter. */
  round: string;
  roundIndex?: number;
  /** Oyuna özgü içerik; düz değerler, toplam 8.000 karakteri aşamaz. */
  data: Record<string, string | number>;
  /** Verilirse belge kimliği: tur başına tek cevap kuralca garanti olur. */
  id?: string;
}

/**
 * Telefonun oyuna yazdığı TEK yol. `firestore.rules` → isValidAnswer bu zarfı
 * bekler; yeni oyun bunu kullandığında kural değişmeden korunur
 * (bkz. docs/guvenlik.md). Zamanı sunucu damgalar.
 */
export function submitAnswer({ roomId, playerId, round, roundIndex, data, id }: AnswerInput): Promise<unknown> {
  const answer = {
    room_id: roomId,
    player_id: playerId,
    round_letter: round,
    ...(roundIndex === undefined ? {} : { round_index: roundIndex }),
    data,
    created_at: serverTimestamp(),
    expires_at: retentionExpiry(),
  };
  return id ? setDoc(doc(db, "answers", id), answer) : addDoc(collection(db, "answers"), answer);
}
