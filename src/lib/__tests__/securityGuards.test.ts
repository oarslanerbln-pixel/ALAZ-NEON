import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";

import { generateCode } from "../codes";
import { secureRandom } from "../secureRandom";
import { compareArrival } from "../timestamps";

const SRC = join(process.cwd(), "src");
const files = (readdirSync(SRC, { recursive: true }) as string[])
  .map((f) => f.replace(/\\/g, "/"))
  .filter((f) => /\.tsx?$/.test(f) && !/__tests__|\.test\./.test(f));
const source = (f: string) => readFileSync(join(SRC, f), "utf8");

/**
 * Yeni oyun eklenirken korumanın atlanmasını derlemeden önce yakalar
 * (bkz. docs/guvenlik.md). Düşerse kuralı gevşetme; ortak yolu kullan.
 */
describe("yeni oyunlar için güvenlik bekçileri", () => {
  it("cevaplar yalnız lib/answerWrites ile yazılır", () => {
    const writers = files.filter((f) =>
      /(?:addDoc|setDoc)\(\s*(?:collection|doc)\(\s*db,\s*["'`]answers/.test(source(f)),
    );
    expect(writers).toEqual(["lib/answerWrites.ts"]);
  });

  it("telefon oda belgesine yazmaz (tek istisna bomba paslama)", () => {
    const writers = files.filter(
      (f) => f.startsWith("pages/player/") && /(?:updateDoc|setDoc)\(\s*doc\(\s*db,\s*["'`]rooms/.test(source(f)),
    );
    expect(writers).toEqual(["pages/player/bomb/PlayerBombController.tsx"]);
  });

  it("sonucu etkileyen mantıkta Math.random yok; yalnız ses ve konfeti kullanır", () => {
    const users = files.filter((f) => f.startsWith("lib/") && /Math\.random\b(?!`)/.test(source(f)));
    expect(users.sort()).toEqual(["lib/audio.ts", "lib/confetti.ts", "lib/soundSynth.ts"]);
  });

  it("hosting başlıkları çerçevelemeyi ve yabancı betiği engeller", () => {
    const hosting = JSON.parse(readFileSync(join(process.cwd(), "firebase.json"), "utf8")).hosting;
    const csp: string = hosting.headers[0].headers.find((h: { key: string }) => h.key === "Content-Security-Policy").value;
    expect(csp).toContain("script-src 'self';");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});

describe("rastgelelik ve geliş sırası", () => {
  it("secureRandom [0, 1) aralığında; kod alfabesinin tamamı üretilir", () => {
    for (let i = 0; i < 1_000; i++) {
      const n = secureRandom();
      expect(n >= 0 && n < 1).toBe(true);
    }
    expect(new Set(generateCode(5_000)).size).toBe(32);
  });

  it("telefonun yazdığı eski tarih sunucu damgasının önüne geçemez", () => {
    const honest = { created_at: Timestamp.fromMillis(2_000) };
    const later = { created_at: Timestamp.fromMillis(3_000) };
    const faked = { created_at: new Date(0).toISOString() };
    expect([faked, later, honest].sort(compareArrival)).toEqual([honest, later, faked]);
  });
});
