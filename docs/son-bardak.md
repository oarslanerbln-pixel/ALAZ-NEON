# SON BARDAK

Takımlar sırayla garsonun tepsisine bardak koyar; tepsiyi deviren o elde
topladığını kaybeder.

## Kurallar (`src/lib/tray.ts`)

| Seçim | Ağırlık | Puan |
|---|---|---|
| Hafif bardak | 1 | 10 |
| Ağır bardak | 3 | 20 |
| Pas (elde bir kez) | 0 | 0 |

- 2–4 takım. El sayısı takım sayısının katıdır, herkes eşit sayıda ilk başlar.
- Tepsinin sınırı her elde 8–20 arasından gizlice çekilir. Yalnız
  `rooms/{id}/secret/tray` içinde durur (`lib/traySecret.ts`); oda belgesine
  yazılırsa telefondan okunur.
- Sıradaki takım 12 saniyede telefondan oy verir: çoğunluk, eşitlikte hafif
  bardak, oy yoksa hafif bardak.
- İddia: tepsi devrilebilir durumdayken (ağır bardak riski > %0) sırası
  olmayan takımlar telefondan "Şimdi devrilir!" der. Takımın odadaki yarısından
  çoğu basarsa geçerli: tutarsa +15, tutmazsa −5 (en az 5 puanı olan girebilir).
  İddia açıkken oylama en az 4 saniye sürer. Sonuç TV'de ve telefonda ancak
  gösteri bitince yazar.
- Takımlar NOVA ile aynı (Ateş, Toprak, Hava, Su); gece ligi `teamPoints`.
- TV'deki yalpalama `toppleRisk` ile herkesin bildiği yükten hesaplanır,
  gizli sınırı ele vermez.

Denge ölçümü (40.000 oyun × 4 el, üç dikkatli rakibe karşı): hep hafif %1,
hep ağır %7, temkinli %3, dengeli %14 kazanıyor; dört takım aynı oynarsa
%25'er. Bir el yaklaşık 7 hamle (iddiasız ölçüm).

İddia ölçümü (20.000 oyun, iki temkinli takım, biri iddiaya giriyor): her
fırsatta basan oyun başına 27 puan kaybeder; yalnız gösterilen risk %50'yi
geçince basan 2, %70'i geçince basan 5 puan kazanır. Kör basanın
kazanma oranı %43'e iner.

## Akış

`tray_intro` → `tray_vote` → `tray_place` → … → `tray_topple` → sıradaki el ya
da `tray_finished`. TV: `pages/host/tray/`, telefon: `pages/player/tray/`.

## Görseller

| Parça | Kaynak |
|---|---|
| Garson ve iskeleti | Meshy (görsel 4, model 35, iskelet 5 kredi) |
| Tepsi | Meshy (görsel 8, model 35 kredi) |
| Altı alkolsüz içecek (hafif: çay, kahve, limonata; ağır: milkshake, smoothie, sıcak çikolata) | Meshy görseli (yaklaşık 4'er kredi), `scripts/blender/bardak_isle.py` ile salonun ışığına uyarlandı |
| Dört mekân (çatı kafe, çay evi, tatlıcı, otel lobisi) | Google Flow (Nano Banana 2.1), `scripts/blender/mekan_isle.py`; alkol yok |
| Garsonun eğimleri, ışık | Blender, `scripts/blender/tepsi_sahne.py` |
| Garsonun sesi (12 replik × tr/de/en) | ElevenLabs, Veyzel sesi, Eleven v4 (Creator plan, ticari kullanım uygun; 1.472 kredi), `scripts/blender/ses_isle.sh` |

Toplam 187 Meshy kredisi: 35'i kullanılmayan 3B bardak denemesi (cam mat çıktı), 16'sı kullanılamayan mekân denemesi (Meshy arka planı siler), 9'u kullanılmayan ikinci garson görseli, 16'sı alkolsüz içecekler (limonata, milkshake, smoothie, sıcak çikolata).
Hazır hareket alınmadı: eller kulplara bağlı, yalpalama tepsiyle oluşur.

TV sahnesi (`components/tray/TrayStage`) tek tuvalde birleşir:

- garson -8…32 derece arası 29 eğimde çizildi, iki komşu kare harmanlanır;
- tepside 15 yer var; içecek yere ve seçime göre belli (`trayDrinks.ts`),
  telefonda seçilen bardak TV'de inen bardaktır;
- devrilme video değil: aynı bardaklar tepsiden kayar, düşer ve kırılır
  (`lib/trayTopple.ts`, birim testli). Ayrı dosya açılmadığı için görüntüsüz
  geçilemez.

Garson konuşur: hangi anda hangi repliği söyleyeceği `lib/trayVoice.ts`'te
(saf, testli), metinler `tray.voice.*` çevirilerinde. TV sesi çalar, müziği
kısar ve repliği garsonun üstünde balon olarak gösterir; devrilmede yalnız ses
(üstte devrilme şeridi var). Replik değişirse ses dosyası da yeniden üretilmeli.

Konuşurken garsonun gövdesi hece ritminde hafifçe yaylanır (`TrayStage` →
`speaking`; çizim döngüsünü yeniden başlatmaz). Bardak tepsiye değdiği anda
hafif/ağır bardak sesi, devrilmede kırılma sesi çalar (`sounds.GLASS_LIGHT`,
`GLASS_HEAVY`, `TRAY_CRASH`; dosya `public/audio/sfx/`, yüklenemezse synth
karşılığı). Telefon, tepsi TV'de yere indiği anda ve kazanan takımda titrer
(`lib/haptics`).

Mekân oyun başlarken ayar penceresinde seçilir (`rooms.tray_scene`, son seçim
TV'de hatırlanır; `components/tray/trayScenes.ts`). TV, telefonlar ve genel
telefon lobisi aynı mekânı gösterir; garson mekânın ışığına hafif bir renk
süzgeciyle uyar. Telefon ekranları (`components/tray/TrayPhoneArt`) garsonu ve
tepsinin o anki hâlini gösterir.

Yeniden çizim (ham dosyalar depoda yok, `D:/Dev/tmp/son-bardak/`):

```bash
blender -b -P scripts/blender/tepsi_sahne.py -- <katman> katman 1920 64 <tepsi.glb> <mekan.jpg> <garson.glb>
bash scripts/blender/tepsi_paketle.sh <katman> <ham bardaklar> <mekânlar: cati|cay|tatli|otel.jpg>
```

Telefona 3B görsel inmez. Meshy hesabı premium (ücretli) planda: üretilenler ticari kullanıma uygun.
