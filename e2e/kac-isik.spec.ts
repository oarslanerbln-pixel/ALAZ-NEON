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
import { adminGet, adminQuery, adminUpdate, adminSet, clearAuth, clearFirestore } from "./support/emulator";

/**
 * KAÇ IŞIK?: TV'de ışıklar yanıp söner, herkes kaç tane olduğunu telefondan
 * yazar; yakın tahmin çok puan alır. Tahminler gerçek telefon ekranlarından
 * gider; doğru sayı emülatörden (kuralları atlayan yönetici okuması) gizli
 * belgeden okunur, süreyi kısaltmak ve son tura atlamak için oda belgesi
 * aynı yoldan düzenlenir.
 */
test.beforeEach(async () => {
  await clearFirestore();
  await clearAuth();
});

type Count = {
  game_id: number;
  round: number;
  rounds: number;
  show_ends_at: number;
  guess_ends_at: number;
  scores: Record<string, number>;
  reveal: { count: number; seed: number; guesses: Record<string, number>; gains: Record<string, number>; closest: string[] } | null;
};
type Secret = { game_id: number; round: number; count: number; seed: number };

/** `E2E_SHOTS=1`: belge için ekran görüntüsü (docs/gorsel/kac-isik). */
const shot = async (page: Page, name: string) => {
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `docs/gorsel/kac-isik/${name}.jpg`, quality: 85 });
};

const roomOf = (id: string) => adminGet(`rooms/${id}`);
const countOf = async (id: string) => (await roomOf(id))?.count as Count;
const secretOf = async (id: string) => (await adminGet(`rooms/${id}/secret/count`)) as Secret;

/**
 * Tek tahminin puanı, `lib/count.ts` sabitleriyle elle: tam isabet 100 + 50,
 * değilse 100 × (1 − fark / sayının yarısı), eksiye düşmez.
 */
const points = (guess: number, count: number) =>
  guess === count ? 150 : Math.max(0, Math.round(100 * (1 - Math.abs(guess - count) / (count * 0.5))));
/** En yakın tahmine eklenen ikramiye. */
const CLOSEST = 30;
/** Sayının yarısından çok şaşan tahmin: puan alamaz. */
const farFrom = (count: number) => Math.max(1, Math.floor(count / 3));

async function night(browser: Browser, n: number) {
  const tv = await openNight(browser);
  const joinUrl = await scanTvQr(tv);
  const phones: Phone[] = [];
  for (let i = 0; i < n; i++) phones.push(await newPhone(browser, i, `SPIELER${i + 1}`));
  await Promise.all(phones.map((p) => joinFromQr(p, joinUrl)));
  await expectTvPlayerCount(tv.page, n);
  return { tv, phones };
}

async function waitForStatus(tv: Tv, status: string, round: number): Promise<Count> {
  await expect
    .poll(
      async () => {
        const room = await roomOf(tv.roomId);
        const count = room?.count as Count | null;
        return count ? `${room?.status}/${count.round}` : String(room?.status);
      },
      { timeout: 60_000, intervals: [100], message: `${status}, tur ${round}` },
    )
    .toBe(`${status}/${round}`);
  return countOf(tv.roomId);
}

/** Tur açıldı: oda belgesi ve gizli belge. Sayı odaya yazılmamış olmalı. */
async function openedRound(tv: Tv, round: number) {
  const state = await waitForStatus(tv, "count_play", round);
  const secret = await secretOf(tv.roomId);
  expect(secret.game_id).toBe(state.game_id);
  expect(secret.round).toBe(round);
  expect(state.reveal).toBeNull();
  expect(Object.keys(state).sort()).toEqual(["game_id", "guess_ends_at", "reveal", "round", "rounds", "scores", "show_ends_at"]);
  return { state, secret };
}

const keypad = (phone: Phone) => phone.page.getByTestId("count-guess");

async function typeGuess(phone: Phone, value: number) {
  await expect(keypad(phone)).toBeVisible({ timeout: 25_000 });
  for (const digit of String(value)) await phone.page.getByTestId(`count-key-${digit}`).click();
  await expect(phone.page.getByTestId("count-display")).toHaveAttribute("data-value", String(value));
}

/** Telefonda sayıyı yazıp gönderir; kilit ekranı kendi tahminini gösterir. */
async function guess(phone: Phone, value: number) {
  await typeGuess(phone, value);
  await phone.page.getByTestId("count-send").click();
  await expect(phone.page.getByTestId("count-locked")).toHaveAttribute("data-guess", String(value));
}

const stageOf = (tv: Tv) => tv.page.getByTestId("count-stage");
const standing = (tv: Tv, playerId: string) => tv.page.getByTestId(`count-standing-${playerId}`);
/** Sayım bitti: büyük sayı yerine oturdu. */
const landed = (tv: Tv) => tv.page.locator('[data-testid="count-number"][data-landed="true"]').waitFor({ timeout: 20_000 });

test("KAÇ IŞIK?: yakın tahmin çok puan alır; sayı odaya sızmaz, cevapsız tur ve çift puanlı son tur", async ({ browser }) => {
  test.setTimeout(7 * 60_000);
  const { tv, phones } = await night(browser, 3);
  const [p1, p2, p3] = phones;
  const id = (p: Phone) => p.playerId ?? "";
  try {
    await startGameFromDashboard(tv.page, "KAÇ IŞIK?");

    // 1. tur: önce kısa hazırlık (sunucu konuşur), sonra ışıklar.
    const { state: first, secret: s1 } = await openedRound(tv, 0);
    expect(first.rounds).toBe(6);
    expect(s1.count).toBeGreaterThanOrEqual(7);
    expect(s1.count).toBeLessThanOrEqual(12);
    await expect(stageOf(tv)).toHaveAttribute("data-round", "0");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Augen auf!");
    // Işıklar yanarken telefonda tuş yok: gözler TV'de.
    await expect(p1.page.getByTestId("count-look")).toBeVisible({ timeout: 20_000 });
    await expect(p1.page.getByText("Schau auf den Bildschirm!")).toBeVisible();
    await expect(stageOf(tv)).toHaveAttribute("data-phase", "show", { timeout: 20_000 });
    await expect(tv.page.getByTestId("count-lights")).toHaveAttribute("data-lit", String(s1.count));
    await expect(keypad(p1)).toHaveCount(0);
    await shot(tv.page, "tv-isiklar");
    await shot(p1.page, "telefon-bak");

    // Işıklar söner: TV tahmini sorar, telefonlarda tuş takımı açılır.
    await expect(stageOf(tv)).toHaveAttribute("data-phase", "guess", { timeout: 20_000 });
    await expect(tv.page.getByTestId("count-counter")).toHaveText("0 / 3 fertig");
    await expect(tv.page.getByTestId("count-dark")).toBeVisible();
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(700);
    await shot(tv.page, "tv-tahmin");

    // Sayı yazılmadan gönderilemez. En küçük telefonda (iPhone SE) tuş takımı kaydırmadan sığar.
    await expect(keypad(p1)).toBeVisible({ timeout: 25_000 });
    await expect(p1.page.getByTestId("count-send")).toBeDisabled();
    await expect(keypad(p3)).toBeVisible({ timeout: 25_000 });
    expect(await p3.page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0);

    // Biri tam bilir, biri bir fazla der, biri çok uzak kalır.
    const near1 = s1.count + 1;
    const far1 = farFrom(s1.count);
    await typeGuess(p1, s1.count);
    await shot(p1.page, "telefon-tahmin");
    await p1.page.getByTestId("count-send").click();
    await expect(p1.page.getByTestId("count-locked")).toHaveAttribute("data-guess", String(s1.count));
    await expect(p1.page.getByText("Antwort gesendet")).toBeVisible();
    await shot(p1.page, "telefon-kilit");
    await guess(p2, near1);

    // Tahminler açılışa kadar yalnız `answers`'ta: oda belgesi hiçbirini taşımaz, TV yalnız sayar.
    await expect(tv.page.getByTestId("count-counter")).toHaveText("2 / 3 fertig");
    await expect(standing(tv, id(p1))).toHaveAttribute("data-answered", "true");
    await expect(standing(tv, id(p3))).toHaveAttribute("data-answered", "false");
    await shot(tv.page, "tv-tahmin-onay");
    const during = await roomOf(tv.roomId);
    expect(during?.status).toBe("count_play");
    expect((during?.count as Count).reveal).toBeNull();
    expect(JSON.stringify(during?.count)).not.toContain(id(p1));
    const answers = (await adminQuery("answers", "room_id", tv.roomId)).filter((a) => a.round_letter === `count-${first.game_id}-0`);
    expect(answers.map((a) => a.data).sort((a, b) => (a as { value: number }).value - (b as { value: number }).value)).toEqual([
      { type: "count_guess", value: s1.count },
      { type: "count_guess", value: near1 },
    ]);

    // Üçüncü tahmin gelince tur beklemeden kapanır.
    await guess(p3, far1);
    const revealed = await waitForStatus(tv, "count_reveal", 0);
    const gain1 = { p1: 150 + CLOSEST, p2: points(near1, s1.count) };
    expect(gain1.p2).toBeGreaterThan(0);
    expect(points(far1, s1.count)).toBe(0);
    expect(revealed.reveal?.count).toBe(s1.count);
    expect(revealed.reveal?.seed).toBe(s1.seed);
    expect(revealed.reveal?.guesses).toEqual({ [id(p1)]: s1.count, [id(p2)]: near1, [id(p3)]: far1 });
    expect(revealed.reveal?.gains).toEqual({ [id(p1)]: gain1.p1, [id(p2)]: gain1.p2 });
    expect(revealed.reveal?.closest).toEqual([id(p1)]);
    expect(revealed.scores).toEqual({ [id(p1)]: gain1.p1, [id(p2)]: gain1.p2 });

    // Sayım sürerken ne tablo ne telefon sonucu söyler.
    await expect(stageOf(tv)).toHaveAttribute("data-phase", "reveal");
    await expect(stageOf(tv)).toHaveAttribute("data-landed", "false");
    await expect(standing(tv, id(p1))).toHaveAttribute("data-score", "0");
    await expect(p1.page.getByTestId("count-result")).toHaveCount(0);
    await expect(p1.page.getByTestId("neon-my-score")).toHaveAttribute("data-score", "0");
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(1300);
    await shot(tv.page, "tv-sayim");

    // Sayı yerine oturur: ışıklar sayıldı, tahminler yakından uzağa dizilir, tablo güncellenir.
    await landed(tv);
    await expect(tv.page.getByTestId("count-number")).toHaveText(String(s1.count));
    await expect(tv.page.getByTestId("count-replay")).toHaveAttribute("data-lit", String(s1.count));
    await expect(tv.page.getByTestId("neon-stamp")).toHaveText("Volltreffer!");
    const chips = tv.page.getByTestId("count-chips").locator("li");
    await expect(chips).toHaveCount(3);
    await expect(chips.nth(0)).toHaveAttribute("data-testid", `count-chip-${id(p1)}`);
    await expect(chips.nth(0)).toHaveAttribute("data-exact", "true");
    await expect(chips.nth(0)).toHaveAttribute("data-closest", "true");
    await expect(chips.nth(0)).toContainText("Volltreffer!");
    await expect(chips.nth(1)).toHaveAttribute("data-testid", `count-chip-${id(p2)}`);
    await expect(chips.nth(1)).toHaveAttribute("data-gain", String(gain1.p2));
    await expect(chips.nth(1)).toContainText("1 daneben");
    await expect(chips.nth(2)).toHaveAttribute("data-testid", `count-chip-${id(p3)}`);
    await expect(chips.nth(2)).toHaveAttribute("data-gain", "0");
    await expect(standing(tv, id(p1))).toHaveAttribute("data-score", String(gain1.p1));
    await expect(standing(tv, id(p2))).toHaveAttribute("data-score", String(gain1.p2));
    await expect(standing(tv, id(p1))).toContainText(`+${gain1.p1}`);
    await expect(standing(tv, id(p3))).toHaveAttribute("data-score", "0");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Volltreffer!");
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(900);
    await shot(tv.page, "tv-acilis");

    // Telefonlar TV'den sonra: kendi tahmini, gerçek sayı, kazanç.
    await expect(p1.page.getByTestId("count-result")).toHaveAttribute("data-result", "exact");
    await expect(p1.page.getByTestId("count-result")).toContainText("Volltreffer!");
    await expect(p1.page.getByTestId("count-gain")).toHaveText(`+${gain1.p1} Punkte`);
    await expect(p1.page.getByTestId("neon-my-score")).toHaveAttribute("data-score", String(gain1.p1));
    await expect(p1.page.getByTestId("neon-rank-line")).toHaveAttribute("data-rank", "1");
    if (process.env.E2E_SHOTS) await p1.page.waitForTimeout(500);
    await shot(p1.page, "telefon-sonuc");
    await expect(p2.page.getByTestId("count-result")).toHaveAttribute("data-result", "near");
    await expect(p2.page.getByTestId("count-result")).toHaveAttribute("data-gain", String(gain1.p2));
    await expect(p2.page.getByTestId("count-result")).toContainText("1 daneben");
    await expect(p3.page.getByTestId("count-result")).toHaveAttribute("data-result", "far");
    await expect(p3.page.getByTestId("count-gain")).toHaveText("+0 Punkte");
    await expect(p3.page.getByTestId("neon-rank-line")).toHaveAttribute("data-rank", "3");
    await shot(p3.page, "telefon-uzak");

    // 2. tur: biri hiç tahmin etmez. TV tur ortasında yenilenir, aynı ışıklarla sürer.
    const { state: second, secret: s2 } = await openedRound(tv, 1);
    expect(second.game_id).toBe(first.game_id);
    expect(s2.count).toBeGreaterThanOrEqual(11);
    const near2 = s2.count + 2;
    await guess(p1, s2.count);
    await guess(p2, near2);
    // Tuş takımı: başta sıfır yok, en çok iki hane; silinen tahmin gönderilemez.
    await expect(keypad(p3)).toBeVisible({ timeout: 25_000 });
    await p3.page.getByTestId("count-key-0").click();
    await expect(p3.page.getByTestId("count-display")).toHaveAttribute("data-value", "");
    for (const key of ["9", "9", "5"]) await p3.page.getByTestId(`count-key-${key}`).click();
    await expect(p3.page.getByTestId("count-display")).toHaveAttribute("data-value", "99");
    await p3.page.getByTestId("count-key-del").click();
    await p3.page.getByTestId("count-key-del").click();
    await expect(p3.page.getByTestId("count-display")).toHaveAttribute("data-value", "");
    await expect(p3.page.getByTestId("count-send")).toBeDisabled();
    await expect(stageOf(tv)).toHaveAttribute("data-answered", "2");
    // Yenileme sürerken süre dolmasın.
    await adminUpdate(`rooms/${tv.roomId}`, { count: { ...(await countOf(tv.roomId)), guess_ends_at: Date.now() + 60_000 } });
    await tv.page.reload();
    await expect(stageOf(tv)).toHaveAttribute("data-round", "1", { timeout: 30_000 });
    await expect(stageOf(tv)).toHaveAttribute("data-phase", "guess");
    await expect(stageOf(tv)).toHaveAttribute("data-answered", "2");
    expect((await roomOf(tv.roomId))?.status).toBe("count_play");
    // Tur yeniden açılmadı: gizli ve ışıkların süresi aynı.
    expect(await secretOf(tv.roomId)).toMatchObject({ count: s2.count, seed: s2.seed, round: 1 });
    expect((await countOf(tv.roomId)).show_ends_at).toBe(second.show_ends_at);
    // Kilitlenen tahmin telefon yenilense de kilitli kalır; yazmayanın süresi telefonda dolar.
    await p2.page.reload();
    await expect(p2.page.getByTestId("count-locked")).toHaveAttribute("data-guess", String(near2), { timeout: 30_000 });
    await expect(p3.page.getByTestId("count-timeup")).toBeVisible({ timeout: 25_000 });
    await expect(p3.page.getByText("Zeit abgelaufen")).toBeVisible();
    // Beklemeyi kısalt: süre birazdan doluyor. Tahmin etmeyen olsa da tur kapanır.
    await adminUpdate(`rooms/${tv.roomId}`, { count: { ...(await countOf(tv.roomId)), guess_ends_at: Date.now() + 4500 } });
    await expect(tv.page.getByTestId("neon-final-count").first()).toBeVisible();
    await shot(tv.page, "tv-son-saniye");
    const afterSecond = await waitForStatus(tv, "count_reveal", 1);
    const gain2 = { p1: 150 + CLOSEST, p2: points(near2, s2.count) };
    expect(gain2.p2).toBeGreaterThan(0);
    expect(afterSecond.reveal?.count).toBe(s2.count);
    expect(afterSecond.reveal?.guesses).toEqual({ [id(p1)]: s2.count, [id(p2)]: near2 });
    expect(afterSecond.reveal?.gains).toEqual({ [id(p1)]: gain2.p1, [id(p2)]: gain2.p2 });
    expect(afterSecond.scores).toEqual({ [id(p1)]: gain1.p1 + gain2.p1, [id(p2)]: gain1.p2 + gain2.p2 });
    await landed(tv);
    await expect(tv.page.getByTestId("count-chips").locator("li")).toHaveCount(2);
    await expect(p3.page.getByTestId("count-result")).toHaveAttribute("data-result", "none");
    await expect(p3.page.getByText("Diese Runde ohne Antwort")).toBeVisible();
    await shot(p3.page, "telefon-cevapsiz");
    await expect(p2.page.getByTestId("count-result")).toHaveAttribute("data-result", "near");

    // Testi kısaltmak için sondan bir önceki tura atla: son turu host kendisi kurar.
    await adminUpdate(`rooms/${tv.roomId}`, { count: { ...afterSecond, round: afterSecond.rounds - 2 } });
    const { secret: s6 } = await openedRound(tv, 5);
    expect(s6.count).toBeGreaterThanOrEqual(40);
    expect(s6.count).toBeLessThanOrEqual(64);
    await expect(tv.page.getByTestId("count-double")).toHaveText("DOPPELTE PUNKTE");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Letzte Runde!");
    await expect(stageOf(tv)).toHaveAttribute("data-phase", "show", { timeout: 20_000 });
    await expect(tv.page.getByTestId("count-lights")).toHaveAttribute("data-lit", String(s6.count));
    await shot(tv.page, "tv-isiklar-son-tur");
    const near6 = s6.count - 1;
    const far6 = farFrom(s6.count);
    await guess(p1, s6.count);
    await guess(p2, near6);
    await guess(p3, far6);

    // Son tur çift puan; bitişte oyun skoru ve gece ligi yazılır.
    const last = await waitForStatus(tv, "count_reveal", 5);
    const gain6 = { p1: (150 + CLOSEST) * 2, p2: points(near6, s6.count) * 2 };
    expect(points(far6, s6.count)).toBe(0);
    expect(last.reveal?.gains).toEqual({ [id(p1)]: gain6.p1, [id(p2)]: gain6.p2 });
    await landed(tv);
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(2500);
    await shot(tv.page, "tv-acilis-son-tur");
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 40_000 }).toBe("count_finished");
    const final = await countOf(tv.roomId);
    const total = { p1: gain1.p1 + gain2.p1 + gain6.p1, p2: gain1.p2 + gain2.p2 + gain6.p2 };
    expect(final.scores).toEqual({ [id(p1)]: total.p1, [id(p2)]: total.p2 });
    await expect(tv.page.getByTestId("count-finished")).toContainText("SPIELER1");
    await expect(tv.page.getByTestId("count-finished")).toContainText(`${total.p1} Punkte`);
    await expect(tv.page.getByTestId("count-trophy")).toBeVisible();
    await expect(tv.page.getByTestId("neon-speech")).toContainText("schärfsten Augen");
    await expect.poll(async () => Number((await adminGet(`players/${id(p1)}`))?.total_score), { timeout: 15_000 }).toBe(total.p1);
    await expect.poll(async () => Number((await adminGet(`players/${id(p2)}`))?.total_score), { timeout: 15_000 }).toBe(total.p2);
    await expect.poll(async () => Number((await adminGet(`players/${id(p3)}`))?.total_score), { timeout: 15_000 }).toBe(0);
    await expect.poll(async () => Number((await adminGet(`players/${id(p1)}`))?.night_score), { timeout: 15_000 }).toBe(25);
    expect(Number((await adminGet(`players/${id(p2)}`))?.night_score)).toBe(18);
    // Hiç puan alamayan sıra puanı değil, yalnız katılım puanı alır (lib/nightLeague).
    expect(Number((await adminGet(`players/${id(p3)}`))?.night_score)).toBe(1);
    await expect(p1.page.getByTestId("count-final")).toHaveAttribute("data-rank", "1");
    await expect(p1.page.getByText("Du hast die schärfsten Augen!")).toBeVisible();
    await expect(p3.page.getByTestId("count-final")).toHaveAttribute("data-rank", "3");
    await expect(p3.page.getByTestId("count-final")).toContainText("SPIELER1");
    await tv.page.waitForTimeout(2500);
    await shot(tv.page, "tv-bitis");
    await shot(p1.page, "telefon-bitis");

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});

test("KAÇ IŞIK?: personel erken bitirir, tekrar oyna yeni oyunu açar", async ({ browser }) => {
  test.setTimeout(5 * 60_000);
  const { tv, phones } = await night(browser, 2);
  const [p1, p2] = phones;
  try {
    await startGameFromDashboard(tv.page, "KAÇ IŞIK?");
    const { state: first, secret } = await openedRound(tv, 0);
    await guess(p1, secret.count);
    await guess(p2, farFrom(secret.count));
    const revealed = await waitForStatus(tv, "count_reveal", 0);
    expect(revealed.scores).toEqual({ [p1.playerId ?? ""]: 150 + CLOSEST });

    // Açılış sürerken personel bitirir: o ana kadarki puanlarla kapanır.
    tv.page.once("dialog", (d) => d.accept());
    await tv.page.getByRole("button", { name: "Personalmenü" }).click();
    await tv.page.getByRole("menuitem", { name: "VORZEITIG BEENDEN" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("count_finished");
    await expect(tv.page.getByTestId("count-finished")).toContainText("SPIELER1");
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.total_score), { timeout: 15_000 }).toBe(150 + CLOSEST);
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.night_score), { timeout: 15_000 }).toBe(25);
    await expect(p2.page.getByTestId("count-final")).toHaveAttribute("data-rank", "2");
    // Bekleyen açılış zamanlayıcısı (9 sn) bitmiş oyunu yeniden açmaz.
    await tv.page.waitForTimeout(9500);
    expect((await roomOf(tv.roomId))?.status).toBe("count_finished");

    // Tekrar oyna: skorlar sıfırlanır, yeni oyun kendi kimliği ve kendi ışıklarıyla başlar.
    await tv.page.getByRole("button", { name: "Nochmal spielen" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("count_intro");
    expect((await roomOf(tv.roomId))?.count).toBeNull();
    const { state: again, secret: fresh } = await openedRound(tv, 0);
    expect(again.game_id).not.toBe(first.game_id);
    expect(fresh.game_id).toBe(again.game_id);
    expect(again.scores).toEqual({});
    expect(Number((await adminGet(`players/${p1.playerId}`))?.total_score)).toBe(0);
    await expect(keypad(p1)).toBeVisible({ timeout: 25_000 });
    await expect(p1.page.getByTestId("neon-my-score")).toHaveAttribute("data-score", "0");

    // Yazılıp gönderilmeyen tahmin süre dolarken kendiliğinden gider ve TV'ye yetişir.
    await typeGuess(p1, fresh.count);
    await expect(p1.page.getByTestId("neon-phone-final").first()).toBeVisible({ timeout: 20_000 });
    await shot(p1.page, "telefon-son-saniye");
    await expect(p1.page.getByTestId("count-locked")).toHaveAttribute("data-guess", String(fresh.count), { timeout: 25_000 });
    const auto = await waitForStatus(tv, "count_reveal", 0);
    expect(auto.reveal?.guesses).toEqual({ [p1.playerId ?? ""]: fresh.count });
    expect(auto.scores).toEqual({ [p1.playerId ?? ""]: 150 + CLOSEST });

    // Kalabalık oda: sekiz göze sığmayan tahminler "+N" olur. Yerleşim denetimi için
    // odaya altı uzun adlı oyuncu (tablo sekiz satır olur), açılışa on tahmin eklenir
    // (odada olmayan kimliklerin adı "?" görünür).
    const crowd = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`misafir${i}`, fresh.count + i + 2]));
    // Kimse tam bilmesin: en yakın tahmin bir fazla, mühür sakin.
    crowd[p1.playerId ?? ""] = fresh.count + 1;
    const template = (await adminGet(`players/${p1.playerId}`)) ?? {};
    for (let i = 0; i < 6; i++) {
      await adminSet(`players/misafir${i}`, { ...template, uid: `misafir${i}`, nickname: `MAXIMILIAN-${i}-WWW` });
    }
    await adminUpdate(`rooms/${tv.roomId}`, { count: { ...auto, reveal: { ...auto.reveal, guesses: { ...auto.reveal?.guesses, ...crowd } } } });
    await landed(tv);
    await expect(tv.page.getByTestId("count-chips").locator("li")).toHaveCount(8);
    await expect(tv.page.getByTestId("count-chips-more")).toHaveText("+4 weitere");
    await expect(tv.page.getByTestId("neon-stamp")).toHaveText("1 daneben");
    if (process.env.E2E_SHOTS) {
      await tv.page.waitForTimeout(2200);
      await tv.page.screenshot({ path: "e2e-results/kac-isik-kalabalik.jpg", quality: 85 });
    }
    // Uzun adlarla da kartlar sahnede kalır, sağdaki tabloya değmez.
    const row = tv.page.locator('[data-testid^="count-standing-"]');
    await expect(row).toHaveCount(8);
    // Kartlar aşağıdan kayarak girer: ölçüm, hepsi yerine oturunca yapılır.
    await expect
      .poll(
        () =>
          tv.page
            .getByTestId("count-chips-more")
            .locator("xpath=..")
            .locator(":scope > li")
            .evaluateAll((items) => items.filter((el) => el.getAnimations().length > 0 || getComputedStyle(el).opacity !== "1" || getComputedStyle(el).transform !== "none").length),
        { timeout: 6_000 },
      )
      .toBe(0);
    const stage = await stageOf(tv).boundingBox();
    const last = await tv.page.getByTestId("count-chips-more").boundingBox();
    const table = await row.last().boundingBox();
    if (!stage || !last || !table) throw new Error("Açılış yerleşimi ölçülemedi");
    expect(last.y + last.height).toBeLessThanOrEqual(stage.y + stage.height + 1);
    expect(table.y + table.height).toBeLessThanOrEqual(stage.y + stage.height + 1);
    expect(last.x + last.width).toBeLessThan(table.x);

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});
