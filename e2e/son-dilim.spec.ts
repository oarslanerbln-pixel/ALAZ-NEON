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
 * SON DİLİM: gizli seçim, tek uzanan alır, çarpışan alamaz. Seçimler gerçek
 * telefon ekranlarından gider; süreyi kısaltmak ve son tura atlamak için oda
 * belgesi emülatörden (kuralları atlayan yönetici yazımı) düzenlenir.
 */
test.beforeEach(async () => {
  await clearFirestore();
  await clearAuth();
});

type Slice = {
  game_id: number;
  round: number;
  rounds: number;
  plates: { dessert: number; points: number }[];
  pick_ends_at: number;
  scores: Record<string, number>;
  reveal: { picks: Record<string, number>; gains: Record<string, number> } | null;
};

/** `E2E_SHOTS=1`: belge için ekran görüntüsü (docs/gorsel/son-dilim). */
const shot = async (page: Page, name: string) => {
  if (process.env.E2E_SHOTS) await page.screenshot({ path: `docs/gorsel/son-dilim/${name}.jpg`, quality: 85 });
};

const roomOf = (id: string) => adminGet(`rooms/${id}`);
const sliceOf = async (id: string) => (await roomOf(id))?.slice as Slice;

async function night(browser: Browser, n: number) {
  const tv = await openNight(browser);
  const joinUrl = await scanTvQr(tv);
  const phones: Phone[] = [];
  for (let i = 0; i < n; i++) phones.push(await newPhone(browser, i, `SPIELER${i + 1}`));
  await Promise.all(phones.map((p) => joinFromQr(p, joinUrl)));
  await expectTvPlayerCount(tv.page, n);
  return { tv, phones };
}

async function waitForStatus(tv: Tv, status: string, round: number): Promise<Slice> {
  await expect
    .poll(
      async () => {
        const room = await roomOf(tv.roomId);
        const slice = room?.slice as Slice | null;
        return slice ? `${room?.status}/${slice.round}` : String(room?.status);
      },
      { timeout: 60_000, intervals: [100], message: `${status}, tur ${round}` },
    )
    .toBe(`${status}/${round}`);
  return sliceOf(tv.roomId);
}

/** Telefonda tabağı seçip "Zugreifen!" ile gönderir. */
async function reach(phone: Phone, plate: number) {
  await phone.page.getByTestId(`slice-card-${plate}`).click();
  await phone.page.getByTestId("slice-confirm").click();
  await expect(phone.page.getByTestId("slice-locked")).toBeVisible();
}

const plateOnTv = (tv: Tv, plate: number) => tv.page.getByTestId(`slice-plate-${plate}`);
/** Sonucun göründüğü anı kaçırmadan bekler (ekran görüntüsü o ana denk gelsin). */
const resultOnTv = (tv: Tv, plate: number, result: string) =>
  tv.page.locator(`[data-testid="slice-plate-${plate}"][data-result="${result}"]`).waitFor({ timeout: 20_000 });

test("SON DİLİM: tek uzanan alır, çarpışan alamaz; seçim odaya sızmaz, son tur çift puan", async ({ browser }) => {
  test.setTimeout(6 * 60_000);
  const { tv, phones } = await night(browser, 3);
  const [p1, p2, p3] = phones;
  const id = (p: Phone) => p.playerId ?? "";
  try {
    await startGameFromDashboard(tv.page, "SON DİLİM");

    // 1. tur: üç oyuncuya üç tabak, ucuzdan pahalıya.
    const first = await waitForStatus(tv, "slice_pick", 0);
    expect(first.plates.map((p) => p.points)).toEqual([10, 20, 30]);
    expect(first.rounds).toBe(6);
    const stage = tv.page.getByTestId("slice-stage");
    await expect(stage).toHaveAttribute("data-plates", "3");
    await expect(stage).toHaveAttribute("data-phase", "pick");
    await expect(plateOnTv(tv, 2)).toHaveAttribute("data-points", "30");
    await expect(tv.page.getByTestId("slice-speech")).toContainText("Nur noch die letzten Stücke");
    await expect(p1.page.getByTestId("slice-card-2")).toBeVisible({ timeout: 20_000 });
    // Seçmeden gönderilemez.
    await expect(p1.page.getByTestId("slice-confirm")).toBeDisabled();
    await shot(tv.page, "tv-secim");

    // İki telefon aynı tabağa (30) uzanır.
    await p1.page.getByTestId("slice-card-2").click();
    await shot(p1.page, "telefon-secim");
    await p1.page.getByTestId("slice-confirm").click();
    await expect(p1.page.getByTestId("slice-locked")).toBeVisible();
    await shot(p1.page, "telefon-kilit");
    await reach(p2, 2);
    // Kilitlenen seçim değişmez: diğer kartlar kapalı.
    await expect(p1.page.getByTestId("slice-card-0")).toBeDisabled();

    // Seçimler açılışa kadar yalnız `answers`'ta: oda belgesi hiçbirini taşımaz, TV yalnız sayar.
    await expect(tv.page.getByTestId("slice-picked-count")).toHaveAttribute("data-picked", "2");
    const during = await roomOf(tv.roomId);
    expect(during?.status).toBe("slice_pick");
    expect((during?.slice as Slice).reveal).toBeNull();
    expect(JSON.stringify(during?.slice)).not.toContain(id(p1));
    expect(JSON.stringify(during?.slice)).not.toContain(id(p2));
    const answers = (await adminQuery("answers", "room_id", tv.roomId)).filter((a) => a.round_letter === `slice-${first.game_id}-0`);
    expect(answers.map((a) => (a.data as { plate: number }).plate)).toEqual([2, 2]);

    // Üçüncü telefon tek başına 20'liğe uzanır; herkes seçince tur beklemeden kapanır.
    await reach(p3, 1);

    // TV tabakları ucuzdan pahalıya açar: kimse, tek kişi, çarpışma.
    await resultOnTv(tv, 0, "none");
    await resultOnTv(tv, 1, "solo");
    // Telefon TV'den önce söylemez: pahalı tabağın sırası daha gelmedi.
    await expect(plateOnTv(tv, 2)).not.toHaveAttribute("data-result");
    await expect(p1.page.getByTestId("slice-result")).toHaveCount(0);
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(250);
    await shot(tv.page, "tv-acilis-tek");
    await expect(stage).toHaveAttribute("data-phase", "reveal");
    const revealed = await waitForStatus(tv, "slice_reveal", 0);
    expect(revealed.reveal?.picks).toEqual({ [id(p1)]: 2, [id(p2)]: 2, [id(p3)]: 1 });
    expect(revealed.reveal?.gains).toEqual({ [id(p3)]: 20 });
    expect(revealed.scores).toEqual({ [id(p3)]: 20 });
    await expect(p3.page.getByTestId("slice-result")).toHaveAttribute("data-result", "solo");
    await expect(p3.page.getByText("Guten Appetit! +20")).toBeVisible();
    await shot(p3.page, "telefon-sonuc");
    await resultOnTv(tv, 2, "clash");
    if (process.env.E2E_SHOTS) await tv.page.waitForTimeout(300);
    await shot(tv.page, "tv-acilis-carpisma");
    await expect(plateOnTv(tv, 2)).toContainText("KOLLISION!");
    await expect(tv.page.getByTestId("slice-speech")).toContainText("Ihr wolltet dasselbe");
    await expect(p1.page.getByTestId("slice-result")).toHaveAttribute("data-result", "clash");
    await expect(p1.page.getByText("Noch jemand wollte dasselbe")).toBeVisible();
    await shot(p1.page, "telefon-carpisma");
    await expect(tv.page.getByTestId(`slice-standing-${id(p3)}`)).toHaveAttribute("data-score", "20");
    await expect(tv.page.getByTestId(`slice-standing-${id(p1)}`)).toHaveAttribute("data-score", "0");

    // 2. tur: biri seçmez. TV tur ortasında yenilenir, kaldığı yerden sürer.
    const second = await waitForStatus(tv, "slice_pick", 1);
    expect(second.game_id).toBe(first.game_id);
    expect(second.reveal).toBeNull();
    await expect(p1.page.getByTestId("slice-card-0")).toBeEnabled({ timeout: 20_000 });
    await reach(p1, 0);
    await reach(p2, 1);
    await expect(tv.page.getByTestId("slice-picked-count")).toHaveAttribute("data-picked", "2");
    await tv.page.reload();
    await expect(tv.page.getByTestId("slice-stage")).toHaveAttribute("data-round", "1", { timeout: 30_000 });
    await expect(tv.page.getByTestId("slice-picked-count")).toHaveAttribute("data-picked", "2");
    expect((await roomOf(tv.roomId))?.status).toBe("slice_pick");
    // Beklemeyi kısalt: süre birazdan doluyor. Seçmeyen olsa da tur kapanır.
    await adminUpdate(`rooms/${tv.roomId}`, { slice: { ...(await sliceOf(tv.roomId)), pick_ends_at: Date.now() + 1500 } });
    const afterSecond = await waitForStatus(tv, "slice_reveal", 1);
    expect(afterSecond.game_id).toBe(first.game_id);
    expect(afterSecond.reveal?.picks).toEqual({ [id(p1)]: 0, [id(p2)]: 1 });
    expect(afterSecond.reveal?.gains).toEqual({ [id(p1)]: 10, [id(p2)]: 20 });
    expect(afterSecond.scores).toEqual({ [id(p1)]: 10, [id(p2)]: 20, [id(p3)]: 20 });
    await expect(p3.page.getByTestId("slice-result")).toHaveAttribute("data-result", "none");
    await expect(p3.page.getByText("Diese Runde gehst du leer aus")).toBeVisible();
    await shot(p3.page, "telefon-ac-kaldi");

    // Testi kısaltmak için sondan bir önceki tura atla: son turu host kendisi kurar.
    await adminUpdate(`rooms/${tv.roomId}`, { slice: { ...afterSecond, round: afterSecond.rounds - 2 } });
    const last = await waitForStatus(tv, "slice_pick", 5);
    expect(last.plates.map((p) => p.points)).toEqual([20, 40, 60]);
    await expect(tv.page.getByTestId("slice-double")).toHaveText("DOPPELTE PUNKTE");
    await expect(tv.page.getByTestId("slice-speech")).toContainText("Letzte Runde");
    await expect(p1.page.getByTestId("slice-card-0")).toBeEnabled({ timeout: 20_000 });
    await expect(p1.page.getByTestId("slice-card-2")).toHaveAttribute("data-points", "60");
    await reach(p1, 0);
    await reach(p2, 1);
    await reach(p3, 2);

    // Bitiş: herkes kendi tabağını aldı, çift puanla.
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 40_000 }).toBe("slice_finished");
    const final = await sliceOf(tv.roomId);
    expect(final.scores).toEqual({ [id(p1)]: 30, [id(p2)]: 60, [id(p3)]: 80 });
    await expect(tv.page.getByTestId("slice-finished")).toContainText("SPIELER3");
    await expect(tv.page.getByTestId("slice-finished")).toContainText("80 Punkte");
    await expect(tv.page.getByTestId("slice-speech")).toContainText("Die Vitrine ist leer");
    // Oyun skoru `slice.scores` ile aynı; gece ligi sıra puanı (25/18/15) yazıldı.
    for (const p of phones) {
      await expect.poll(async () => Number((await adminGet(`players/${id(p)}`))?.total_score), { timeout: 15_000 }).toBe(final.scores[id(p)]);
    }
    await expect.poll(async () => Number((await adminGet(`players/${id(p3)}`))?.night_score), { timeout: 15_000 }).toBe(25);
    expect(Number((await adminGet(`players/${id(p2)}`))?.night_score)).toBe(18);
    expect(Number((await adminGet(`players/${id(p1)}`))?.night_score)).toBe(15);
    await expect(p3.page.getByTestId("slice-final")).toHaveAttribute("data-rank", "1");
    await expect(p3.page.getByText("Du bist Champion der Vitrine!")).toBeVisible();
    await expect(p1.page.getByTestId("slice-final")).toHaveAttribute("data-rank", "3");
    await expect(p1.page.getByTestId("slice-final")).toContainText("SPIELER3");
    await tv.page.waitForTimeout(2500);
    await shot(tv.page, "tv-bitis");
    await shot(p3.page, "telefon-bitis");

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});

test("SON DİLİM: personel erken bitirir, tekrar oyna yeni oyunu açar", async ({ browser }) => {
  test.setTimeout(4 * 60_000);
  const { tv, phones } = await night(browser, 2);
  const [p1, p2] = phones;
  try {
    await startGameFromDashboard(tv.page, "SON DİLİM");
    const first = await waitForStatus(tv, "slice_pick", 0);
    await expect(p1.page.getByTestId("slice-card-1")).toBeVisible({ timeout: 20_000 });
    await reach(p1, 1);
    await reach(p2, 0);
    const revealed = await waitForStatus(tv, "slice_reveal", 0);
    expect(revealed.scores).toEqual({ [p1.playerId ?? ""]: 20, [p2.playerId ?? ""]: 10 });

    // Açılış sürerken personel bitirir: o ana kadarki puanlarla kapanır.
    tv.page.once("dialog", (d) => d.accept());
    await tv.page.getByRole("button", { name: "Personalmenü" }).click();
    await tv.page.getByRole("menuitem", { name: "VORZEITIG BEENDEN" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("slice_finished");
    await expect(tv.page.getByTestId("slice-finished")).toContainText("SPIELER1");
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.total_score), { timeout: 15_000 }).toBe(20);
    await expect.poll(async () => Number((await adminGet(`players/${p1.playerId}`))?.night_score), { timeout: 15_000 }).toBe(25);
    await expect(p2.page.getByTestId("slice-final")).toHaveAttribute("data-rank", "2");
    // Bekleyen açılış zamanlayıcısı bitmiş oyunu yeniden açmaz.
    await tv.page.waitForTimeout(3000);
    expect((await roomOf(tv.roomId))?.status).toBe("slice_finished");

    // Tekrar oyna: skorlar sıfırlanır, yeni oyun kendi kimliğiyle başlar.
    await tv.page.getByRole("button", { name: "Nochmal spielen" }).click();
    await expect.poll(async () => (await roomOf(tv.roomId))?.status, { timeout: 20_000 }).toBe("slice_intro");
    expect((await roomOf(tv.roomId))?.slice).toBeNull();
    const again = await waitForStatus(tv, "slice_pick", 0);
    expect(again.game_id).not.toBe(first.game_id);
    expect(again.scores).toEqual({});
    expect(Number((await adminGet(`players/${p1.playerId}`))?.total_score)).toBe(0);
    await expect(p1.page.getByTestId("slice-card-0")).toBeEnabled({ timeout: 20_000 });

    for (const p of [tv, ...phones]) expect(realErrors(p), p.page.url()).toEqual([]);
  } finally {
    await closeAll(tv, ...phones);
  }
});
