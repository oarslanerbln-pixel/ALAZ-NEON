import { test, expect, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";
import { ODD_BASE_POINTS, ODD_FINAL_MULTIPLIER, ODD_SPEED_BONUS, oddCellLabel } from "../src/lib/odd";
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
 * FARKLI OLAN: TV'deki ızgarada tek şekil başka yöne bakar; yerini telefonda
 * ilk gösteren en çok puanı alır. Dokunuşlar gerçek telefon ekranlarından
 * gider; doğru hücre gizli belgeden (kuralları atlayan yönetici okuması)
 * öğrenilir. Süreyi kısaltmak ve son tura atlamak için oda belgesi düzenlenir.
 */
test.beforeEach(async () => {
  await clearFirestore();
  await clearAuth();
});

type Odd = {
  game_id: number;
  round: number;
  rounds: number;
  ends_at: number;
  scores: Record<string, number>;
  reveal: { cell: number; base: number; picks: Record<string, number>; finders: string[]; gains: Record<string, number> } | null;
};
type Secret = { game_id: number; round: number; cell: number; base: number };

/** Sırayla bulanların puanı: taban + hız ikramiyesi. */
const FIRST = ODD_BASE_POINTS + ODD_SPEED_BONUS[0];
const SECOND = ODD_BASE_POINTS + ODD_SPEED_BONUS[1];

/** `E2E_SHOTS=1`: belge için ekran görüntüsü (docs/gorsel/farkli-olan). */
const shot = async (page: Page, name: string) => {
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `docs/gorsel/farkli-olan/${name}.jpg`, quality: 85 });
};
/** Görüntü geçiş animasyonunun ortasına denk gelmesin. */
const settle = async (page: Page, ms = 500) => {
  if (process.env.E2E_SHOTS) await page.waitForTimeout(ms);
};

/**
 * `E2E_SHOTS=1`: TV'nin kare hızını `ms` boyunca sayar ve rapora not düşer.
 * Bilgi amaçlı (makine paylaşımlı olduğu için eşik sınanmaz).
 */
async function noteFps(page: Page, label: string, ms = 1500) {
  if (!process.env.E2E_SHOTS) return;
  const fps = await page.evaluate(
    (span) =>
      new Promise<number>((resolve) => {
        let frames = 0;
        const start = performance.now();
        const tick = (now: number) => {
          frames++;
          if (now - start < span) requestAnimationFrame(tick);
          else resolve(Math.round((frames / (now - start)) * 1000));
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
  test.info().annotations.push({ type: "tv-fps", description: `${label}: ${fps}` });
  console.log(`[farkli-olan] TV kare hızı (${label}): ${fps} fps`);
}

const roomOf = (id: string) => adminGet(`rooms/${id}`);
const oddOf = async (id: string) => (await roomOf(id))?.odd as Odd;

/** En dar hedef telefon: en büyük ızgara buraya kaydırmasız sığmalı. */
const SMALL_PHONE: BrowserContextOptions = { viewport: { width: 360, height: 640 } };

async function night(browser: Browser, n: number) {
  const tv = await openNight(browser);
  const joinUrl = await scanTvQr(tv);
  const phones: Phone[] = [];
  for (let i = 0; i < n; i++) phones.push(await newPhone(browser, i, `SPIELER${i + 1}`, i === 0 ? SMALL_PHONE : {}));
  await Promise.all(phones.map((p) => joinFromQr(p, joinUrl)));
  await expectTvPlayerCount(tv.page, n);
  return { tv, phones };
}

async function waitForStatus(tv: Tv, status: string, round: number): Promise<Odd> {
  await expect
    .poll(
      async () => {
        const room = await roomOf(tv.roomId);
        const odd = room?.odd as Odd | null;
        return odd ? `${room?.status}/${odd.round}` : String(room?.status);
      },
      { timeout: 60_000, intervals: [100], message: `${status}, tur ${round}` },
    )
    .toBe(`${status}/${round}`);
  return oddOf(tv.roomId);
}

/** Turun gizlisi: tur odaya yazılmadan önce kaydedildiği için hep hazırdır. */
async function secretOf(tv: Tv, odd: Odd): Promise<Secret> {
  const secret = (await adminGet(`rooms/${tv.roomId}/secret/odd`)) as Secret;
  expect(secret.game_id).toBe(odd.game_id);
  expect(secret.round).toBe(odd.round);
  return secret;
}

/** Farklı olandan başka bir hücre. */
const wrongCell = (secret: Secret, cells: number, offset = 1) => (secret.cell + offset) % cells;

/** Telefonda hücreyi işaretleyip "Senden" ile gönderir. */
async function pick(phone: Phone, cell: number) {
  await phone.page.getByTestId(`odd-pad-${cell}`).click();
  await phone.page.getByTestId("odd-send").click();
  await expect(phone.page.getByTestId("odd-locked")).toBeVisible();
}

const answeredOnTv = (tv: Tv, n: number) => expect(tv.page.getByTestId("odd-stage")).toHaveAttribute("data-answered", String(n));

test("FARKLI OLAN: ilk bulan daha çok alır, yanlış hücre puansız; gizli odaya sızmaz, son tur çift puan", async ({ browser }) => {
  test.setTimeout(6 * 60_000);
  const { tv, phones } = await night(browser, 3);
  const [p1, p2, p3] = phones;
  const id = (p: Phone) => p.playerId ?? "";
  try {
    await startGameFromDashboard(tv.page, "FARKLI OLAN");

    // 1. tur: 3×4 ızgara. Gizli yalnız gizli belgede; oda belgesi hücreyi taşımaz.
    const first = await waitForStatus(tv, "odd_play", 0);
    expect(first.rounds).toBe(6);
    expect(first.reveal).toBeNull();
    expect(JSON.stringify(first)).not.toContain("cell");
    const s1 = await secretOf(tv, first);
    const stage = tv.page.getByTestId("odd-stage");
    await expect(stage).toHaveAttribute("data-rows", "3");
    await expect(stage).toHaveAttribute("data-cols", "4");
    await expect(stage).toHaveAttribute("data-phase", "play");
    // TV'de tek hücre başka yöne bakar (1. turda fark 180°).
    await expect(tv.page.getByTestId(`odd-cell-${s1.cell}`)).toHaveAttribute("data-angle", String((s1.base + 180) % 360));
    await expect(tv.page.getByTestId(`odd-cell-${wrongCell(s1, 12)}`)).toHaveAttribute("data-angle", String(s1.base % 360));
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Eins passt nicht zu den anderen");
    await expect(tv.page.getByTestId("odd-counter")).toHaveText("0 / 3 fertig");
    await expect(p1.page.getByTestId("odd-pad")).toHaveAttribute("data-cols", "4", { timeout: 20_000 });
    await shot(tv.page, "tv-oyun");

    // Seçmeden gönderilemez; gönderene kadar seçim değiştirilebilir.
    await expect(p1.page.getByTestId("odd-send")).toBeDisabled();
    await p1.page.getByTestId(`odd-pad-${wrongCell(s1, 12)}`).click();
    await expect(p1.page.getByTestId("odd-choice")).toHaveText(oddCellLabel(wrongCell(s1, 12), 4));
    await p1.page.getByTestId(`odd-pad-${s1.cell}`).click();
    await expect(p1.page.getByTestId("odd-choice")).toHaveText(oddCellLabel(s1.cell, 4));
    await shot(p1.page, "telefon-secim");
    await p1.page.getByTestId("odd-send").click();
    await expect(p1.page.getByTestId("odd-locked")).toBeVisible();
    await shot(p1.page, "telefon-kilit");
    // Kilitlenen dokunuş değişmez.
    await expect(p1.page.getByTestId(`odd-pad-${wrongCell(s1, 12)}`)).toBeDisabled();
    await answeredOnTv(tv, 1);
    await expect(tv.page.getByTestId(`odd-standing-${id(p1)}`)).toHaveAttribute("data-answered", "true");
    await expect(tv.page.getByTestId(`odd-standing-${id(p2)}`)).toHaveAttribute("data-answered", "false");

    // İkinci telefon aynı hücreyi sonra bulur; üçüncü yanlış hücreye dokunur.
    await pick(p2, s1.cell);
    await answeredOnTv(tv, 2);
    const during = await roomOf(tv.roomId);
    expect(during?.status).toBe("odd_play");
    expect(JSON.stringify(during?.odd)).not.toContain(id(p1));
    const answers = (await adminQuery("answers", "room_id", tv.roomId)).filter((a) => a.round_letter === `odd-${first.game_id}-0`);
    expect(answers.map((a) => (a.data as { cell: number }).cell)).toEqual([s1.cell, s1.cell]);
    await pick(p3, wrongCell(s1, 12));

    // Herkes dokundu: tur beklemeden kapanır. İlk bulan daha çok alır.
    const revealed = await waitForStatus(tv, "odd_reveal", 0);
    expect(revealed.reveal?.cell).toBe(s1.cell);
    expect(revealed.reveal?.finders).toEqual([id(p1), id(p2)]);
    expect(revealed.reveal?.picks).toEqual({ [id(p1)]: s1.cell, [id(p2)]: s1.cell, [id(p3)]: wrongCell(s1, 12) });
    expect(revealed.reveal?.gains).toEqual({ [id(p1)]: FIRST, [id(p2)]: SECOND });
    expect(FIRST).toBeGreaterThan(SECOND);
    expect(revealed.scores).toEqual({ [id(p1)]: FIRST, [id(p2)]: SECOND });
    await expect(stage).toHaveAttribute("data-phase", "reveal");
    await expect(tv.page.getByTestId("odd-answer")).toHaveText(oddCellLabel(s1.cell, 4));
    await expect(tv.page.getByTestId("odd-marker")).toHaveAttribute("data-cell", String(s1.cell));
    await expect(tv.page.getByTestId("neon-stamp")).toHaveText("GEFUNDEN!");
    await expect(tv.page.getByTestId(`odd-finder-${id(p1)}`)).toHaveAttribute("data-place", "1");
    await expect(tv.page.getByTestId(`odd-finder-${id(p1)}`)).toContainText(`+${FIRST}`);
    await expect(tv.page.getByTestId(`odd-finder-${id(p2)}`)).toHaveAttribute("data-place", "2");
    await expect(tv.page.getByTestId(`odd-finder-${id(p2)}`)).toContainText(`+${SECOND}`);
    await expect(tv.page.getByTestId("odd-wrong-count")).toHaveText("1 falsches Feld getippt");
    await expect(tv.page.getByTestId(`odd-standing-${id(p1)}`)).toHaveAttribute("data-score", String(FIRST));
    await expect(tv.page.getByTestId(`odd-standing-${id(p2)}`)).toHaveAttribute("data-score", String(SECOND));
    await expect(tv.page.getByTestId(`odd-standing-${id(p3)}`)).toHaveAttribute("data-score", "0");
    await settle(tv.page, 1000);
    await shot(tv.page, "tv-acilis");
    // Telefonlar: kaçıncı buldu ve ne aldı; yanlışa doğru hücre.
    await expect(p1.page.getByTestId("odd-result")).toHaveAttribute("data-result", "found");
    await expect(p1.page.getByTestId("odd-result")).toHaveAttribute("data-place", "1");
    await expect(p1.page.getByText("Als 1. gefunden!")).toBeVisible();
    await expect(p1.page.getByText(`+${FIRST} Punkte`, { exact: true })).toBeVisible();
    await expect(p1.page.getByTestId("neon-my-score")).toHaveAttribute("data-score", String(FIRST));
    await expect(p2.page.getByTestId("odd-result")).toHaveAttribute("data-place", "2");
    await expect(p2.page.getByText(`+${SECOND} Punkte`, { exact: true })).toBeVisible();
    await expect(p3.page.getByTestId("odd-result")).toHaveAttribute("data-result", "wrong");
    await expect(p3.page.getByText(`Richtig war: ${oddCellLabel(s1.cell, 4)}`)).toBeVisible();
    await expect(p1.page.getByTestId("neon-rank-line")).toHaveAttribute("data-rank", "1");
    await expect(p2.page.getByTestId("neon-rank-line")).toHaveAttribute("data-rank", "2");
    await expect(p3.page.getByTestId("neon-rank-line")).toHaveAttribute("data-rank", "3");
    await settle(p1.page, 600);
    await shot(p1.page, "telefon-sonuc");
    await shot(p3.page, "telefon-yanlis");

    // 2. tur (3×5): kimse bulamaz, biri hiç dokunmaz. TV tur ortasında yenilenir.
    const second = await waitForStatus(tv, "odd_play", 1);
    expect(second.game_id).toBe(first.game_id);
    expect(second.reveal).toBeNull();
    const s2 = await secretOf(tv, second);
    await expect(p1.page.getByTestId("odd-pad")).toHaveAttribute("data-cols", "5", { timeout: 20_000 });
    await pick(p1, wrongCell(s2, 15, 1));
    await pick(p2, wrongCell(s2, 15, 2));
    await answeredOnTv(tv, 2);
    // Yenileme sürerken süre dolmasın (telefonların kendi süresi etkilenmez).
    await adminUpdate(`rooms/${tv.roomId}`, { odd: { ...(await oddOf(tv.roomId)), ends_at: Date.now() + 30_000 } });
    await tv.page.reload();
    await expect(tv.page.getByTestId("odd-stage")).toHaveAttribute("data-round", "1", { timeout: 30_000 });
    // Gizli kayıttan geri okundu: aynı hücre farklı, tur yeniden açılmadı, dokunuşlar yerinde.
    await expect(tv.page.getByTestId(`odd-cell-${s2.cell}`)).toHaveAttribute("data-angle", String((s2.base + 90) % 360), { timeout: 20_000 });
    await answeredOnTv(tv, 2);
    expect((await roomOf(tv.roomId))?.status).toBe("odd_play");
    expect(await secretOf(tv, second)).toEqual(s2);
    // Beklemeyi kısalt: süre birazdan doluyor. Dokunmayan olsa da tur kapanır.
    await adminUpdate(`rooms/${tv.roomId}`, { odd: { ...(await oddOf(tv.roomId)), ends_at: Date.now() + 5000 } });
    // Son üç saniye: geri sayım yan panodadır, ızgaranın üstüne binmez.
    const count = tv.page.getByTestId("neon-final-count").first();
    await expect(count).toBeVisible({ timeout: 10_000 });
    const [countBox, gridBox] = [await count.boundingBox(), await tv.page.getByTestId("odd-grid").boundingBox()];
    expect(countBox!.x).toBeGreaterThanOrEqual(gridBox!.x + gridBox!.width);
    await settle(tv.page, 150);
    await shot(tv.page, "tv-son-saniye");
    const afterSecond = await waitForStatus(tv, "odd_reveal", 1);
    expect(afterSecond.reveal?.finders).toEqual([]);
    expect(afterSecond.reveal?.gains).toEqual({});
    expect(afterSecond.reveal?.picks).toEqual({ [id(p1)]: wrongCell(s2, 15, 1), [id(p2)]: wrongCell(s2, 15, 2) });
    expect(afterSecond.scores).toEqual({ [id(p1)]: FIRST, [id(p2)]: SECOND });
    await expect(tv.page.getByTestId("odd-nobody")).toHaveText("Niemand hat sie gefunden!");
    await expect(tv.page.getByTestId("odd-answer")).toHaveText(oddCellLabel(s2.cell, 5));
    await expect(tv.page.getByTestId("odd-wrong-count")).toHaveText("2 falsche Felder getippt");
    await expect(tv.page.getByTestId("neon-stamp")).toHaveText("ÜBERSEHEN");
    await settle(tv.page, 1000);
    await shot(tv.page, "tv-acilis-kimse");
    await expect(p3.page.getByTestId("odd-result")).toHaveAttribute("data-result", "none");
    await expect(p3.page.getByText("Diese Runde ohne Antwort")).toBeVisible();
    await shot(p3.page, "telefon-cevapsiz");
    await expect(p1.page.getByTestId("odd-result")).toHaveAttribute("data-result", "wrong");

    // Testi kısaltmak için sondan bir önceki tura atla: son turu host kendisi kurar.
    await adminUpdate(`rooms/${tv.roomId}`, { odd: { ...afterSecond, round: afterSecond.rounds - 2 } });
    const last = await waitForStatus(tv, "odd_play", 5);
    const s3 = await secretOf(tv, last);
    await expect(tv.page.getByTestId("odd-double")).toHaveText("DOPPELTE PUNKTE");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Letzte Runde");
    await expect(tv.page.getByTestId("odd-stage")).toHaveAttribute("data-rows", "5");
    // En büyük ızgara (5×7) 360×640 telefona kaydırmasız sığar.
    await expect(p1.page.getByTestId("odd-pad")).toHaveAttribute("data-cols", "7", { timeout: 20_000 });
    expect(await p1.page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
    // Ölçüm: en büyük ızgarada bile dokunma hedefi en az 44 px, ızgara ekranın içinde.
    const cellBox = await p1.page.getByTestId("odd-pad-0").boundingBox();
    const lastBox = await p1.page.getByTestId("odd-pad-34").boundingBox();
    console.log(`[farkli-olan] 360 px, 5×7 hücre: ${cellBox!.width.toFixed(1)}×${cellBox!.height.toFixed(1)}`);
    expect(Math.min(cellBox!.width, cellBox!.height)).toBeGreaterThanOrEqual(44);
    expect(lastBox!.x + lastBox!.width).toBeLessThanOrEqual(360);
    // Şekiller giriş hareketini bitirsin.
    await settle(tv.page, 700);
    await shot(tv.page, "tv-son-tur");
    await noteFps(tv.page, "5×7 ızgara, süre çubuğu akarken");
    await p1.page.getByTestId(`odd-pad-${s3.cell}`).click();
    await shot(p1.page, "telefon-buyuk-izgara");
    // Bu kez üçüncü telefon ilk bulur; çift puan.
    await pick(p3, s3.cell);
    await answeredOnTv(tv, 1);
    await p1.page.getByTestId("odd-send").click();
    await expect(p1.page.getByTestId("odd-locked")).toBeVisible();
    await answeredOnTv(tv, 2);
    await pick(p2, wrongCell(s3, 35));
    const afterLast = await waitForStatus(tv, "odd_reveal", 5);
    expect(afterLast.reveal?.finders).toEqual([id(p3), id(p1)]);
    expect(afterLast.reveal?.gains).toEqual({ [id(p3)]: FIRST * ODD_FINAL_MULTIPLIER, [id(p1)]: SECOND * ODD_FINAL_MULTIPLIER });

    // Bitiş.
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 40_000 }).toBe("odd_finished");
    // Konfeti, şampiyonun adı oturunca gerçekten çizilir (tuvalde dolu piksel).
    const confettiPixels = () =>
      tv.page.getByTestId("odd-finished").locator("canvas.fixed").evaluate((node) => {
        const canvas = node as HTMLCanvasElement;
        const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
        let filled = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) filled += 1;
        return filled;
      });
    await expect.poll(confettiPixels, { timeout: 8_000, intervals: [150] }).toBeGreaterThan(2_000);
    await shot(tv.page, "tv-bitis-konfeti");
    const final = await oddOf(tv.roomId);
    const total = { p1: FIRST + SECOND * ODD_FINAL_MULTIPLIER, p2: SECOND, p3: FIRST * ODD_FINAL_MULTIPLIER };
    expect(final.scores).toEqual({ [id(p1)]: total.p1, [id(p2)]: total.p2, [id(p3)]: total.p3 });
    await expect(tv.page.getByTestId("odd-finished")).toContainText("SPIELER1");
    await expect(tv.page.getByTestId("odd-finished")).toContainText(`${total.p1} Punkte`);
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Euch entgeht nichts");
    // Oyun skoru `odd.scores` ile aynı; gece ligi sıra puanı (25/18/15) yazıldı.
    for (const p of phones) {
      await expect.poll(async () => Number((await adminGet(`players/${id(p)}`))?.total_score), { timeout: 15_000 }).toBe(final.scores[id(p)]);
    }
    await expect.poll(async () => Number((await adminGet(`players/${id(p1)}`))?.night_score), { timeout: 15_000 }).toBe(25);
    expect(Number((await adminGet(`players/${id(p3)}`))?.night_score)).toBe(18);
    expect(Number((await adminGet(`players/${id(p2)}`))?.night_score)).toBe(15);
    await expect(p1.page.getByTestId("odd-final")).toHaveAttribute("data-rank", "1");
    await expect(p1.page.getByText("Du hast die Adleraugen!")).toBeVisible();
    await expect(p2.page.getByTestId("odd-final")).toHaveAttribute("data-rank", "3");
    await expect(p2.page.getByTestId("odd-final")).toContainText("SPIELER1");
    await tv.page.waitForTimeout(2500);
    await shot(tv.page, "tv-bitis");
    await shot(p1.page, "telefon-bitis");

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});

test("FARKLI OLAN: personel erken bitirir, tekrar oyna yeni oyunu açar", async ({ browser }) => {
  test.setTimeout(4 * 60_000);
  const { tv, phones } = await night(browser, 2);
  const [p1, p2] = phones;
  try {
    await startGameFromDashboard(tv.page, "FARKLI OLAN");
    const first = await waitForStatus(tv, "odd_play", 0);
    const secret = await secretOf(tv, first);
    await expect(p1.page.getByTestId("odd-pad")).toBeVisible({ timeout: 20_000 });
    await pick(p1, secret.cell);
    await pick(p2, wrongCell(secret, 12));
    const revealed = await waitForStatus(tv, "odd_reveal", 0);
    expect(revealed.scores).toEqual({ [p1.playerId ?? ""]: FIRST });

    // Açılış sürerken personel bitirir: o ana kadarki puanlarla kapanır.
    tv.page.once("dialog", (d) => d.accept());
    await tv.page.getByRole("button", { name: "Personalmenü" }).click();
    await tv.page.getByRole("menuitem", { name: "VORZEITIG BEENDEN" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("odd_finished");
    await expect(tv.page.getByTestId("odd-finished")).toContainText("SPIELER1");
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.total_score), { timeout: 15_000 }).toBe(FIRST);
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.night_score), { timeout: 15_000 }).toBe(25);
    await expect(p2.page.getByTestId("odd-final")).toHaveAttribute("data-rank", "2");
    // Bekleyen açılış zamanlayıcısı (6 sn) bitmiş oyunu yeniden açmaz.
    await tv.page.waitForTimeout(7500);
    expect((await roomOf(tv.roomId))?.status).toBe("odd_finished");

    // Tekrar oyna: skorlar sıfırlanır, yeni oyun kendi kimliğiyle ve yeni gizliyle başlar.
    await tv.page.getByRole("button", { name: "Nochmal spielen" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("odd_intro");
    expect((await roomOf(tv.roomId))?.odd).toBeNull();
    const again = await waitForStatus(tv, "odd_play", 0);
    expect(again.game_id).not.toBe(first.game_id);
    expect(again.scores).toEqual({});
    await secretOf(tv, again);
    expect(Number((await adminGet(`players/${p1.playerId}`))?.total_score)).toBe(0);
    await expect(p1.page.getByTestId("odd-pad-0")).toBeEnabled({ timeout: 20_000 });
    await expect(p1.page.getByTestId("odd-send")).toBeDisabled();

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});
