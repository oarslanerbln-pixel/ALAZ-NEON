# Güvenlik modeli

Backend yok: istemci kodu herkese açıktır ve kurcalanabilir kabul edilir. Tek
gerçek sınır `firestore.rules`'tur. İstemciye gömülen bir anahtarla yapılan
şifreleme koruma sağlamaz; anahtar da sayfayla birlikte iner. Aktarımı TLS,
depolamayı Google'ın disk şifrelemesi zaten korur.

## Kanıtlanıp kapatılanlar (12.2026)

Her biri emülatörde önce başarıyla denendi, sonra teste çevrildi
(`test/firestore.rules.test.ts` → "sertleştirme").

| Açık | Etki | Önlem |
|---|---|---|
| Aynı kodla sahte oda | Misafirler saldırganın odasına düşer | `opened_at` sunucu saati; ilk açılan oda kazanır; kod ve sahip değişmez |
| Uydurma `created_at` | Quiz/Arena hız bonusu çalınır | Zamanı sunucu yazar; telefon saati sona atılır (`compareArrival`) |
| Başka odaya cevap | Yabancı odanın oyununa veri sokulur | Cevap yalnız oyuncunun odasına |
| Sınırsız cevap | TV donar, kota biter | Sabit zarf, 40 alan, 8.000 karakter |
| Bombada uzun metin / sahte hedef | TV'ye metin basılır, oyun kilitlenir | Tek kısa kelime, aynı odadan hedef |
| Kapalı odaya katılım | Çöp kayıt | Oda var ve açık olmalı |
| `Math.random` ile kod, zar, kura | Öngörülebilirlik | `lib/secureRandom` (Web Crypto) |
| Güvenlik başlığı yok | Çerçeveleme, yabancı betik | CSP ve diğer başlıklar (`firebase.json`) |

## Yeni oyun eklerken

1. Telefon yalnız `submitAnswer` (`lib/answerWrites`) ile yazar; oyuna özgü
   içerik `data` içinde düz metin/sayıdır. Kural değişmez.
2. Tur başına tek cevap gerekiyorsa `id` ver (NOVA örneği).
3. Doğru cevap, rol, gizli kart gibi bilgi `rooms/{id}/secret`'a yazılır; oda
   belgesi herkese açıktır.
4. Zar, kura, karıştırma host'ta ve `secureRandom` ile yapılır.
5. Süreyi telefona sorma. Telefonun bildirdiği süreye ödül bağlama.
6. Telefonun odaya yazması gerekiyorsa dur: önce dar bir kural ve saldırı testi.

`src/lib/__tests__/securityGuards.test.ts` 1, 4 ve 6'yı otomatik denetler. Yeni
bir dış servis eklenirse `firebase.json` içindeki CSP'ye adresi eklenir.

## Bilinen sınırlar

- **Sahte oyuncu kalabalığı:** anonim hesap ücretsiz; bir kişi betikle çok sayıda
  oyuncu açabilir. Kurallar bunu sayamaz. Çözüm Firebase App Check; Console'dan
  site anahtarı gerekir.
- **Oda ve oyuncu listesi okunabilir:** kodla arama bunu gerektiriyor. İçinde
  takma ad ve puan var, iletişim bilgisi yok.
- **Host hile yapabilir:** odayı açan cihaz tek yazardır. Ödülü bu yüzden yalnız
  personel hesabı yazar.
- **Yaşam boyu puan (`users`)** kişinin kendi cihazından yazılır; ödül bağlanmaz.
- **Geçiş:** kural metin tarihi hâlâ kabul eder (eski Arena telefonları). Bir
  yayın sonra yalnız sunucu damgasına indirilebilir.
