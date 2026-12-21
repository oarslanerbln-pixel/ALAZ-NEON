import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { WAITER_LINES, waiterLine, waiterVoiceUrl, type WaiterMoment } from "./trayVoice";

const at = (m: Partial<WaiterMoment>): WaiterMoment => ({ status: "tray_vote", hand: 0, move: 0, choice: null, risk: 0, ...m });

describe("waiterLine", () => {
  it("oyun başında açılış, yeni elde yeni tepsi, hamle arasında susar", () => {
    expect(waiterLine(at({}))).toBe("acilis");
    expect(waiterLine(at({ hand: 2 }))).toBe("yeni-tepsi");
    expect(waiterLine(at({ move: 3 }))).toBeNull();
  });

  it("bardak türüne göre konuşur, iki replik sırayla gelir", () => {
    expect(waiterLine(at({ status: "tray_place", move: 1, choice: "light" }))).toBe("hafif-2");
    expect(waiterLine(at({ status: "tray_place", move: 2, choice: "light" }))).toBe("hafif-1");
    expect(waiterLine(at({ status: "tray_place", move: 2, choice: "heavy" }))).toBe("agir-1");
    expect(waiterLine(at({ status: "tray_place", move: 1, choice: "pass", risk: 0.9 }))).toBe("pas");
  });

  it("risk yüksekse bardak türünden bağımsız telaşlanır", () => {
    expect(waiterLine(at({ status: "tray_place", move: 4, choice: "light", risk: 0.5 }))).toBe("risk-1");
    expect(waiterLine(at({ status: "tray_place", move: 5, choice: "heavy", risk: 0.8 }))).toBe("risk-2");
  });

  it("devrilme ve bitiş", () => {
    expect(waiterLine(at({ status: "tray_topple", move: 6 }))).toBe("devrildi-1");
    expect(waiterLine(at({ status: "tray_topple", move: 7 }))).toBe("devrildi-2");
    expect(waiterLine(at({ status: "tray_finished" }))).toBe("kazanan");
    expect(waiterLine(at({ status: "tray_intro" }))).toBeNull();
  });

  it("her replik üç dilde de var", () => {
    for (const line of WAITER_LINES)
      for (const locale of ["tr", "de", "en"]) expect(existsSync(`public${waiterVoiceUrl(line, locale)}`), `${line}.${locale}`).toBe(true);
  });
});
