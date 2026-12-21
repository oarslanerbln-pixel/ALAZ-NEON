# SON DİLİM

Pastane vitrininde her tatlıdan tek dilim kaldı. Herkes telefondan gizlice bir
tabağa uzanır: tabağa tek kişi uzandıysa puanını alır, iki ya da daha çok kişi
uzandıysa kimse alamaz.

## Kurallar (`src/lib/slice.ts`)

- Bireysel oyun, en az 2 oyuncu. 6 tur; son tur çift puan.
- Tabak sayısı oyuncu sayısına bağlı (`platesFor`): 2–3 oyuncu 3, 4–5 oyuncu 4,
  8 oyuncu 6, 12 ve üstü 9 tabak. Puanlar 10'dan başlayıp onar artar; tabaklar
  ucuzdan pahalıya dizilir.
- Vitrini host kurar (`dealPlates`, `secureRandom`). Tatlılar her tur değişir.
- Seçim süresi 15 saniye. Odadaki herkes seçtiyse tur beklemeden kapanır, ama
  vitrin en az 3 saniye açık kalır. Seçmeyen o tur puan alamaz.
- Seçim tek atımlık: telefon `answers`'a `<oda>_<oyuncu>_<tur anahtarı>`
  kimliğiyle yazar; ikinci yazım güncelleme sayılır ve kural reddeder.
- Seçimler açılışa kadar oda belgesine yazılmaz. `answers`'ı yalnız sahibi ve
  host okur; TV seçim sürerken yalnız kaç kişinin seçtiğini gösterir.
- Bitişte `total_score` = oyundaki puan; gece ligi sıra puanı
  (`nightPointsForPlayers("individual", …)`). Ödül yok.

## Akış

`slice_intro` → `slice_pick` → `slice_reveal` → … → `slice_finished`.
TV: `pages/host/slice/`, telefon: `pages/player/slice/`, ortak parçalar:
`components/slice/`.

Oyunun bütün durumu `rooms/{id}.slice` içinde (`SliceState`): TV hangi anda
yenilenirse yenilensin kaldığı yerden sürer. Seçim ortasında yenilenirse
verilmiş seçimleri `answers`'tan yeniden okur ve ilk okuma gelmeden turu
kapatmaz. Açılış ortasında yenilenirse koreografi baştan oynar.

## Açılış

Odaya yalnız sonuç yazılır (`applySliceRound` → `slice.reveal`: kim neye
uzandı, kim kaç puan aldı). Tabakların tek tek açılması TV'nin kendi saatiyle
oynar (`useSliceReveal`, adımlar `sliceRevealStep`):

| An | Ne olur |
|---|---|
| Tabak sırası × 1,7 sn | Tabak spot ışığına girer, diğerleri soluklaşır; uzananların adları tabağın üstüne uçar |
| + 0,8 sn | Sonuç: kimse uzanmadıysa etiket; tek kişiyse adı vurgu rengine döner, puan belirir, tabak puan tablosuna doğru kayar; çarpışmada damga basılır, tabak sarsılıp tezgâhın altına düşer |
| Son tabaktan sonra 4 sn | Tezgâhta turun özeti ve tablo kalır; sonra sıradaki tur ya da bitiş |

- Puan tablosu açılış sürerken yalnız açıklanmış tabakların puanını gösterir
  (`sliceScoresAt`); sıralama sonucu önceden ele vermez.
- Telefon kendi sonucunu tabağının sonucu TV'de açıklanınca gösterir
  (`sliceResultDelayMs`, telefonun durumu gördüğü andan sayılır). Hiç
  seçmeyene "aç kaldın" hemen söylenir.
- Telefon çarpışmada kaç kişinin daha uzandığını söyler, adlarını değil:
  oyuncu listesi telefonda dinlenmez. Bitiş ekranındaki ilk üç için liste bir
  kez okunur (`getDocs`, dinleyici yok).

## Garson

SON BARDAK'taki garsonun sesi. Replikler `SLICE_LINES`, dosyalar
`public/dilim/ses/<replik>.<dil>.mp3`, metinler `slice.voice.*`
çevirilerinde (ses dosyasıyla birebir aynı; replik değişirse ses de yeniden
üretilmeli). TV sesi çalar, müziği kısar ve repliği üstte balon olarak gösterir.

| Replik | Ne zaman |
|---|---|
| `acilis` | İlk vitrin açılınca |
| `son-tur` | Son tur açılınca |
| `carpisti` | Bir açılışın ilk çarpışmasında |
| `afiyet` | Çarpışmadan önce tek başına uzanan olduysa (çarpışmaya en az iki tabak varsa; iki replik üst üste binmez, `sliceRevealLines`) |
| `kazanan` | Bitiş ekranında |

Dosya eksikse yalnız konsola uyarı düşer; balon yine görünür.

## Görseller

| Parça | Dosya |
|---|---|
| Vitrin (TV arka planı, mermer tezgâh alt yarıda) | `public/dilim/vitrin.webp` |
| Telefon arka planı | `public/dilim/telefon.webp` |
| Dokuz tatlı dilimi (saydam zemin) | `public/dilim/tatli-<0…8>.webp` |

Görsel yüklenemezse arka plan düz zemine, tatlı sade bir tabağa düşer
(`components/slice/SliceArt`); yerleşim bozulmaz.

Ekran görüntüleri: `docs/gorsel/son-dilim/` (`E2E_SHOTS=1` ile
`e2e/son-dilim.spec.ts` üretir).
