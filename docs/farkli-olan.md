# FARKLI OLAN

TV'de aynı neon şekillerden oluşan bir ızgara belirir; yalnız biri başka yöne
bakar. Misafir onun hücresini telefonundaki boş ızgarada gösterir. İlk bulan en
çok puanı alır.

## Kurallar (`src/lib/odd.ts`)

- Bireysel oyun, en az 2 oyuncu. 6 tur; son tur çift puan.
- Izgara turla büyür, fark küçülür (`oddLayout`):

  | Tur | Izgara | Şekil | Fark |
  |---|---|---|---|
  | 1 | 3×4 | ok | 180° |
  | 2 | 3×5 | halka | 90° |
  | 3 | 4×5 | damla | 90° |
  | 4 | 4×6 | ok | 45° |
  | 5 | 4×7 | halka | 45° |
  | 6 | 5×7 | damla | 30° |

- Farklı şeklin hücresi ve ötekilerin yönü host'ta seçilir (`pickOdd`,
  `secureRandom`). Bütün hücreler aynı renk ve boydadır; tek fark dönüştür
  (`cellAngle`).
- Tur 14 saniye. Odadaki herkes dokunduysa tur beklemeden kapanır, ama ızgara en
  az 2,5 saniye açık kalır. Süre dolunca yoldaki dokunuşlar için 0,6 saniye
  beklenir (`oddCloseAt`). Kimse beklenmez: çıkan ya da dokunmayan oyunu kilitlemez.
- Puan (`resolveOdd`): doğru hücre 100 taban + geliş sırasına göre hız
  ikramiyesi (100 / 70 / 50 / 20, dördüncüden sonrası 20). Yanlış hücre ve
  cevapsız 0. Son turda hepsi ikiyle çarpılır.
- Sıra telefonun saatine değil cevabın sunucu damgasına bakar
  (`useRoundAnswers`): telefon kendi süresini bildiremez.
- Dokunuş tek atımlık: telefon `answers`'a `<oda>_<oyuncu>_<tur anahtarı>`
  kimliğiyle `{ type: "odd_pick", cell }` yazar; ikinci yazım güncelleme sayılır
  ve kural reddeder.
- Bitişte `total_score` = oyundaki puan; gece ligi sıra puanı
  (`nightPointsForPlayers("individual", …)`). Ödül yok.

## Akış

`odd_intro` → `odd_play` → `odd_reveal` (6 sn) → … → `odd_finished`.
TV: `pages/host/odd/`, telefon: `pages/player/odd/`, ortak parçalar:
`components/odd/` (şekiller `oddShapes.ts`, ızgara `OddGrid`, yan pano
`OddSidePanel`, telefon ızgarası `OddPad`).

Oyunun durumu `rooms/{id}.odd` içinde (`OddState`). TV hangi anda yenilenirse
yenilensin kaldığı yerden sürer: tur ortasında gizliyi kayıttan geri okur,
verilmiş dokunuşları `answers`'tan yeniden okur ve ikisi de gelmeden turu
kapatmaz. Açılış ortasında yenilenirse şekiller oda belgesindeki sonuçtan çizilir.

## Gizli

Farklı şeklin hücresi oda belgesinde durmaz (oda herkese açık; telefondan
okunurdu). Tur açılırken sıra şöyledir:

1. Host hücreyi seçer ve `rooms/{id}/secret/odd` belgesine yazar
   (`saveOddSecret`; yalnız odanın host'u okur).
2. Yazım bitince tur odaya yazılır (`odd_play`). Bu arada oyun bitirildiyse ya
   da ekran kapandıysa tur açılmaz.
3. Tur kapanınca sonuç (`reveal`: hücre, kim nereye dokundu, kim kaç puan aldı)
   odaya yazılır; telefonlar doğru hücreyi ancak o zaman öğrenir.

Gizli kayıt yazılamazsa 2 saniye arayla üç kez denenir. TV yenilendiğinde bu
tura ait kayıt okunamazsa aynı tur yeni bir gizliyle ve yeni süreyle yeniden
açılır. Tur anahtarı aynı kaldığı için o ana kadar dokunmuş olanların dokunuşu
geçerli kalır (eski ızgaraya göre verilmiştir); bu yalnız kayıt silinmişse olur.

## TV

- Sol üstte tur şeridi (`NeonRoundBar`: tur, çift puan, "N / M cevapladı", süre),
  sağda puan tablosu (`NeonStandings`), altında sahne.
- Sahne: ızgara, üstünde sütun harfleri (A, B, C …), solunda satır numaraları
  (en az 36 px). Her tur tek bir neon tonu (`NEON_TONES` sırayla). Bütün ızgara
  tek seferde belirir (tek `LIGHTS_ON`), herkes eşit başlar.
- Şekiller SVG; parıltı tek bir tuvale tur başına bir kez çizilir (`drawGlow`
  damgaları şeklin çizgisi boyunca). Kare döngüsü, gölge, blur yok.
- Yan pano tur sürerken kaçıncı bulanın ne alacağını gösterir. Açılışta farklı
  olanın koordinatı ("C3"), bulanlar sırasıyla (en çok 6, kalanı "+N") ve yanlış
  hücreye dokunanların sayısı gelir; kimse bulamadıysa tek satır.
- Açılışta öteki şekiller soluklaşır, farklı olan halkanın içinde parlar; sütun
  harfi ve satır numarası vurgulanır.
- Bitiş: `NeonFinale`; kupa oyunun halkası, puan alan varsa konfeti.

## Telefon

- Tur: TV'dekiyle aynı satır, sütun, harf ve numaralı boş ızgara. Hücreler düz
  tuşlardır; şekiller yalnız TV'dedir. En büyük ızgara 5×7 olduğu için (360 px
  genişlikte hücre ≈ 39 px) seçim iki adımdır: dokunuş hücreyi işaretler ve
  koordinatı büyükçe gösterir, "Gönder" kesinleştirir. Göndermeden önce seçim
  değişebilir; gönderince kilitlenir. Gönderilen dokunuş `sessionStorage`'da
  tutulur, sayfa yenilense de kilitli görünür.
- Kalan süre telefonun kendi saatiyle sayılır (`lib/countdown`).
- Açılış: telefon sonucu TV'den önce söylemez; 1 saniye "Ekrana bak!" der
  (`ODD_RESULT_DELAY_MS`), sonra kaçıncı bulduğunu ve kazancı ("2. buldun!
  +170 puan"), yanlışsa doğru koordinatı, dokunmadıysa "Bu turda cevap
  vermedin" yazar. Üstteki puan da sonuçla birlikte güncellenir.
- Bitiş: sıra, puan ve ilk üç (`PlayerStageScreen`; oyuncu listesi bir kez
  `getDocs` ile okunur, dinleyici yok).

## Sunucu

Replikler `ODD_LINES`, dosyalar `public/fark/ses/<replik>.<dil>.mp3`, metinler
`odd.voice.*` çevirilerinde (ses dosyasıyla birebir aynı).

| Replik | Ne zaman |
|---|---|
| `acilis` | İlk tur açılınca |
| `son-tur` | Son tur açılınca |
| `kazanan` | Bitiş ekranında (fanfardan sonra) |

## Testler

- `src/lib/odd.test.ts`: ızgara ve gizli, dokunuş doğrulama, sıra puanı, çift
  puan; ekran yardımcıları (`oddCellLabel`, `oddCloseAt`, `oddPicks`,
  `oddGainAt`, `oddOutcome`, `oddWrongCount`).
- `e2e/farkli-olan.spec.ts` (üç gerçek telefon sayfası; doğru hücre gizli
  belgeden yönetici okumasıyla öğrenilir):
  - İki telefon doğru hücreyi art arda bulur: ilki 200, ikincisi 170 alır;
    üçüncü yanlış hücreye dokunur, 0 alır. Tur sürerken oda belgesi hücreyi ve
    dokunuşları taşımaz.
  - Kimsenin bulamadığı tur (biri hiç dokunmaz); TV tur ortasında yenilenir ve
    gizliyi kayıttan geri okur.
  - Son tur çift puan; en büyük ızgara 360×640 telefona kaydırmasız sığar;
    bitişte `total_score` ve gece ligi puanları.
  - İkinci test: personel açılışta erken bitirir, bekleyen zamanlayıcı oyunu
    yeniden açmaz; "tekrar oyna" yeni oyun kimliği ve yeni gizliyle başlar.

`E2E_SHOTS=1` ile test, en büyük ızgarada TV'nin kare hızını da ölçüp rapora
not düşer (bilgi amaçlı, eşik sınanmaz; geliştirme makinesinde 60 fps).

Ekran görüntüleri: `docs/gorsel/farkli-olan/` (`E2E_SHOTS=1` ile
`e2e/farkli-olan.spec.ts` üretir).
