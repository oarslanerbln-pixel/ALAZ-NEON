import { test, expect, type Browser, type Page } from "@playwright/test";
import { resolveMemory } from "../src/lib/memory";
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
import { adminGet, adminQuery, adminSet, adminUpdate, clearAuth, clearFirestore } from "./support/emulator";

/**
 * AKLINDA TUT: TV'de dizi oynar, telefonlar ezberden tekrarlar. Diziler gerçek
 * telefon tuşlarından girilir; doğru dizi gizli belgeden (kuralları atlayan
 * yönetici okuması) öğrenilir. Son tura atlamak için oda belgesi emülatörden
 * düzenlenir; süreler kısa olduğu için ayrıca kısaltılmaz.
 */
test.beforeEach(async () => {
  await clearFirestore();
  await clearAuth();
});

type Memory = {
  game_id: number;
  round: number;
  rounds: number;
  length: number;
  show_ends_at: number;
  input_ends_at: number;
  scores: Record<string, number>;
  reveal: { sequence: number[]; correct: Record<string, number>; gains: Record<string, number> } | null;
};

/** `E2E_SHOTS=1`: belge için ekran görüntüsü (docs/gorsel/aklinda-tut). */
const shot = async (page: Page, name: string) => {
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `docs/gorsel/aklinda-tut/${name}.jpg`, quality: 85 });
};

const roomOf = (id: string) => adminGet(`rooms/${id}`);
const memoryOf = async (id: string) => (await roomOf(id))?.memory as Memory;

/** Turun dizisi: yalnız host'un okuyabildiği gizli belge. */
async function secretOf(tv: Tv, state: Memory): Promise<number[]> {
  const secret = await adminGet(`rooms/${tv.roomId}/secret/memory`);
  expect(secret?.game_id).toBe(state.game_id);
  expect(secret?.round).toBe(state.round);
  const sequence = secret?.sequence as number[];
  expect(sequence).toHaveLength(state.length);
  for (const pad of sequence) expect([0, 1, 2, 3]).toContain(pad);
  return sequence;
}

async function night(browser: Browser, n: number) {
  const tv = await openNight(browser);
  const joinUrl = await scanTvQr(tv);
  const phones: Phone[] = [];
  for (let i = 0; i < n; i++) phones.push(await newPhone(browser, i, `SPIELER${i + 1}`));
  await Promise.all(phones.map((p) => joinFromQr(p, joinUrl)));
  await expectTvPlayerCount(tv.page, n);
  return { tv, phones };
}

async function waitForStatus(tv: Tv, status: string, round: number): Promise<Memory> {
  await expect
    .poll(
      async () => {
        const room = await roomOf(tv.roomId);
        const memory = room?.memory as Memory | null;
        return memory ? `${room?.status}/${memory.round}` : String(room?.status);
      },
      { timeout: 60_000, intervals: [100], message: `${status}, tur ${round}` },
    )
    .toBe(`${status}/${round}`);
  return memoryOf(tv.roomId);
}

const inputOpen = (phone: Phone) => expect(phone.page.getByTestId("memory-input")).toBeVisible({ timeout: 30_000 });

/**
 * Telefonda tuşlara sırayla dokunur. `length` turun dizi boyu, `from` daha önce
 * girilmiş ışık sayısı: son yuva dolunca cevap kendiliğinden gider ve tuşlar kapanır.
 */
async function tap(phone: Phone, pads: readonly number[], length: number, from = 0) {
  for (const [index, pad] of pads.entries()) {
    await phone.page.getByTestId(`memory-pad-${pad}`).click();
    const entered = from + index + 1;
    if (entered < length) await expect(phone.page.getByTestId("memory-slots")).toHaveAttribute("data-entered", String(entered));
  }
}

/** TV'de yanan tabelaları sırasıyla ve zamanıyla kaydeder (gösterimi kaçırmamak için önceden kurulur). */
async function recordLights(tv: Tv) {
  await tv.page.evaluate(() => {
    const log: { id: string; at: number }[] = [];
    (window as unknown as { __lights: typeof log }).__lights = log;
    new MutationObserver((changes) => {
      for (const change of changes) {
        const el = change.target as HTMLElement;
        if (el.dataset.lit === "true") log.push({ id: el.dataset.testid ?? "", at: performance.now() });
      }
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-lit"] });
  });
}

const lightsOf = (tv: Tv) => tv.page.evaluate(() => (window as unknown as { __lights: { id: string; at: number }[] }).__lights);

/** Açılış süresinden (7,5 sn) uzun: bekleyen zamanlayıcı varsa bu sürede ateşlerdi. */
const AFTER_REVEAL_MS = 8_500;

const locked = (phone: Phone) => expect(phone.page.getByTestId("memory-locked")).toBeVisible();
/** Doğru olmayan bir ışık. */
const wrong = (pad: number) => (pad + 1) % 4;

test("AKLINDA TUT: hatasız, ikinci ışıkta hata ve yarım dizi; dizi odaya sızmaz, son tur çift puan", async ({ browser }) => {
  test.setTimeout(7 * 60_000);
  const { tv, phones } = await night(browser, 3);
  const [p1, p2, p3] = phones;
  const id = (p: Phone) => p.playerId ?? "";
  try {
    await startGameFromDashboard(tv.page, "AKLINDA TUT");
    await recordLights(tv);

    // 1. tur: üç ışıklık dizi. Oda yalnız boyunu taşır; dizi gizli belgede.
    const first = await waitForStatus(tv, "memory_play", 0);
    expect(first.length).toBe(3);
    expect(first.rounds).toBe(6);
    expect(first.reveal).toBeNull();
    const seq1 = await secretOf(tv, first);
    expect(JSON.stringify(await roomOf(tv.roomId))).not.toContain("sequence");
    const stage = tv.page.getByTestId("memory-stage");
    await expect(stage).toHaveAttribute("data-phase", "show");
    await expect(stage).toHaveAttribute("data-length", "3");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Schaut gut hin");

    // Gösterim sürerken telefonda tuş yok: dizi yalnız TV'de.
    await expect(p1.page.getByTestId("memory-watch")).toBeVisible({ timeout: 20_000 });
    await expect(p1.page.getByTestId("memory-pad-0")).toHaveCount(0);
    await shot(p1.page, "telefon-izle");

    // TV diziyi gizli belgedeki sırayla yakar; saniyede üçten az yanıp sönme.
    await tv.page.locator(`[data-testid="memory-sign-${seq1[0]}"][data-lit="true"]`).waitFor({ timeout: 20_000 });
    await shot(tv.page, "tv-gosterim");
    await expect(tv.page.getByTestId("memory-dots")).toHaveAttribute("data-filled", "3", { timeout: 10_000 });

    // Cevap sırası: tabelalar söner, telefonlarda dört tuş açılır.
    await expect(stage).toHaveAttribute("data-phase", "input", { timeout: 10_000 });
    await expect(tv.page.locator('[data-lit="true"]')).toHaveCount(0);
    const lights = await lightsOf(tv);
    expect(lights.map((l) => l.id)).toEqual(seq1.map((pad) => `memory-sign-${pad}`));
    for (let i = 1; i < lights.length; i++) expect(lights[i].at - lights[i - 1].at).toBeGreaterThan(400);
    await Promise.all(phones.map(inputOpen));

    // Üçüncü telefon iki ışık girip bekler: süre dolarken yarım dizi kendiliğinden gider.
    await tap(p3, seq1.slice(0, 2), 3);
    await shot(p3.page, "telefon-giris-kucuk");

    // Birinci telefon: yanlış dokunuşu geri alır, sonra diziyi hatasız girer.
    await tap(p1, [wrong(seq1[0])], 3);
    await p1.page.getByTestId("memory-undo").click();
    await expect(p1.page.getByTestId("memory-slots")).toHaveAttribute("data-entered", "0");
    await expect(p1.page.getByTestId("memory-undo")).toBeDisabled();
    await tap(p1, seq1.slice(0, 2), 3);
    await shot(p1.page, "telefon-giris");
    await tap(p1, seq1.slice(2), 3, 2);
    await locked(p1);
    await shot(p1.page, "telefon-kilit");

    // İkinci telefon ikinci ışıkta yanılır.
    const miss1 = [seq1[0], wrong(seq1[1]), seq1[2]];
    await tap(p2, miss1, 3);
    await locked(p2);

    // Cevaplar açılışa kadar yalnız `answers`'ta; TV yalnız sayar.
    await expect(stage).toHaveAttribute("data-answered", "2");
    await expect(tv.page.getByTestId("memory-counter")).toHaveText("2 / 3 fertig");
    await shot(tv.page, "tv-cevap");
    const during = await roomOf(tv.roomId);
    expect(during?.status).toBe("memory_play");
    expect((during?.memory as Memory).reveal).toBeNull();
    expect(JSON.stringify(during?.memory)).not.toContain(id(p1));
    const answers = (await adminQuery("answers", "room_id", tv.roomId)).filter((a) => a.round_letter === `memory-${first.game_id}-0`);
    const sentBy = (p: Phone) => answers.filter((a) => a.player_id === id(p)).map((a) => a.data);
    expect(sentBy(p1)).toEqual([{ type: "memory_seq", seq: seq1.join("") }]);
    expect(sentBy(p2)).toEqual([{ type: "memory_seq", seq: miss1.join("") }]);

    // Cevaplayanlar puan tablosunda onaylanır; son üç saniye TV'de ve telefonda sayılır.
    await expect(tv.page.getByTestId(`memory-standing-${id(p1)}`)).toHaveAttribute("data-answered", "true");
    await expect(tv.page.getByTestId(`memory-standing-${id(p3)}`)).toHaveAttribute("data-answered", "false");
    await expect(tv.page.getByTestId("neon-final-count").first()).toBeVisible();
    await expect(p3.page.getByTestId("neon-phone-final").first()).toBeVisible();
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(400);
    await shot(tv.page, "tv-son-saniye");

    // Süre dolar: yarım dizi gider, tur kapanır. Puanlar `resolveMemory` ile aynı.
    const revealed = await waitForStatus(tv, "memory_reveal", 0);
    const expected1 = resolveMemory(seq1, { [id(p1)]: seq1, [id(p2)]: miss1, [id(p3)]: seq1.slice(0, 2) });
    expect(expected1.gains).toEqual({ [id(p1)]: 80, [id(p2)]: 10, [id(p3)]: 20 });
    expect(revealed.reveal).toEqual(expected1);
    expect(revealed.scores).toEqual(expected1.gains);

    // Telefon TV'den önce söylemez: önce doğru dizi, sonra satırlar.
    await expect(tv.page.getByTestId("memory-answer")).toHaveAttribute("data-sequence", seq1.join(""));
    await expect(tv.page.getByTestId("neon-stamp")).toHaveText("FEHLERFREI!");
    await expect(p1.page.getByTestId("memory-result")).toHaveCount(0);
    await expect(p1.page.getByTestId("neon-my-score")).toHaveAttribute("data-score", "0");
    await expect(tv.page.getByTestId(`memory-row-${id(p1)}`)).toHaveAttribute("data-gain", "80");
    await expect(tv.page.getByTestId(`memory-row-${id(p1)}`)).toHaveAttribute("data-perfect", "true");
    await expect(tv.page.getByTestId(`memory-row-${id(p1)}`)).toContainText("FEHLERFREI");
    await expect(tv.page.getByTestId(`memory-row-${id(p2)}`)).toHaveAttribute("data-correct", "1");
    await expect(tv.page.getByTestId(`memory-row-${id(p3)}`)).toHaveAttribute("data-correct", "2");
    await expect(tv.page.getByTestId(`memory-row-${id(p3)}`)).toContainText("+20 Punkte");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Fehlerfrei! Was für ein Gedächtnis!");
    await expect(tv.page.getByTestId(`memory-standing-${id(p1)}`)).toHaveAttribute("data-score", "80");
    await expect(tv.page.getByTestId(`memory-standing-${id(p2)}`)).toHaveAttribute("data-score", "10");
    await expect(tv.page.getByTestId(`memory-standing-${id(p3)}`)).toHaveAttribute("data-score", "20");
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(700);
    await shot(tv.page, "tv-acilis");
    await expect(p1.page.getByTestId("memory-result")).toHaveAttribute("data-result", "perfect");
    await expect(p1.page.getByText("+80 Punkte")).toBeVisible();
    await expect(p1.page.getByTestId("neon-rank-line")).toHaveAttribute("data-rank", "1");
    if (process.env.E2E_SHOTS) await p1.page.waitForTimeout(900);
    await expect(p1.page.getByTestId("neon-my-score")).toHaveAttribute("data-score", "80");
    await shot(p1.page, "telefon-sonuc");
    await expect(p2.page.getByTestId("memory-result")).toHaveAttribute("data-correct", "1");
    await expect(p2.page.getByText("1 von 3 richtig")).toBeVisible();
    await expect(p2.page.getByTestId("neon-rank-line")).toHaveAttribute("data-rank", "3");
    await shot(p2.page, "telefon-hata");
    await expect(p3.page.getByTestId("memory-result")).toHaveAttribute("data-gain", "20");

    // 2. tur: dizi bir ışık uzar; biri hiç cevap vermez. TV cevap sırasında
    // yenilenir, diziyi gizli belgeden okuyup kaldığı yerden sürer.
    const second = await waitForStatus(tv, "memory_play", 1);
    expect(second.game_id).toBe(first.game_id);
    expect(second.length).toBe(4);
    expect(second.reveal).toBeNull();
    const seq2 = await secretOf(tv, second);
    // Yenilemeler süreye sığsın diye TV'nin kapanış anı ileri alınır (telefonlar kendi saatinde).
    await adminUpdate(`rooms/${tv.roomId}`, { memory: { ...second, input_ends_at: second.input_ends_at + 30_000 } });
    await Promise.all([inputOpen(p1), inputOpen(p2)]);
    await tap(p1, seq2, 4);
    await locked(p1);
    const miss2 = [wrong(seq2[0]), seq2[1], seq2[2], seq2[3]];
    await tap(p2, miss2, 4);
    await locked(p2);
    await expect(stage).toHaveAttribute("data-answered", "2");
    await tv.page.reload();
    await expect(stage).toHaveAttribute("data-round", "1", { timeout: 30_000 });
    await expect(stage).toHaveAttribute("data-phase", "input");
    await expect(stage).toHaveAttribute("data-answered", "2");
    expect((await memoryOf(tv.roomId)).show_ends_at).toBe(second.show_ends_at);
    expect((await roomOf(tv.roomId))?.status).toBe("memory_play");
    // Gönderen telefon yenilense de kilitli kalır.
    await p1.page.reload();
    await expect(p1.page.getByTestId("memory-locked")).toBeVisible({ timeout: 30_000 });
    // Cevap vermeyen olsa da tur süre dolunca kapanır.
    await adminUpdate(`rooms/${tv.roomId}`, { memory: { ...(await memoryOf(tv.roomId)), input_ends_at: Date.now() + 500 } });
    const afterSecond = await waitForStatus(tv, "memory_reveal", 1);
    const expected2 = resolveMemory(seq2, { [id(p1)]: seq2, [id(p2)]: miss2 });
    expect(expected2.gains).toEqual({ [id(p1)]: 90 });
    expect(afterSecond.reveal).toEqual(expected2);
    expect(afterSecond.scores).toEqual({ [id(p1)]: 170, [id(p2)]: 10, [id(p3)]: 20 });
    await expect(p3.page.getByTestId("memory-result")).toHaveAttribute("data-result", "none");
    await expect(p3.page.getByText("Diese Runde ohne Antwort")).toBeVisible();
    await shot(p3.page, "telefon-cevapsiz");
    await expect(tv.page.getByTestId(`memory-row-${id(p3)}`)).toHaveAttribute("data-correct", "none");
    await expect(tv.page.getByTestId(`memory-row-${id(p2)}`)).toHaveAttribute("data-gain", "0");

    // Testi kısaltmak için sondan bir önceki tura atla: son turu host kendisi açar.
    await adminUpdate(`rooms/${tv.roomId}`, { memory: { ...afterSecond, round: afterSecond.rounds - 2 } });
    const last = await waitForStatus(tv, "memory_play", 5);
    expect(last.length).toBe(8);
    const seq3 = await secretOf(tv, last);
    await expect(tv.page.getByTestId("memory-double")).toHaveText("DOPPELTE PUNKTE");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Letzte Runde");
    await Promise.all(phones.map(inputOpen));
    await tap(p1, seq3, 8);
    await locked(p1);
    const miss3 = [seq3[0], wrong(seq3[1]), ...seq3.slice(2)];
    await tap(p2, miss3, 8);
    await locked(p2);
    const half3 = [...seq3.slice(0, 4), wrong(seq3[4]), ...seq3.slice(5)];
    await tap(p3, half3.slice(0, 7), 8);
    await shot(p3.page, "telefon-giris-uzun");
    await tap(p3, half3.slice(7), 8, 7);
    await locked(p3);
    // Açılışın ilk anı: dizi yanmış, hüküm inmiş, satırlar henüz yok.
    await expect(tv.page.getByTestId("memory-answer")).toBeVisible({ timeout: 20_000 });
    if (process.env.E2E_SHOTS) await expect(tv.page.getByTestId("neon-stamp")).toHaveCSS("opacity", "1", { timeout: 5_000 });
    await shot(tv.page, "tv-acilis-damga");
    await expect(tv.page.getByTestId(`memory-row-${id(p1)}`)).toHaveAttribute("data-gain", "260", { timeout: 20_000 });
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(700);
    await shot(tv.page, "tv-acilis-son-tur");

    // Bitiş: son tur çift puan; herkes cevapladığı için tur beklemeden kapanır.
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 40_000 }).toBe("memory_finished");
    const final = await memoryOf(tv.roomId);
    const expected3 = resolveMemory(seq3, { [id(p1)]: seq3, [id(p2)]: miss3, [id(p3)]: half3 }, 2);
    expect(expected3.gains).toEqual({ [id(p1)]: 260, [id(p2)]: 20, [id(p3)]: 80 });
    expect(final.reveal).toEqual(expected3);
    expect(final.scores).toEqual({ [id(p1)]: 430, [id(p2)]: 30, [id(p3)]: 100 });
    await expect(tv.page.getByTestId("memory-finished")).toContainText("SPIELER1");
    await expect(tv.page.getByTestId("memory-finished")).toContainText("430 Punkte");
    await expect(tv.page.getByTestId("neon-speech")).toContainText("Ein Gedächtnis wie ein Elefant");
    // Oyun skoru `memory.scores` ile aynı; gece ligi sıra puanı (25/18/15) yazıldı.
    for (const p of phones) {
      await expect.poll(async () => Number((await adminGet(`players/${id(p)}`))?.total_score), { timeout: 15_000 }).toBe(final.scores[id(p)]);
    }
    await expect.poll(async () => Number((await adminGet(`players/${id(p1)}`))?.night_score), { timeout: 15_000 }).toBe(25);
    expect(Number((await adminGet(`players/${id(p3)}`))?.night_score)).toBe(18);
    expect(Number((await adminGet(`players/${id(p2)}`))?.night_score)).toBe(15);
    await expect(p1.page.getByTestId("memory-final")).toHaveAttribute("data-rank", "1");
    await expect(p1.page.getByText("Du hast ein Elefantengedächtnis!")).toBeVisible();
    await expect(p2.page.getByTestId("memory-final")).toHaveAttribute("data-rank", "3");
    await expect(p2.page.getByTestId("memory-final")).toContainText("SPIELER1");
    await tv.page.waitForTimeout(2500);
    await shot(tv.page, "tv-bitis");
    await shot(p1.page, "telefon-bitis");

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});

test("AKLINDA TUT: personel erken bitirir, tekrar oyna yeni oyunu açar", async ({ browser }) => {
  test.setTimeout(4 * 60_000);
  const { tv, phones } = await night(browser, 2);
  const [p1, p2] = phones;
  try {
    await startGameFromDashboard(tv.page, "AKLINDA TUT");
    const first = await waitForStatus(tv, "memory_play", 0);
    const seq = await secretOf(tv, first);
    await Promise.all(phones.map(inputOpen));
    await tap(p1, seq, 3);
    await locked(p1);
    await tap(p2, [seq[0], seq[1], wrong(seq[2])], 3);
    await locked(p2);
    const revealed = await waitForStatus(tv, "memory_reveal", 0);
    expect(revealed.scores).toEqual({ [p1.playerId ?? ""]: 80, [p2.playerId ?? ""]: 20 });

    // Açılış sürerken personel bitirir: o ana kadarki puanlarla kapanır.
    tv.page.once("dialog", (d) => d.accept());
    await tv.page.getByRole("button", { name: "Personalmenü" }).click();
    await tv.page.getByRole("menuitem", { name: "VORZEITIG BEENDEN" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("memory_finished");
    await expect(tv.page.getByTestId("memory-finished")).toContainText("SPIELER1");
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.total_score), { timeout: 15_000 }).toBe(80);
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.night_score), { timeout: 15_000 }).toBe(25);
    await expect(p2.page.getByTestId("memory-final")).toHaveAttribute("data-rank", "2");
    // Bekleyen açılış zamanlayıcısı bitmiş oyunu yeniden açmaz.
    await tv.page.waitForTimeout(AFTER_REVEAL_MS);
    expect((await roomOf(tv.roomId))?.status).toBe("memory_finished");

    // Tekrar oyna: skorlar sıfırlanır, yeni oyun kendi kimliği ve yeni dizisiyle başlar.
    await tv.page.getByRole("button", { name: "Nochmal spielen" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("memory_intro");
    expect((await roomOf(tv.roomId))?.memory).toBeNull();
    const again = await waitForStatus(tv, "memory_play", 0);
    expect(again.game_id).not.toBe(first.game_id);
    expect(again.scores).toEqual({});
    await secretOf(tv, again);
    expect(Number((await adminGet(`players/${p1.playerId}`))?.total_score)).toBe(0);

    // Gizli belge bu tura ait değilse (yitirildiyse) yenilenen TV aynı turu yeni bir diziyle yeniden açar.
    await adminSet(`rooms/${tv.roomId}/secret/memory`, { game_id: 0, round: 0, sequence: [] });
    await tv.page.reload();
    await expect.poll(async () => (await memoryOf(tv.roomId)).show_ends_at, { timeout: 30_000 }).toBeGreaterThan(again.show_ends_at);
    const reopened = await memoryOf(tv.roomId);
    expect(reopened.game_id).toBe(again.game_id);
    expect(reopened.round).toBe(0);
    expect((await roomOf(tv.roomId))?.status).toBe("memory_play");
    await secretOf(tv, reopened);
    await expect(tv.page.getByTestId("memory-stage")).toHaveAttribute("data-round", "0", { timeout: 30_000 });
    await inputOpen(p1);
    await expect(p1.page.getByTestId("memory-pad-0")).toBeEnabled();

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});
