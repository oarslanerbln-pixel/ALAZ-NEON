import { test, expect, type Browser, type Page } from "@playwright/test";
import {
  closeAll,
  expectTvPlayerCount,
  joinFromQr,
  newPhone,
  openNight,
  realErrors,
  scanTvQr,
  startGameFromDashboard,
  type Phone,
  type Tv,
} from "./support/cafe";
import { adminGet, adminQuery, adminUpdate, clearAuth, clearFirestore } from "./support/emulator";

/**
 * SON BARDAK: sırayla bardak koyma, devrilme ve bitiş. Gizli sınır rastgele
 * olduğu için emülatörden sabitlenir (kuralları atlayan yönetici yazımı);
 * oy ve hamleler gerçek TV ve telefon ekranlarından geçer.
 */
test.beforeEach(async () => {
  await clearFirestore();
  await clearAuth();
});

type Tray = {
  game_id: number;
  teams: string[];
  members: Record<string, string>;
  hand: number;
  hands: number;
  move: number;
  play: { load: number; order: string[]; turn: number; pot: Record<string, number>; toppledBy: string | null };
  banked: Record<string, number>;
  glasses: string[];
  winners: string[];
};

/** `E2E_SHOTS=1`: belge için ekran görüntüsü (docs/gorsel/son-bardak). */
const shot = async (page: Page, name: string) => {
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `docs/gorsel/son-bardak/${name}.jpg`, quality: 85 });
};

const roomOf = (id: string) => adminGet(`rooms/${id}`);
const trayOf = async (id: string) => (await roomOf(id))?.tray as Tray;

async function night(browser: Browser, n: number) {
  const tv = await openNight(browser);
  const joinUrl = await scanTvQr(tv);
  const phones: Phone[] = [];
  for (let i = 0; i < n; i++) phones.push(await newPhone(browser, i, `SPIELER${i + 1}`));
  await Promise.all(phones.map((p) => joinFromQr(p, joinUrl)));
  await expectTvPlayerCount(tv.page, n);
  await shot(tv.page, "tv-lobi");
  await shot(phones[0].page, "telefon-lobi");
  return { tv, phones };
}

async function waitForMove(tv: Tv, hand: number, move: number): Promise<Tray> {
  await expect
    .poll(
      async () => {
        const room = await roomOf(tv.roomId);
        const tray = room?.tray as Tray | null;
        return room?.status === "tray_vote" && tray ? `${tray.hand}/${tray.move}` : null;
      },
      { timeout: 60_000, message: `${hand}. el ${move}. hamle` },
    )
    .toBe(`${hand}/${move}`);
  return trayOf(tv.roomId);
}

test("SON BARDAK: sıra, pas, devrilme ve puan; sınır odaya sızmaz", async ({ browser }) => {
  test.setTimeout(5 * 60_000);
  const { tv, phones } = await night(browser, 2);
  try {
    await tv.page.evaluate(() => {
      const played: string[] = [];
      Object.assign(window, { __played: played });
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
        this.addEventListener("playing", () => played.push(this.currentSrc), { once: true });
        return play.call(this);
      };
    });
    // Mekân seçilir; TV ve telefonlar aynı mekânı gösterir.
    await startGameFromDashboard(tv.page, "SON BARDAK", async (m) => {
      await m.getByTestId("tray-scene-otel").click();
      await shot(m, "tv-mekan-secimi");
    });
    const first = await waitForMove(tv, 0, 0);
    // Garson açılış repliğini söyler; balon söylediği metni gösterir.
    await expect(tv.page.getByTestId("tray-speech")).toContainText("Tablett ist bereit");
    await shot(tv.page, "tv-konusma");
    expect((await roomOf(tv.roomId))?.tray_scene).toBe("otel");
    await expect(tv.page.locator('[data-testid="tray-stage"] img[src*="mekan-otel"]')).toHaveCount(1);
    await expect(phones[0].page.locator('img[src*="telefon-otel"]')).toHaveCount(1);
    expect(first.teams).toEqual(["fire", "earth"]);
    expect(first.hands).toBe(4);
    await expect(tv.page.getByTestId("tray-stage")).toBeVisible();
    const phoneOf = (team: string) => phones.find((p) => first.members[p.playerId ?? ""] === team)!;
    const fire = phoneOf("fire");
    const earth = phoneOf("earth");

    // Sınır yalnız gizli belgede; herkese açık oda onu taşımaz.
    const secret = await adminGet(`rooms/${tv.roomId}/secret/tray`);
    expect(secret?.limit).toBeGreaterThanOrEqual(8);
    expect(JSON.stringify(await roomOf(tv.roomId))).not.toContain("limit");
    await adminUpdate(`rooms/${tv.roomId}/secret/tray`, { ...secret, limit: 8 });

    // Sıra fire'da: yalnız onun telefonunda seçim var.
    await expect(fire.page.getByTestId("tray-vote")).toBeVisible({ timeout: 20_000 });
    await expect(earth.page.getByTestId("tray-vote")).toHaveCount(0);
    await shot(fire.page, "telefon-secim");
    await shot(earth.page, "telefon-bos-tepsi");
    await fire.page.getByTestId("tray-heavy").click();

    const second = await waitForMove(tv, 0, 1);
    // Söz, bardak konma anından uzun: sıradaki oylama açılınca balon yarıda
    // kesilmez. Ses de gerçekten çalar (yalnız istenmiş olması yetmez).
    await expect(tv.page.getByTestId("tray-speech")).toContainText("Das ist schwer", { timeout: 1000 });
    expect(await tv.page.evaluate(() => (window as unknown as { __played: string[] }).__played)).toEqual(
      expect.arrayContaining([expect.stringContaining("/tray/ses/acilis.de.mp3"), expect.stringContaining("/tray/ses/agir-1.de.mp3")]),
    );
    expect(second.play.pot).toEqual({ fire: 20, earth: 0 });
    await expect(tv.page.getByTestId("tray-stage")).toHaveAttribute("data-glasses", "1");
    expect((await adminQuery("answers", "room_id", tv.roomId)).filter((a) => a.round_letter === `tray-${first.game_id}-0-0`)).toHaveLength(1);

    await earth.page.getByTestId("tray-heavy").click();
    await waitForMove(tv, 0, 2);
    // Pas: bardak eklenmez, hak biter.
    await fire.page.getByTestId("tray-pass").click();
    await waitForMove(tv, 0, 3);
    await earth.page.getByTestId("tray-light").click();
    const fifth = await waitForMove(tv, 0, 4);
    expect(fifth.play.load).toBe(7);
    expect(fifth.glasses).toEqual(["heavy", "heavy", "light"]);
    await expect(fire.page.getByTestId("tray-pass")).toBeDisabled();
    await shot(tv.page, "tv-oyun");

    // Bekleyen earth iddiaya girer. 7 + 3 > 8: fire devirir, o elde topladığı
    // 20 puan gider; earth'ünki kalır, üstüne iddiayı kazanır.
    await expect(fire.page.getByTestId("tray-bet")).toHaveCount(0);
    await earth.page.getByTestId("tray-bet").click();
    await expect(earth.page.getByTestId("tray-bet")).toContainText("Wette platziert");
    await shot(earth.page, "telefon-iddia");
    await fire.page.getByTestId("tray-heavy").click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000, intervals: [50] }).toBe("tray_topple");
    if (process.env.E2E_SHOTS) {
      for (let i = 0; i < 16; i++) {
        await tv.page.screenshot({ path: `e2e-results/devril-${String(i).padStart(2, "0")}.jpg`, quality: 80 });
        await tv.page.waitForTimeout(130);
      }
    }
    await expect(tv.page.getByTestId("tray-toppled")).toContainText("Feuer hat das Tablett gekippt!", { timeout: 20_000 });
    await expect(tv.page.getByTestId("tray-toppled")).toContainText("20 Punkte");
    await expect(tv.page.getByTestId("tray-bet-earth")).toContainText("+15");
    await expect(fire.page.getByText("Ihr habt das Tablett gekippt!")).toBeVisible();
    await expect(earth.page.getByText("Wette gewonnen +15")).toBeVisible();
    await shot(fire.page, "telefon-devrildi");
    await shot(tv.page, "tv-devrildi");

    // 2. eli diğer takım başlatır, puan cebe girmiştir.
    const next = await waitForMove(tv, 1, 0);
    expect(next.banked).toEqual({ fire: 0, earth: 45 });
    expect(next.play.order[0]).toBe("earth");
    expect(next.glasses).toEqual([]);

    // Personel erken bitirir: önde olan takım kazanır, gece ligi puanı yazılır.
    tv.page.once("dialog", (d) => d.accept());
    await tv.page.getByRole("button", { name: "Personalmenü" }).click();
    await tv.page.getByRole("menuitem", { name: "VORZEITIG BEENDEN" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("tray_finished");
    expect((await trayOf(tv.roomId)).winners).toEqual(["earth"]);
    await expect(tv.page.getByTestId("tray-finished")).toContainText("Erde");
    await expect(earth.page.getByText("Dein Team hat gewonnen!")).toBeVisible();
    await expect.poll(async () => Number((await adminGet(`players/${earth.playerId}`))?.night_score), { timeout: 15_000 }).toBe(10);
    await shot(tv.page, "tv-kazanan");
    await shot(earth.page, "telefon-kazanan");
    if (process.env.E2E_SHOTS) {
      for (const scene of ["cati", "cay", "tatli", "otel"]) {
        await adminUpdate(`rooms/${tv.roomId}`, { tray_scene: scene });
        await expect(tv.page.locator(`[data-testid="tray-stage"] img[src*="mekan-${scene}"]`)).toHaveCount(1);
        await tv.page.waitForTimeout(2800);
        await shot(tv.page, `tv-mekan-${scene}`);
      }
    }

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});

test("SON BARDAK: kimse oy vermese de oyun ilerler; TV yenilenince kaldığı yerden sürer", async ({ browser }) => {
  test.setTimeout(4 * 60_000);
  const { tv, phones } = await night(browser, 2);
  try {
    await startGameFromDashboard(tv.page, "SON BARDAK");
    await waitForMove(tv, 0, 0);
    const second = await waitForMove(tv, 0, 1);
    expect(second.glasses).toEqual(["light"]);
    await tv.page.reload();
    const third = await waitForMove(tv, 0, 2);
    expect(third.game_id).toBe(second.game_id);
    expect(third.glasses).toEqual(["light", "light"]);
  } finally {
    await closeAll(tv, ...phones);
  }
});
