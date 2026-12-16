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
- Takımlar NOVA ile aynı (Ateş, Toprak, Hava, Su); gece ligi `teamPoints`.
- TV'deki yalpalama `toppleRisk` ile herkesin bildiği yükten hesaplanır,
  gizli sınırı ele vermez.

Denge ölçümü (40.000 oyun × 4 el, üç dikkatli rakibe karşı): hep hafif %1,
hep ağır %7, temkinli %3, dengeli %14 kazanıyor; dört takım aynı oynarsa
%25'er. Bir el yaklaşık 7 hamle.

## Akış

`tray_intro` → `tray_vote` → `tray_place` → … → `tray_topple` → sıradaki el ya
da `tray_finished`. TV: `pages/host/tray/`, telefon: `pages/player/tray/`.

## Görseller

| Parça | Kaynak |
|---|---|
| Garson ve iskeleti | Meshy (görsel 4, model 35, iskelet 5 kredi) |
| Tepsi | Meshy (görsel 8, model 35 kredi) |
| Lounge arka planı | Google Flow |
| Bardaklar, ışık, hareket, fizik | Blender, `scripts/blender/tepsi_sahne.py` |

Toplam 87 Meshy kredisi. Bardaklar Meshy'de üretilmez, çünkü cam saydam olmaz.
Hazır hareket alınmadı: eller kulplara bağlı, yalpalama tepsiyle oluşur.

TV sahnesi (`components/tray/TrayStage`) tek tuvalde birleşir:

- garson 17 eğimde çizildi (-8…8 derece), iki komşu kare harmanlanır;
- tepside 15 yer, her yer için hafif ve ağır bardak ayrı saydam görsel; tepsi
  gerçek hamlelerle dolar ve bardaklar aynı açıyla döner;
- devrilme tek video (`devril.mp4`); açılmazsa oyun yine ilerler.

Bilinen sınır: eğilen bardakta sıvı yüzeyi bardakla birlikte eğilir. Oyunda
eğim en çok 8 derece olduğu için göze batmaz.

Yeniden çizim (ham modeller depoda yok, `D:/Dev/tmp/son-bardak/`):

```bash
blender -b -P scripts/blender/tepsi_sahne.py -- <katman> katman 1920 64 <tepsi.glb> <mekan.jpg> <garson.glb>
blender -b -P scripts/blender/tepsi_sahne.py -- <devril> devril 1920 32 <tepsi.glb> <mekan.jpg> <garson.glb>
bash scripts/blender/tepsi_paketle.sh <katman> <devril>
```

Telefona 3B görsel inmez. Yayından önce Meshy lisansının ticari kullanıma
uygunluğu doğrulanmalı.
