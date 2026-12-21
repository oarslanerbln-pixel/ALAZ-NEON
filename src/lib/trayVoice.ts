import type { RoomStatus } from "../types/database";
import type { TrayChoice } from "./tray";

/**
 * SON BARDAK garsonunun replikleri (ElevenLabs, `public/tray/ses/<replik>.<dil>.mp3`,
 * `scripts/blender/ses_isle.sh`). TV hangi anda hangisini söyleyeceğini buradan
 * öğrenir; aynı anın iki repliği el ve hamleye göre sırayla gelir.
 */
export const WAITER_LINES = [
  "acilis",
  "hafif-1",
  "hafif-2",
  "agir-1",
  "agir-2",
  "risk-1",
  "risk-2",
  "pas",
  "devrildi-1",
  "devrildi-2",
  "yeni-tepsi",
  "kazanan",
] as const;
export type WaiterLine = (typeof WAITER_LINES)[number];

/** Bu riskten sonra (sıradaki ağır bardağın devirme olasılığı) garson telaşlanır. */
export const WAITER_PANIC_RISK = 0.5;

export interface WaiterMoment {
  status: RoomStatus;
  hand: number;
  move: number;
  /** Son hamle (bardak kondu ya da pas). */
  choice: TrayChoice | null;
  /** Hamleden sonra sıradaki ağır bardağın riski (0–1). */
  risk: number;
}

/** O an söylenecek replik; susacaksa null. */
export function waiterLine(m: WaiterMoment): WaiterLine | null {
  const second = (m.hand + m.move) % 2 === 1;
  switch (m.status) {
    case "tray_vote":
      if (m.move !== 0) return null;
      return m.hand === 0 ? "acilis" : "yeni-tepsi";
    case "tray_place":
      if (m.choice === "pass") return "pas";
      if (m.risk >= WAITER_PANIC_RISK) return second ? "risk-2" : "risk-1";
      if (m.choice === "heavy") return second ? "agir-2" : "agir-1";
      if (m.choice === "light") return second ? "hafif-2" : "hafif-1";
      return null;
    case "tray_topple":
      return second ? "devrildi-2" : "devrildi-1";
    case "tray_finished":
      return "kazanan";
    default:
      return null;
  }
}

export const waiterVoiceUrl = (line: WaiterLine, locale: string) => `/tray/ses/${line}.${locale}.mp3`;
