# AKLINDA TUT

TV'de dört neon tabela belli bir sırayla yanar. Gösterim bitince herkes aynı
sırayı telefonunda ezberden tekrarlar. Dizi her tur bir ışık uzar.

## Kurallar (`src/lib/memory.ts`)

- Bireysel oyun, en az 2 oyuncu. 6 tur; son tur çift puan.
- İlk dizi 3 ışık, her tur bir uzar (son tur 8). Aynı tabela üç kez üst üste
  gelmez (`makeSequence`).
- Gösterim: 1,8 sn hazırlık, sonra her ışık 0,52 sn yanık, 0,23 sn sönük
  (saniyede 1,3 yanıp sönme; üçün altında kalmalı).
- Cevap süresi 6 sn + ışık başına 1,2 sn (`inputMs`). Odadaki herkes
  cevapladıysa tur 0,6 sn sonra kapanır; yoksa süre dolduktan 1,2 sn sonra
  (`MEMORY_CLOSE_GRACE_MS`: yarım dizilerin gelmesi için pay).
- Puan: baştan itibaren doğru her ışık 10 puan, ilk hatada sayım durur
  (`correctPrefix`). Hatasız dizi +50 (`MEMORY_PERFECT_BONUS`).
- Telefon bütün diziyi tek cevapta yollar: son yuva dolunca kendiliğinden
  gider. Süre yetmezse girilen kısım bitişten 0,4 sn önce gönderilir; hiç
  dokunmayan cevap vermemiş sayılır.
- Cevap tek atımlık: `answers`'a `<oda>_<oyuncu>_<tur anahtarı>` kimliğiyle
  yazılır; ikinci yazım güncelleme sayılır ve kural reddeder. İçerik düz
  metin: `{ type: "memory_seq", seq: "0312" }` (`encodeMemoryAnswer`).
- Bitişte `total_score` = oyundaki puan; gece ligi sıra puanı
  (`nightPointsForPlayers("individual", …)`). Ödül yok.

## Tabelalar

Bilinen elektronik hafıza oyuncaklarının görünümü (dört renkli dilimli disk)
bilerek kullanılmadı. Dört ayrı bar tabelası var; her birinin hem şekli hem
tonu ayrı, renkleri ayırt edemeyen misafir şekle ve sıraya bakar.

| Sıra | Şekil | Ton (`NEON`) | TV | Telefon |
|---|---|---|---|---|
| 0 | Ay | amber | soldan 1. | sol üst |
| 1 | Yıldız | cyan | soldan 2. | sağ üst |
| 2 | Kalp | pink | soldan 3. | sol alt |
| 3 | Şimşek | lime | soldan 4. | sağ alt |

Şekiller `components/memory/memoryArt.ts` içinde SVG yolu. TV'deki tabela
(`NeonSign`) sönükken ince çerçevedir; parıltı bir kez tuvale çizilir (hat
boyunca dizilen `drawGlow` damgaları, üstüne ince beyaz çekirdek) ve yanarken
yalnız tuvalin opaklığı değişir: kare döngüsü, CSS gölgesi ve blur yok. Telefon tuşları tuvalsiz
(`SignShape` + `neonSurface`).

## Akış

`memory_intro` → `memory_play` → `memory_reveal` → … → `memory_finished`.
TV: `pages/host/memory/`, telefon: `pages/player/memory/`, ortak parçalar:
`components/memory/`, ortak neon parçaları: `components/neon/`.

`memory_play` iki evrelidir; evreyi her ekran kendi saatiyle belirler:

| Evre | TV | Telefon |
|---|---|---|
| Gösterim (`show_ends_at`'e kadar) | Dört tabela; dizi oynar. Altta kaç ışığın oynadığını sayan noktalar (hangileri olduğu değil) | "Ekrana bak!"; tuşlar yok, dizi telefonda hiç görünmez |
| Cevap (`input_ends_at`'e kadar) | Tabelalar söner, "N / M cevapladı", süre çubuğu; cevaplayanın yanında puan tablosunda onay; son üç saniyede "3 · 2 · 1" | 2×2 tuş, dizi boyu kadar yuva, "Geri al"; gönderince kilitli ekran |

- Gösterim saatten sürülür (`useMemoryPlayback`: başlangıç
  `show_ends_at - showMs(length)`, o anki ışık `padAt`, sıradaki yanma/sönme
  anı `nextPadEdge`). TV gösterim ortasında yenilenirse doğru ışıktan sürer.
- Telefon süreyi kendi saatiyle sayar (`memoryPhoneClock`): turun açıldığını
  canlı gördüyse o andan, sayfa tur ortasında açıldıysa host'un yazdığı
  anlardan (tam süreyi aşmadan). TV ile saat farkı tuşları erken açmaz.
- Açılış (`MEMORY_REVEAL_MS`, 7,5 sn): sırayla sahnelenir, ayrıntı aşağıda
  ("Sahne hissi"). En çok 8 satır, kalanı "+N".
- Telefon kendi sonucunu TV satırları gösterdikten sonra söyler
  (`MEMORY_RESULT_DELAY_MS`); o ana kadar üst şeritteki puanı da eski hâliyle
  kalır. Cevap vermeyene hemen söylenir.
- Gönderilen cevap `sessionStorage`'da tutulur: telefon yenilense de kilitli
  ekranı görür.

## Sahne hissi (30.12.2026)

Tur süreleri, dizi ve puanlama aynı; değişen yalnız sunum.

TV:

- Dört tabela 1300 px'lik sahnenin tamamını kaplar (`MemorySignRow`). Yanan
  tabela kendi notasıyla birlikte kısa bir vuruşla büyür.
- Cevap sırasında ayrı isim rozetleri yok: kimin gönderdiği `NeonStandings`'te
  onayla görünür. Son üç saniyede tabelalar iyice solar, ortada
  `NeonFinalCount` sayar (o an tabelalarda bilgi yoktur).
- Açılış (`MemoryRevealPanel`), 2,5 sn içinde biter:

| An (yaklaşık) | Ne olur |
|---|---|
| 0,3 sn | Doğru dizi tabela tabela yanar (8 ışıkta aralık kısalır) |
| 0,9-1,1 sn | Hüküm iner (`NeonStamp`, `memoryVerdict`): hatasız varsa vurgu renginde "KUSURSUZ!", yoksa sakin "EN İYİ: 2 / 3" ya da "TUTTURAN YOK" |
| 1,6 sn | Satırlar sondan birinciye gelir, noktaları dolar. Damga henüz inmediyse (yavaş TV) onu bekler, en geç 2,2 sn'de yine gelir: telefon TV'nin önüne geçmesin |
| 2,2 sn | Kazançlar puan tablosuna iner (o ana kadar `memoryScoresBefore`); telefonlar da kendi sonucunu bu anda söyler |

- Satır yüksekliği oyuncu sayısına göre hesaplanır ve yeri baştan ayrılır:
  8 ışık ve 8 oyuncuda da sahneye sığar, satırlar gelince düzen kaymaz.

Telefon: tuşlar basınca küçülür (titreşim zaten vardı, tek kalır), girilen her
ışık yuvasına zıplayarak girer, son üç saniyede yalnız henüz göndermeyen telefon
titrer. Sonuç ekranında kazanç sayarak artar ve `NeonRankLine` oyuncunun sırasını
söyler (cevap vermeyene de, TV'den önce değil).

## Güvenlik

- Dizi tur açılırken host'ta `secureRandom` ile üretilir ve tur odaya
  yazılmadan ÖNCE `rooms/{id}/secret/memory` belgesine kaydedilir
  (`lib/roundSecret` → `saveMemorySequence`; yalnız odanın host'u okur).
  Oda belgesi açılışa kadar yalnız dizinin boyunu taşır.
- TV yenilenirse dizi gizli belgeden okunur (`loadMemorySequence`); o tura ait
  kayıt bulunamazsa aynı tur yeni bir diziyle yeniden açılır.
- Kayıt başarısız olursa tur açılmaz (5 deneme). Bitiş, lobiye dönüş ya da
  "tekrar oyna" yoldaki tur açılışını geçersiz kılar: bitmiş oyun geri açılmaz.
- Telefon yalnız `submitAnswer` ile yazar, oda belgesine dokunmaz. Cevapları
  yalnız sahibi ve host okur; TV cevap sürerken yalnız kimin cevapladığını
  gösterir, ne girdiğini değil.
- Tur tek kez kapanır (anahtar bekçileri), belirli bir oyuncuyu beklemez:
  çıkan oyuncu oyunu kilitlemez, süre dolunca tur kapanır.

## Sunucu

Replikler `MEMORY_LINES`, dosyalar `public/akil/ses/<replik>.<dil>.mp3`,
metinler `memory.voice.*` çevirilerinde (ses dosyasıyla birebir aynı). TV sesi
çalar, müziği kısar ve repliği üstte balon olarak gösterir (`useHostSpeech`).

| Replik | Ne zaman |
|---|---|
| `acilis` | İlk tur açılınca |
| `son-tur` | Son tur açılınca |
| `kusursuz` | Açılışta satırlar görününce, diziyi hatasız tekrarlayan varsa |
| `kazanan` | Bitiş ekranında (fanfardan sonra) |

Her ışığın kendi notası var (`MEMORY_TONES_HZ`, sol majör akoru; `toneSound` ile
sentezlenir): dizi kulakla da akılda kalır. Tabelalar sönerken `LIGHTS_OFF`, doğru
dizi açılırken `LIGHTS_ON` çalar.

## Testler

- `src/lib/memory.test.ts`: dizi üretimi, gösterim saati (`padAt`,
  `playedCount`, `nextPadEdge`), telefon saati, cevap ayrıştırma, puan, açılış
  satırları ve satırlardan önceki tablo.
- `e2e/aklinda-tut.spec.ts` (3 gerçek telefon sayfası): TV'nin diziyi gizli
  belgedeki sırayla yaktığı; hatasız, ikinci ışıkta hatalı ve süre dolunca
  yarım giden cevap; puanların `resolveMemory` ile aynı olduğu; dizinin
  açılıştan önce oda belgesinde bulunmadığı; telefonun sonucu TV'den önce
  göstermediği; TV ve telefon yenilemesi; cevapsız oyuncu; son tur çift puan;
  bitişte oyun skoru ve gece ligi. İkinci test: erken bitirme, tekrar oyna ve
  gizli belge yitirilince aynı turun yeni diziyle yeniden açılması.

Ekran görüntüleri: `docs/gorsel/aklinda-tut/` (`E2E_SHOTS=1` ile
`e2e/aklinda-tut.spec.ts` üretir).
