# KAÇ IŞIK?

TV'de birkaç saniyeliğine renkli ışıklar yanar, sonra söner. Herkes kaç ışık
gördüğünü telefondan yazar: ne kadar yakınsa o kadar çok puan alır.

## Kurallar (`src/lib/count.ts`)

- Bireysel oyun, en az 2 oyuncu. 6 tur; son tur çift puan.
- Işık sayısı turdan tura artar (`countRange`): ilk tur 7–12 (sayılabilir), son
  tur 40–64 (ancak kestirilir). Sayıyı ve yerleşim tohumunu host seçer
  (`pickCount`, `secureRandom`).
- Tur açılınca önce kısa bir hazırlık vardır (2 sn; sunucunun konuştuğu ilk ve
  son turda 3,5 sn), ışıklar 4,5 sn yanar, söndükten sonra tahmin için 12 sn
  kalır.
- Tahmin 1–99 arası tek sayıdır ve tek atımlıktır: telefon `answers`'a
  `<oda>_<oyuncu>_<tur anahtarı>` kimliğiyle yazar; ikinci yazım güncelleme
  sayılır ve kural reddeder. Tahmin etmeyen o tur puan alamaz.
- Odadaki herkes tahmin ettiyse tur 0,8 sn sonra kapanır, ama ışıklar sönmeden
  asla. Süre dolunca yoldaki tahminler için 0,8 sn daha beklenir
  (`countCloseAt`). Tur tek bir oyuncuyu beklemez.
- Bitişte `total_score` = oyundaki puan; gece ligi sıra puanı
  (`nightPointsForPlayers("individual", …)`). Ödül yok.

## Puan

| Durum | Puan |
|---|---|
| Tahmin | 100 × (1 − fark / sayının yarısı), en az 0 (`scoreGuess`) |
| Tam isabet | 100 + 50 |
| En yakın tahmin(ler) | + 30 (eşit uzaklıktakilerin hepsi alır) |
| Son tur | Hepsi × 2 |

Örnek: 20 ışık varken 19 diyen 90, 25 diyen 50, 30 ve üstünü diyen 0 alır.
Tek başına tam bilen 180, son turda 360 puan alır.

## Akış

`count_intro` → `count_play` → `count_reveal` → … → `count_finished`.
TV: `pages/host/count/`, telefon: `pages/player/count/`, ortak parçalar:
`components/count/` ve neon takımı (`components/neon/`).

Oyunun durumu `rooms/{id}.count` içinde (`CountState`). `count_play` tek
durumdur; içindeki evreyi her ekran kendi saatiyle çıkarır (`countPhaseAt`):

| Evre | TV | Telefon |
|---|---|---|
| Hazırlık (`show_ends_at` − 4,5 sn'ye kadar) | "Gözler ekrana!" | "Ekrana bak!", tuş yok |
| Işıklar (`show_ends_at`'e kadar) | Işıklar 0,6 sn içinde sırayla yanar, sonra kıpırdamaz; süre çubuğu | Aynı ekran: gözler TV'de kalır |
| Tahmin (`guess_ends_at`'e kadar) | Işıklar söner; kararmış sahnenin ortasında büyük "?" tabelası ve soru; yazanın adına tabloda onay düşer; son üç saniyede "?" yerini 3-2-1'e bırakır | İki haneli gösterge, tuş takımı, GÖNDER; gönderince kilit ekranı |

- Telefon evreleri kendi saatiyle sayar (`lib/countdown`): turun açıldığını
  canlı gördüyse o andan, tur ortasında açıldıysa TV'nin yazdığı anlardan.
  Tuş takımı bu yüzden ışıklar TV'de sönmeden açılmaz. Telefonun süresi
  TV'ninkinden 0,5 sn kısadır; yazılmış ama gönderilmemiş tahmin süre dolarken
  kendiliğinden gider.
- Gönderilen tahmin `sessionStorage`'da tutulur: telefon yenilense de kilitli
  görünür.
- TV tur ortasında yenilenirse ışıkları gizli belgeden okur, tahminleri
  `answers`'tan yeniden alır ve ikisi de gelmeden turu kapatmaz. Gizli belge bu
  tura ait değilse (yazılamamışsa) aynı tur yeni ışıklarla baştan kurulur.
  Açılış ortasında yenilenirse sayım baştan oynar.

## Açılış

Odaya yalnız sonuç yazılır (`applyCountRound` → `count.reveal`: sayı, tohum,
tahminler, kazançlar, en yakınlar). Sayım TV'nin kendi saatiyle oynar
(`useCountReveal`); açılış 9 sn sürer.

| An | Ne olur |
|---|---|
| 0–0,5 sn | Sahne kurulur: solda ışıkların tekrarı (aynı tohum, aynı yerler), sağda büyük sayı; ikisi sahnenin ortasında |
| 0,5–3 sn | Sayı 0'dan gerçek sayıya sayar; her sayıda bir ışık yanar (`litCount`) |
| 3 sn | Sayı yerine oturur; tam bilen varsa sunucu konuşur |
| ~3,5 sn | Mühür iner: "Tam isabet!" (vurgu rengi) ya da en yakın tahminin farkı (sakin); ışıklar ve sayı yukarı kayıp tahminlere yer açar |
| 3,75–4,5 sn | Tahmin kartları en uzaktan en yakına düşer; en yakın solda durur (en çok 8 göz, fazlası "+N") |
| 4,8 sn | Puanlar tabloya iner: "+N" rozeti ve sıra yükselişi (`COUNT_POINTS_MS`) |
| 9 sn | Sıradaki tur ya da bitiş |

- Kimse tahmin etmediyse kart yok; mühür "Tahmin yok" der.
- Puan tablosu tahminler dizilene kadar turdan önceki puanı gösterir
  (`countScoresBefore`).
- Telefon kendi sonucunu 5 sn sonra gösterir (`COUNT_RESULT_DELAY_MS`,
  telefonun durumu gördüğü andan sayılır): tahmini, gerçek sayı, kazanç; tam
  isabet ve en yakın için ayrı başlık. Kazanç sayarak artar, altında oyuncunun
  sırası yazar (`NeonRankLine`). Üstteki puanı da o ana kadar eski
  hâliyle kalır. Tahmin etmeyene gerçek sayı ve "bu turda cevap vermedin"
  yazılır.

## Güvenlik

- Işık sayısı ve tohum açılışa kadar yalnız `rooms/{id}/secret/count` içinde
  (`lib/roundSecret`; yalnız odanın host'u okur). Tur odaya yazılmadan ÖNCE
  kaydedilir; oda belgesine sonuçla birlikte girer.
- Telefon yalnız `submitAnswer` ile yazar (`{ type: "count_guess", value }`).
  `answers`'ı sahibi ve host okur; TV tahmin sürerken yalnız kaç kişinin
  yazdığını gösterir.
- Süreye ödül bağlı değil: hızlı yazan fazla puan almaz. Geçersiz ya da aralık
  dışı tahmin sayılmaz (`parseCountGuess`).
- Bilinen sınır: ışıklar TV'de herkesin gözü önünde yanar; telefonla fotoğraf
  çekip sayan oyuncuya karşı önlem yok (süre kısa, son turlar kalabalık).

## Görsel

- Işıklar bir tuvale çizilir (`LightCanvas`): parıltı önceden hazırlanmış
  görüntüdür (`drawGlow`), her ışık sırası gelince bir kez çizilir ve kalır.
  Kare başına yeniden boyama, CSS gölgesi, sonsuz döngü yok; sönme tek bir
  opaklık geçişidir.
- Renkler `NEON` paletinden, tohuma göre karışık (`lightTones`). Işık boyu
  kalabalığa göre ayarlanır: en sıkışık iki ışığın çekirdekleri bile birbirine
  değmez (`lightRadius`).
- Sahne 1300 × 696 px (`components/count/stageLayout.ts`); açılıştaki tekrar
  aynı en/boy oranını kullanır ki ışıklar aynı yerde yansın.

## Sahne hissi (30.12.2026)

- **Adalet:** ışıklar yanarken sahnede başka hiçbir şey çizilmez; süre, yerleşim
  ve ışık çizimi değişmedi. Söndükten sonra boş ampul izi de yok: yerleri
  gösterilseydi sayılabilirdi.
- Açılıştaki tekrar 0,6'dan 0,66 ölçeğe, sayı 240'tan 260 px'e çıktı (yan yana
  sığan en büyük ölçü).
- Kazanç tahmin kartından kalktı: tabloda iniyor. Kart yalnız farkı söyler.
- Telefon sonucu 3,3 sn yerine 5 sn'de gelir ki TV'den önce söylemesin; tur ve
  açılış süreleri aynı.
- Telefonda tuşlar ve GÖNDER basınca küçülür, yazılan hane yerine oturur; son üç
  saniyede tahmin göndermemiş oyuncunun telefonu hafifçe titrer.

## Sunucu

Replikler `COUNT_LINES`, dosyalar `public/isik/ses/<replik>.<dil>.mp3`,
metinler `count.voice.*` çevirilerinde (ses dosyasıyla birebir aynı).

| Replik | Ne zaman |
|---|---|
| `acilis` | İlk tur açılınca (ışıklar yanmadan) |
| `son-tur` | Son tur açılınca |
| `tam` | Sayı yerine oturduğunda, tam bilen varsa |
| `kazanan` | Bitiş ekranında, puan alan varsa |

Efektler: ışıklar yanınca `LIGHTS_ON`, sönünce `LIGHTS_OFF`.

## Testler

- `src/lib/count.test.ts`: ışık aralıkları ve yerleşim, puanlama, tur
  zamanlaması ve kapanış anı, sayım, renkler ve ışık boyu, tablo/tahmin
  kartları, telefon tuş takımı.
- `e2e/kac-isik.spec.ts` (üç gerçek telefon ekranı): tam bilen, yakın, uzak ve
  hiç yazmayan oyuncu; sayının odaya sızmadığı; TV ve telefonun tur ortasında
  yenilenmesi; sonucun telefonda TV'den önce görünmediği; çift puanlı son tur,
  skor ve gece ligi yazımı; erken bitirme, tekrar oyna, süre dolarken
  kendiliğinden giden tahmin; sekiz uzun adlı oyuncu ve "+N" gözüyle
  kalabalık odada kartların tabloya ve sahne kenarına taşmadığı.

Ekran görüntüleri: `docs/gorsel/kac-isik/` (`E2E_SHOTS=1` ile
`e2e/kac-isik.spec.ts` üretir).
