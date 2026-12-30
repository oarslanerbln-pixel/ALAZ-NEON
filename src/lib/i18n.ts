/**
 * HENGAME ARENA — Internationalization (i18n) System
 * Supports: German (de), Turkish (tr), English (en)
 */

export type Locale = "tr" | "de" | "en";

const translations = {
  // ═══════════════════════════════════════════
  // LANDING PAGE
  // ═══════════════════════════════════════════
  "common.back": { tr: "ANA SAYFA", de: "STARTSEITE", en: "HOME" },
  // Dashboard'daki çıkış düğmesi odayı kapatıyor: "ana sayfa" demek yanıltıyordu.
  "common.endNight": { tr: "GECEYİ BİTİR", de: "NACHT BEENDEN", en: "END NIGHT" },
  "common.returnToLobby": { tr: "LOBİYE DÖN", de: "ZUR LOBBY", en: "LOBBY" },
  "common.confirmReturnLobby": { tr: "Mevcut oyunu bitirip lobiye dönmek istiyor musunuz?", de: "Möchtest du das aktuelle Spiel beenden und zur Lobby zurückkehren?", en: "Do you want to end the game and return to lobby?" },
  "common.confirmExitHome": {
    tr: "Ana sayfaya dönülsün mü? Oda açık kalır, misafirler düşmez; ana sayfadaki \"Son odaya devam\" ile aynı koda geri dönebilirsiniz.",
    de: "Zur Startseite wechseln? Der Raum bleibt offen und die Gäste bleiben verbunden; mit \"Letzten Raum fortsetzen\" kommst du zum selben Code zurück.",
    en: "Go to the home screen? The room stays open and guests stay connected; use \"Resume last room\" to get back to the same code.",
  },
  "landing.resumeRoom": {
    tr: (code: string) => `SON ODAYA DEVAM · ${code}`,
    de: (code: string) => `LETZTEN RAUM FORTSETZEN · ${code}`,
    en: (code: string) => `RESUME LAST ROOM · ${code}`,
  },
  "landing.resumeRoomHint": {
    tr: "Misafirler QR'ı yeniden okutmak zorunda kalmaz",
    de: "Gäste müssen den QR-Code nicht erneut scannen",
    en: "Guests don't need to scan the QR code again",
  },
  "common.confirmEndNight": {
    tr: "Geceyi bitirip odayı kapatmak istediğinizden emin misiniz? Misafirler oyundan çıkarılacak.",
    de: "Möchtest du den Abend beenden und den Raum schließen? Die Gäste werden aus dem Spiel entfernt.",
    en: "End the night and close the room? Guests will be removed from the game.",
  },
  "common.leaveGame": { tr: "AYRIL", de: "VERLASSEN", en: "LEAVE" },
  "common.confirmLeaveGame": { tr: "Oyundan ayrılmak istediğinizden emin misiniz?", de: "Bist du sicher, dass du das Spiel verlassen möchtest?", en: "Are you sure you want to leave the game?" },
  "common.cancel": { tr: "İPTAL", de: "ABBRECHEN", en: "CANCEL" },
  "common.offline": { tr: "BAĞLANTI KOPTU, YENİDEN BAĞLANILIYOR...", de: "VERBINDUNG VERLOREN, VERBINDE NEU...", en: "CONNECTION LOST, RECONNECTING..." },
  "landing.hostLabel": { tr: "Yayıncı / Kurucu", de: "Moderator / Gastgeber", en: "Broadcaster / Host" },
  "join.hostOffline": { tr: "HOST ÇEVRİMDIŞI", de: "HOST OFFLINE", en: "HOST OFFLINE" },
  "join.title": { tr: "SAVAŞA KATIL", de: "TRITT DEM KAMPF BEI", en: "JOIN THE BATTLE" },
  "join.subtitle": { tr: "BEYİN HÜCRELERİNİ HAZIRLA", de: "BEREITE DEINE GEHIRNZELLEN VOR", en: "PREPARE YOUR BRAIN CELLS" },
  "landing.hostTitle": { tr: "Oda Kur", de: "Raum Erstellen", en: "Create Room" },
  "landing.hostDesc": {
    tr: "TV ekranında ateş yak, arkadaşlarını davet et!",
    de: "Starte das Spiel auf dem TV und lade deine Freunde ein!",
    en: "Light the fire on the TV screen, invite your friends!",
  },
  "landing.playerLabel": { tr: "Oyuncu / Misafir", de: "Spieler / Gast", en: "Player / Guest" },
  "landing.playerTitle": { tr: "Katıl", de: "Beitreten", en: "Join" },
  "landing.playerDesc": {
    tr: "Telefonunla oyuna gir, zihninin ateşini göster!",
    de: "Tritt mit deinem Handy bei und zeig was du drauf hast!",
    en: "Jump in with your phone, show off your mind!",
  },
  "landing.subtitle": {
    tr: "Ready for the ultimate mythical challenge?",
    de: "Bereit für die ultimative Herausforderung?",
    en: "Ready for the ultimate mythical challenge?",
  },
  "attract.scanToJoin": { tr: "QR KODU OKUT", de: "QR-CODE SCANNEN", en: "SCAN QR CODE" },

  // ═══════════════════════════════════════════
  // HOST SETUP
  // ═══════════════════════════════════════════
  "setup.title": { tr: "OTURUM AYARLARI", de: "SITZUNGSEINSTELLUNGEN", en: "SESSION SETTINGS" },
  "setup.subtitle": {
    tr: "Tüm oyunlar için geçerli varsayılan süreyi ve tur sayısını belirle.",
    de: "Lege die Standardzeit und Rundenanzahl für alle Spiele fest.",
    en: "Set the default time and round count for all games.",
  },
  "setup.premiumMode": { tr: "Premium Mode", de: "Premium Modus", en: "Premium Mode" },
  "setup.timerLabel": { tr: "Süre / Tempo", de: "Zeit / Tempo", en: "Time / Pace" },
  "setup.timerAriaLabel": {
    tr: "Süre veya Tempo Seçimi",
    de: "Zeit- oder Tempo-Auswahl",
    en: "Time or Pace Selection",
  },
  "setup.timer30": {
    tr: "30 Saniye (Ateş Hattı)",
    de: "30 Sekunden (Feuerlinie)",
    en: "30 Seconds (Firing Line)",
  },
  "setup.timer45": {
    tr: "45 Saniye (Yüksek Tempo)",
    de: "45 Sekunden (Hohes Tempo)",
    en: "45 Seconds (High Pace)",
  },
  "setup.timer60": { tr: "60 Saniye (Standart)", de: "60 Sekunden (Standard)", en: "60 Seconds (Standard)" },
  "setup.timer90": { tr: "90 Saniye (Zor Mod)", de: "90 Sekunden (Schwer)", en: "90 Seconds (Hard Mode)" },
  "setup.roundsLabel": { tr: "Tur Sayısı", de: "Rundenzahl", en: "Round Count" },
  "setup.roundsCalc": {
    tr: (r: string, t: string, total: number) =>
      `${r} tur × ${t}sn = maks ${total}sn oyun`,
    de: (r: string, t: string, total: number) =>
      `${r} Runden × ${t}s = max ${total}s Spiel`,
    en: (r: string, t: string, total: number) =>
      `${r} rounds × ${t}s = max ${total}s game`,
  },
  "setup.gameModeLabel": { tr: "Oyun Modu", de: "Spielmodus", en: "Game Mode" },
  "setup.individual": { tr: "BİREYSEL", de: "EINZELSPIELER", en: "SOLO" },
  "setup.team": { tr: "TAKIM MODU", de: "TEAM-MODUS", en: "TEAM MODE" },
  "setup.individualDesc": {
    tr: "Herkes kendi için yarışır.",
    de: "Jeder spielt für sich.",
    en: "Everyone competes for themselves.",
  },
  "setup.teamDesc": {
    tr: "Masalar arası kıyasıya rekabet!",
    de: "Tisch gegen Tisch Wettkampf!",
    en: "Table vs. table showdown!",
  },
  "setup.languageLabel": { tr: "Dil Seçimi", de: "Sprachauswahl", en: "Language" },
  "setup.languageTR": { tr: "Türkçe", de: "Türkisch", en: "Turkish" },
  "setup.languageDE": { tr: "Almanca (Deutsch)", de: "Deutsch", en: "German (Deutsch)" },
  "setup.presetLabel": { tr: "Hızlı Preset", de: "Schnell-Vorlagen", en: "Quick Preset" },
  "setup.categoriesLabel": {
    tr: "Kategoriler (Virgülle Ayır)",
    de: "Kategorien (mit Komma trennen)",
    en: "Categories (Comma-Separated)",
  },
  "setup.categoriesPlaceholder": {
    tr: "Şehir, Ülke, İsim...",
    de: "Stadt, Land, Name...",
    en: "City, Country, Name...",
  },
  "setup.categoriesHint": {
    tr: "* 4-6 kategori en iyi oyun deneyimini sağlar.",
    de: "* 4-6 Kategorien bieten die beste Spielerfahrung.",
    en: "* 4-6 categories give the best game experience.",
  },
  "setup.startButton": {
    tr: (r: string) => `LOBİYİ AÇ (${r} TUR) →`,
    de: (r: string) => `LOBBY STARTEN (${r} RUNDEN) →`,
    en: (r: string) => `OPEN LOBBY (${r} ROUNDS) →`,
  },
  "setup.starting": { tr: "BAŞLATILIYOR...", de: "WIRD GESTARTET...", en: "STARTING..." },
  "setup.startNight": { tr: "GECEYİ BAŞLAT →", de: "SITZUNG STARTEN →", en: "START NIGHT →" },
  "setup.scoringTitle": { tr: "Puanlama", de: "Punktevergabe", en: "Scoring" },
  "setup.scoreUnique": { tr: "Benzersiz cevap", de: "Einzigartige Antwort", en: "Unique answer" },
  "setup.scoreShared": { tr: "Paylaşılan cevap", de: "Geteilte Antwort", en: "Shared answer" },
  "setup.scoreEarly": {
    tr: "Erken teslim bonusu",
    de: "Frühzeitiger Abgabe-Bonus",
    en: "Early submit bonus",
  },
  "setup.errorNoCategory": {
    tr: "Lütfen en az bir kategori girin.",
    de: "Bitte geben Sie mindestens eine Kategorie ein.",
    en: "Please enter at least one category.",
  },
  "setup.errorCreate": {
    tr: "Oda oluşturulurken bir hata oluştu: ",
    de: "Fehler beim Erstellen des Raums: ",
    en: "An error occurred while creating the room: ",
  },
  "setup.errorFirebase": {
    tr: "⚠️ Firebase bağlantı hatası! Proje erişilemez durumda. .env.local dosyasındaki VITE_FIREBASE_API_KEY değerini kontrol edin.",
    de: "⚠️ Firebase Verbindungsfehler! Projekt nicht erreichbar. Überprüfen Sie VITE_FIREBASE_API_KEY in .env.local.",
    en: "⚠️ Firebase connection error! The project is unreachable. Check the VITE_FIREBASE_API_KEY value in your .env.local file.",
  },

  // ═══════════════════════════════════════════
  // HOST LOBBY
  // ═══════════════════════════════════════════
  "lobby.title": { tr: "ATEŞ YAKILDI!", de: "DAS FEUER BRENNT!", en: "THE FIRE IS LIT!" },
  "lobby.subtitle": {
    tr: (rounds: number) =>
      `Oyun başlıyor. Bu heyecan verici meydan okuma ${rounds} tur sürecek.`,
    de: (rounds: number) =>
      `Das Spiel beginnt. Diese Herausforderung dauert ${rounds} Runden.`,
    en: (rounds: number) =>
      `The game is starting. This exciting challenge will last ${rounds} rounds.`,
  },
  "lobby.nightTitle": { tr: "Gecenin sıralaması", de: "Rangliste des Abends", en: "Tonight's standings" },
  "lobby.nightRank": {
    tr: (r: number, n: number) => `${r}. / ${n}`,
    de: (r: number, n: number) => `Platz ${r} / ${n}`,
    en: (r: number, n: number) => `#${r} of ${n}`,
  },
  "lobby.nightPoints": {
    tr: (n: number) => `${n} gece puanı`,
    de: (n: number) => `${n} Nachtpunkte`,
    en: (n: number) => `${n} night points`,
  },
  "lobby.roomCode": { tr: "ODA GİRİŞ KODU", de: "RAUM-CODE", en: "ROOM CODE" },
  "lobby.connect": { tr: "BAĞLAN", de: "VERBINDEN", en: "CONNECT" },
  "lobby.categories": { tr: "KATEGORİLER", de: "KATEGORIEN", en: "CATEGORIES" },
  "lobby.active": { tr: "AKTİF", de: "AKTIV", en: "ACTIVE" },
  "lobby.noCategories": {
    tr: "Kategori seçilmedi...",
    de: "Keine Kategorien gewählt...",
    en: "No categories selected...",
  },
  "lobby.newCategory": { tr: "Yeni Kategori...", de: "Neue Kategorie...", en: "New Category..." },
  "lobby.teamReady": { tr: "Takım Kayıtlı", de: "Teams Bereit", en: "Team Registered" },
  "lobby.playerReady": { tr: "Savaşçı Hazır", de: "Krieger Bereit", en: "Warrior Ready" },
  "lobby.startGame": { tr: "OYUNU BAŞLAT →", de: "SPIEL STARTEN →", en: "START GAME →" },
  "lobby.noCategory": { tr: "Kategori Eksik!", de: "Kategorien Fehlen!", en: "Missing Category!" },
  "lobby.readyTitle": { tr: "Hazırsın!", de: "Du bist dabei!", en: "You're in!" },
  "lobby.readyBody": {
    tr: "Oyun TV'de başlayınca bu ekran kumandana dönüşecek.",
    de: "Sobald das Spiel auf dem TV startet, wird dieser Bildschirm zu deinem Controller.",
    en: "When the game starts on the TV, this screen becomes your controller.",
  },
  "lobby.networkConnected": { tr: "> AĞA_BAĞLANILDI", de: "> NETZWERK_VERBUNDEN", en: "> NETWORK_CONNECTED" },
  "lobby.waitingSystems": {
    tr: "Diğer sistemler bekleniyor. Veri akışı başlamak üzere...",
    de: "Warte auf andere Systeme. Datenfluss beginnt in Kürze...",
    en: "Waiting for other systems. Data flow starting shortly...",
  },

  // ═══════════════════════════════════════════
  // HOST PLAYING
  // ═══════════════════════════════════════════
  "playing.seconds": { tr: "Saniye", de: "Sekunden", en: "Seconds" },
  "playing.category": { tr: "KATEGORİ", de: "KATEGORIE", en: "CATEGORY" },
  "playing.answered": {
    tr: "Oyuncu Cevapladı",
    de: "Spieler haben geantwortet",
    en: "Players Answered",
  },

  // ═══════════════════════════════════════════
  // HOST REVIEW
  // ═══════════════════════════════════════════
  "review.cognitiveAccuracy": {
    tr: "Bilişsel Doğruluk",
    de: "Kognitive Genauigkeit",
    en: "Cognitive Accuracy",
  },
  "review.groupAverage": { tr: "Grup Ortalaması", de: "Gruppendurchschnitt", en: "Group Average" },
  "review.originalityDensity": {
    tr: "Özgünlük Yoğunluğu",
    de: "Originalitätsdichte",
    en: "Originality Density",
  },
  "review.uniquePerPlayer": {
    tr: "Unik Cevap / Oyuncu",
    de: "Einzigartige Antwort / Spieler",
    en: "Unique Answer / Player",
  },
  "review.mentalPerformance": {
    tr: "Zihinsel Performans",
    de: "Mentale Leistung",
    en: "Mental Performance",
  },
  "review.analyzing": {
    tr: "PUANLAR ANALİZ EDİLİYOR",
    de: "PUNKTE WERDEN ANALYSIERT",
    en: "ANALYZING SCORES",
  },
  "review.measuring": {
    tr: "Zihinlerin ateşi ölçülüyor...",
    de: "Das Feuer der Geister wird gemessen...",
    en: "Measuring the fire of minds...",
  },
  "review.roundSummary": {
    tr: (r: number) => `TUR ${r} ÖZETİ`,
    de: (r: number) => `RUNDE ${r} ZUSAMMENFASSUNG`,
    en: (r: number) => `ROUND ${r} SUMMARY`,
  },
  "review.systemAnalyzed": {
    tr: "Sistem Puanları Analiz Etti",
    de: "Das System hat die Punkte analysiert",
    en: "The System Has Analyzed the Scores",
  },
  "review.teamRanking": { tr: "Takım Sıralaması", de: "Team-Rangliste", en: "Team Ranking" },
  "review.overallRanking": { tr: "Genel Sıralama", de: "Gesamt-Rangliste", en: "Overall Ranking" },
  "review.thisRound": {
    tr: (p: number) => `Bu Tur: +${p} Puan`,
    de: (p: number) => `Diese Runde: +${p} Punkte`,
    en: (p: number) => `This Round: +${p} Points`,
  },
  "review.rank": {
    tr: (r: number) => `SIRA #${r}`,
    de: (r: number) => `RANG #${r}`,
    en: (r: number) => `RANK #${r}`,
  },
  "review.categoryAnalysis": {
    tr: "Kategori Analizi",
    de: "Kategorie-Analyse",
    en: "Category Analysis",
  },
  "review.approve": { tr: "ONAYLA", de: "BESTÄTIGEN", en: "APPROVE" },
  "review.reject": { tr: "REDDET", de: "ABLEHNEN", en: "REJECT" },
  "review.empty": { tr: "BOŞ", de: "LEER", en: "EMPTY" },
  "review.points": {
    tr: (p: number) => `+${p} Puan`,
    de: (p: number) => `+${p} Punkte`,
    en: (p: number) => `+${p} Points`,
  },
  "review.uniqueBonus": { tr: "(Benzersiz)", de: "(Einzigartig)", en: "(Unique)" },
  "review.hostRejected": { tr: "HOST REDDETTİ", de: "VOM HOST ABGELEHNT", en: "REJECTED BY HOST" },
  "review.invalidLetter": { tr: "GEÇERSİZ HARF", de: "UNGÜLTIGER BUCHSTABE", en: "INVALID LETTER" },
  "review.speedBonusTitle": {
    tr: "GÜMÜŞ FİŞEK YOLCUSU (HIZ BONUSU)",
    de: "SILBERKUGEL (GESCHWINDIGKEITSBONUS)",
    en: "SILVER BULLET RIDER (SPEED BONUS)",
  },
  "review.speedBonusDesc": {
    tr: (n: string) => `${n} önce ateşledi!`,
    de: (n: string) => `${n} hat zuerst gefeuert!`,
    en: (n: string) => `${n} fired first!`,
  },
  "review.seeResults": { tr: "SONUÇLARI GÖR →", de: "ERGEBNISSE ANSEHEN →", en: "SEE RESULTS →" },
  "review.nextRound": { tr: "SONRAKİ TURA GEÇ →", de: "NÄCHSTE RUNDE →", en: "NEXT ROUND →" },
  "review.persona.sprinter": { tr: "Hızlı Çita", de: "Sprinter", en: "Fast Cheetah" },
  "review.persona.innovator": { tr: "İnovatör", de: "Innovator", en: "Innovator" },
  "review.persona.sniper": { tr: "Keskin Nişancı", de: "Scharfschütze", en: "Sharpshooter" },
  "review.persona.strategist": { tr: "Stratejist", de: "Stratege", en: "Strategist" },
  "review.persona.ghost": { tr: "Gölge", de: "Schatten", en: "Shadow" },
  "review.silverBullet": { tr: "Gümüş Fişek", de: "Silberkugel", en: "Silver Bullet" },

  // ═══════════════════════════════════════════
  // PODIUM
  // ═══════════════════════════════════════════
  "finale.title": { tr: "Gecenin Şampiyonu", de: "Champion des Abends", en: "Champion of the Night" },
  "finale.open": { tr: "Gecenin finali", de: "Finale des Abends", en: "Night finale" },
  "finale.points": {
    tr: (n: number) => `${n} gece puanı`,
    de: (n: number) => `${n} Nachtpunkte`,
    en: (n: number) => `${n} night points`,
  },
  "finale.empty": { tr: "Bu gece henüz puan dağıtılmadı.", de: "Heute Abend wurden noch keine Punkte vergeben.", en: "No points awarded tonight yet." },
  "finale.back": { tr: "Geri dön", de: "Zurück", en: "Back" },
  "finale.endNight": { tr: "Geceyi bitir", de: "Abend beenden", en: "End the night" },
  "podium.nightPoints": {
    tr: (n: number) => `+${n} gece puanı`,
    de: (n: number) => `+${n} Nachtpunkte`,
    en: (n: number) => `+${n} night points`,
  },
  "podium.title": { tr: "ŞAMPİYONLAR", de: "CHAMPIONS", en: "CHAMPIONS" },
  "podium.awardsTitle": { tr: "OYUNUN EN'LERİ", de: "DIE BESTEN DES SPIELS", en: "BEST OF THE GAME" },
  "podium.creativeTitle": { tr: "MİTİK YARATICI", de: "MYTHISCHER KREATIVER", en: "MYTHIC CREATOR" },
  "podium.creativeDesc": {
    tr: "En Yenilikçi Karakter",
    de: "Innovativster Charakter",
    en: "Most Innovative Character",
  },
  "podium.creativeCount": {
    tr: "Benzersiz Cevap",
    de: "Einzigartige Antworten",
    en: "Unique Answers",
  },
  "podium.creativeNone": {
    tr: "Herkes kopyacıydı!",
    de: "Alle haben abgeschrieben!",
    en: "Everyone was a copycat!",
  },
  "podium.speedTitle": { tr: "ATEŞİN OĞLU", de: "SOHN DES FEUERS", en: "SON OF FIRE" },
  "podium.speedDesc": { tr: "Fırtına Gemi Kaptanı", de: "Sturmkapitän", en: "Storm Ship Captain" },
  "podium.speedCount": { tr: "Hız Bonusu", de: "Geschwindigkeitsbonus", en: "Speed Bonus" },
  "podium.speedNone": {
    tr: "Kimse acele etmedi.",
    de: "Niemand hat sich beeilt.",
    en: "Nobody rushed.",
  },
  "podium.ghostTitle": { tr: "LOBİ HAYALETİ", de: "LOBBY-GEIST", en: "LOBBY GHOST" },
  "podium.ghostDesc": {
    tr: "Boş Kağıt Uzmanı",
    de: "Experte für leere Blätter",
    en: "Blank Paper Expert",
  },
  "podium.ghostCount": { tr: "Boş Cevap", de: "Leere Antworten", en: "Blank Answers" },
  "podium.ghostNone": { tr: "Kağıtlar ful dolu!", de: "Alle Blätter voll!", en: "Every sheet was full!" },
  "podium.newGame": { tr: "Yeni Oyun Başlat", de: "Neues Spiel starten", en: "Start New Game" },

  // ═══════════════════════════════════════════
  "standings.pointsThisRound": { tr: "Bu Tur", de: "Diese Runde", en: "This Round" },

  // STANDINGS (Mid-game Leaderboard)
  // ═══════════════════════════════════════════
  "standings.title": { tr: "GÜNCEL PUAN DURUMU", de: "AKTUELLE PLATZIERUNG", en: "CURRENT STANDINGS" },
  "standings.nextRound": { tr: "SONRAKİ TUR", de: "NÄCHSTE RUNDE", en: "NEXT ROUND" },
  "standings.finishGame": { tr: "OYUNU BİTİR", de: "SPIEL BEENDEN", en: "FINISH GAME" },
  "standings.playerTitle": { tr: "PUAN DURUMU EKRANDA", de: "PUNKTESTAND AUF DEM BILDSCHIRM", en: "STANDINGS ON SCREEN" },
  "standings.playerDesc": {
    tr: "Liderlik tablosu için ana ekrana (TV) bak. Sonraki raunt birazdan başlayacak.",
    de: "Schau auf den Hauptbildschirm für die Rangliste. Die nächste Runde beginnt bald.",
    en: "Check the main screen (TV) for the leaderboard. The next round starts shortly.",
  },

  // ═══════════════════════════════════════════
  // AUTH & LEADERBOARD
  // ═══════════════════════════════════════════
  "auth.login": { tr: "Giriş Yap", de: "Anmelden", en: "Log In" },
  "auth.email": { tr: "E-posta", de: "E-Mail", en: "Email" },
  "auth.password": { tr: "Şifre", de: "Passwort", en: "Password" },
  "auth.welcomeBack": {
    tr: "Hoş Geldin, Savaşçı",
    de: "Willkommen zurück, Krieger",
    en: "Welcome Back, Warrior",
  },
  "auth.joinLeague": {
    tr: "Efsaneler Ligine Katıl",
    de: "Tritt der Legenden-Liga bei",
    en: "Join the Legends League",
  },
  // ═══════════════════════════════════════════
  // GİRİŞ SAYFASI DÖNÜŞÜ & PODYUM
  // ═══════════════════════════════════════════
  "leaderboard.back": { tr: "ANA SAYFAYA DÖN", de: "ZUR STARTSEITE", en: "BACK TO HOME" },
  "podium.individual": { tr: "Bireysel", de: "Einzelspieler", en: "Solo" },

  // ═══════════════════════════════════════════
  // PLAYER JOIN
  // ═══════════════════════════════════════════
  "join.roomCode": { tr: "Oda Kodu", de: "Raum-Code", en: "Room Code" },
  "join.roomPlaceholder": { tr: "ÖRN: 4X9B", de: "z.B.: 4X9B", en: "E.G.: 4X9B" },
  "join.nickname": { tr: "Nickname", de: "Nickname", en: "Nickname" },
  "join.nicknamePlaceholder": { tr: "Efsane Oyuncu", de: "Legendärer Spieler", en: "Legendary Player" },
  "join.nicknamePlaceholderShort": { tr: "SAVAŞÇI", de: "KRIEGER", en: "WARRIOR" },
  "join.teamLabel": { tr: "Masa No / Takım Adı", de: "Tisch Nr. / Teamname", en: "Table No. / Team Name" },
  "join.teamPlaceholder": {
    tr: "Masa 5 / Mavi Takım",
    de: "Tisch 5 / Blaues Team",
    en: "Table 5 / Blue Team",
  },
  "join.teamPlaceholderShort": { tr: "TAKIM ADI", de: "TEAMNAME", en: "TEAM NAME" },
  "join.terminalHeader": { tr: "HENGAME_SYS // TERMİNAL_v2.1", de: "HENGAME_SYS // TERMINAL_v2.1", en: "HENGAME_SYS // TERMINAL_v2.1" },
  "join.terminalFooter": { tr: "HENGAME ARENA // NO SYSTEM IS SAFE", de: "HENGAME ARENA // KEIN SYSTEM IST SICHER", en: "HENGAME ARENA // NO SYSTEM IS SAFE" },
  "join.connecting": {
    tr: "BAĞLANILIYOR...",
    de: "VERBINDUNG WIRD HERGESTELLT...",
    en: "CONNECTING...",
  },
  "join.welcomeBack": {
    tr: (name: string) => `TEKRAR HOŞ GELDİN, ${name}`,
    de: (name: string) => `WILLKOMMEN ZURÜCK, ${name}`,
    en: (name: string) => `WELCOME BACK, ${name}`,
  },
  "join.resuming": {
    tr: "Puanınla kaldığın yerden devam ediyorsun...",
    de: "Du machst mit deinen Punkten weiter...",
    en: "Picking up where you left off, points included...",
  },
  "join.submit": { tr: "SAVAŞA KATIL", de: "AM KAMPF TEILNEHMEN", en: "JOIN THE BATTLE" },
  "join.errorNoRoom": {
    tr: "Oda bulunamadı. Lütfen TV ekranındaki kodu kontrol edin.",
    de: "Raum nicht gefunden. Bitte den Code auf dem TV-Bildschirm überprüfen.",
    en: "Room not found. Please check the code on the TV screen.",
  },
  "join.errorStarted": {
    tr: "Bu odaya şu an giriş yapılamaz (Oyun çoktan başlamış).",
    de: "Dieser Raum ist nicht mehr betretbar (Spiel hat bereits begonnen).",
    en: "This room can't be joined right now (the game has already started).",
  },
  "join.errorPlayer": {
    tr: "Oyuncu kaydı oluşturulamadı: ",
    de: "Spielerregistrierung fehlgeschlagen: ",
    en: "Could not create player profile: ",
  },
  "join.errorGeneral": {
    tr: "Beklenmeyen bir hata oluştu.",
    de: "Ein unerwarteter Fehler ist aufgetreten.",
    en: "An unexpected error occurred.",
  },
  "join.errorNickname": {
    tr: "Bu takma ad kullanılamaz. Lütfen başka bir ad seçin.",
    de: "Dieser Spitzname ist nicht zulässig. Bitte einen anderen wählen.",
    en: "This nickname isn't allowed. Please choose another one.",
  },

  // ═══════════════════════════════════════════
  // PLAYER GAME
  // ═══════════════════════════════════════════
  "game.roomClosed": { tr: "ODA KAPALI", de: "RAUM GESCHLOSSEN", en: "ROOM CLOSED" },
  "game.roomClosedDesc": {
    tr: "Bu oyun odası host tarafından kapatıldı.",
    de: "Dieser Raum wurde vom Moderator geschlossen.",
    en: "This game room was closed by the host.",
  },
  "game.backHome": { tr: "ANA SAYFAYA DÖN", de: "ZURÜCK ZUR STARTSEITE", en: "BACK TO HOME" },
  "game.player": { tr: "Oyuncu", de: "Spieler", en: "Player" },
  "game.submitting": { tr: "GÖNDERİLİYOR...", de: "WIRD GESENDET...", en: "SENDING..." },
  "game.submitEarly": {
    tr: "BİTİRDİM! (ERKEN BONUSU)",
    de: "FERTIG! (FRÜHBONUS)",
    en: "DONE! (EARLY BONUS)",
  },
  "game.earlyHint": {
    tr: "NE KADAR ERKEN, O KADAR PUAN!",
    de: "JE SCHNELLER, DESTO MEHR PUNKTE!",
    en: "THE EARLIER, THE MORE POINTS!",
  },
  "game.submitError": {
    tr: "Cevaplar gönderilemedi. Lütfen tekrar deneyin.",
    de: "Antworten konnten nicht gesendet werden. Bitte erneut versuchen.",
    en: "Could not submit answers. Please try again.",
  },

  // ═══════════════════════════════════════════
  // CATEGORY PRESETS (German defaults)
  // ═══════════════════════════════════════════
  "categories.default": {
    tr: "Şehir, Ülke, İsim, Eşya, Hayvan",
    de: "Stadt, Land, Name, Gegenstand, Tier",
    en: "City, Country, Name, Object, Animal",
  },

  // ═══════════════════════════════════════════
  // COMMON / SHELL
  // ═══════════════════════════════════════════
  "common.loading": { tr: "YÜKLENİYOR...", de: "WIRD GELADEN...", en: "LOADING..." },

  // ═══════════════════════════════════════════
  // ROOM STATUS (siyah ekran yerine oda yükleme/hata durumları)
  // ═══════════════════════════════════════════
  "roomStatus.loadingTitle": { tr: "ODA YÜKLENİYOR", de: "RAUM WIRD GELADEN", en: "LOADING ROOM" },
  "roomStatus.loadingBody": {
    tr: "Firestore bağlantısı kuruluyor...",
    de: "Firestore-Verbindung wird aufgebaut...",
    en: "Establishing Firestore connection...",
  },
  "roomStatus.notfoundTitle": { tr: "ODA BULUNAMADI", de: "RAUM NICHT GEFUNDEN", en: "ROOM NOT FOUND" },
  "roomStatus.notfoundBody": {
    tr: "Bu oda silinmiş olabilir ya da adres hatalı. Yeni bir oda açman gerekiyor.",
    de: "Dieser Raum wurde eventuell gelöscht oder die Adresse ist falsch. Erstelle einen neuen Raum.",
    en: "This room may have been deleted, or the link is wrong. You'll need to open a new room.",
  },
  "roomStatus.errorTitle": { tr: "BAĞLANTI HATASI", de: "VERBINDUNGSFEHLER", en: "CONNECTION ERROR" },
  "roomStatus.errorBody": {
    tr: "Firestore'a erişilemedi. Güvenlik kuralları, internet bağlantısı veya kota sınırını kontrol et.",
    de: "Firestore konnte nicht erreicht werden. Prüfe Sicherheitsregeln, Internetverbindung oder Kontingent.",
    en: "Couldn't reach Firestore. Check the security rules, your internet connection, or the quota limit.",
  },
  "roomStatus.newRoom": { tr: "Yeni Oda Aç", de: "Neuen Raum erstellen", en: "Open New Room" },
  "roomStatus.retry": { tr: "Tekrar Dene", de: "Erneut versuchen", en: "Retry" },
  // Misafir telefonu için aynı durumlar — host metinleri (Firestore, kurallar,
  // "yeni oda aç") misafire bir şey ifade etmiyor.
  "roomStatus.playerLoadingBody": {
    tr: "Oyuna bağlanılıyor...",
    de: "Verbindung zum Spiel wird hergestellt...",
    en: "Connecting to the game...",
  },
  "roomStatus.playerNotfoundBody": {
    tr: "Bu oda artık yok ya da bağlantı eski. Masadaki QR kodu yeniden okut.",
    de: "Diesen Raum gibt es nicht mehr oder der Link ist veraltet. Scanne den QR-Code am Tisch erneut.",
    en: "This room no longer exists or the link is outdated. Scan the QR code at your table again.",
  },
  "roomStatus.playerErrorBody": {
    tr: "Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.",
    de: "Keine Verbindung möglich. Prüfe dein Internet und versuche es erneut.",
    en: "Couldn't connect. Check your internet and try again.",
  },
  "roomStatus.playerMissingTitle": { tr: "KAYDIN BULUNAMADI", de: "SPIELER NICHT GEFUNDEN", en: "PLAYER NOT FOUND" },
  "roomStatus.playerMissingBody": {
    tr: "Bu odadaki oyuncu kaydına ulaşılamadı. Aynı kodla yeniden katılabilirsin.",
    de: "Dein Spielerprofil in diesem Raum wurde nicht gefunden. Du kannst mit demselben Code erneut beitreten.",
    en: "We couldn't find your player entry in this room. You can rejoin with the same code.",
  },
  "roomStatus.joinRoom": { tr: "Odaya Katıl", de: "Raum beitreten", en: "Join Room" },

  // ═══════════════════════════════════════════
  // MISC CHROME (XP bar, emoji toolbar, hold button, player header)
  // ═══════════════════════════════════════════
  "xpBar.roundProgress": { tr: "TUR İLERLEMESİ", de: "RUNDENFORTSCHRITT", en: "ROUND PROGRESS" },
  "playerHeader.critical": { tr: "⚡ KRİTİK", de: "⚡ KRITISCH", en: "⚡ CRITICAL" },
  "playerHeader.active": { tr: "◉ AKTİF", de: "◉ AKTIV", en: "◉ ACTIVE" },
  "playerHeader.points": { tr: "PUAN", de: "PUNKTE", en: "POINTS" },
  "playerHeader.round": { tr: "TUR", de: "RUNDE", en: "ROUND" },
  "playerHeader.letter": { tr: "HARF", de: "BUCHSTABE", en: "LETTER" },
  // Ses düğmesi ikon-only: ekran okuyucu için erişilebilir ada ihtiyacı var.
  // Etiket eylemi anlatıyor ("sesi aç"), durumu değil — düğmeye basınca ne
  // olacağını söylemek, o anki durumu okumaktan daha yararlı.
  "common.soundOn": { tr: "Sesi aç", de: "Ton einschalten", en: "Turn sound on" },
  "common.soundOff": { tr: "Sesi kapat", de: "Ton ausschalten", en: "Turn sound off" },
  // Dil seçicinin düğmeleri kendi dillerinde ("Deutsch", "Türkçe"),
  // yani gruba gelen ekran okuyucu bunların ne olduğunu ancak grup
  // adından anlıyor.
  "common.languageSwitcher": { tr: "Arayüz dili", de: "Anzeigesprache", en: "Interface language" },
  "playerHeader.submittingAnswers": {
    tr: "Cevaplar Gönderiliyor...",
    de: "Antworten werden gesendet...",
    en: "Sending answers...",
  },

  // ═══════════════════════════════════════════
  // SHAREABLE RECAP CARD (paylaşılabilir gece özeti)
  // ═══════════════════════════════════════════
  "recap.title": { tr: "GECENİN ENLERİ", de: "HIGHLIGHTS DES ABENDS", en: "BEST OF THE NIGHT" },
  "recap.aiVerdict": { tr: "Jules AI Kararı", de: "Jules-KI-Urteil", en: "Jules AI Verdict" },
  "recap.joinCta": { tr: "Sen de katıl!", de: "Mach auch mit!", en: "Join in too!" },

  // ═══════════════════════════════════════════
  // PLAYER PROFILE CARD
  // ═══════════════════════════════════════════
  "profile.idCard": { tr: "HENGAME ID CARD", de: "HENGAME AUSWEIS", en: "HENGAME ID CARD" },
  "profile.totalScore": { tr: "Toplam Puan", de: "Gesamtpunktzahl", en: "Total Score" },
  "profile.logout": { tr: "ÇIKIŞ YAP", de: "ABMELDEN", en: "LOG OUT" },
  "profile.tier.BRONZE": { tr: "BRONZ LİG", de: "BRONZE-LIGA", en: "BRONZE LEAGUE" },
  "profile.tier.SILVER": { tr: "GÜMÜŞ LİG", de: "SILBER-LIGA", en: "SILVER LEAGUE" },
  "profile.tier.GOLD": { tr: "ALTIN LİG", de: "GOLD-LIGA", en: "GOLD LEAGUE" },
  "profile.tier.PLATINUM": { tr: "PLATİN LİG", de: "PLATIN-LIGA", en: "PLATINUM LEAGUE" },
  "profile.tier.NEON": { tr: "NEON LİG", de: "NEON-LIGA", en: "NEON LEAGUE" },
  "profile.tier.LEGEND": { tr: "EFSANE LİG", de: "LEGENDEN-LIGA", en: "LEGEND LEAGUE" },

  // ═══════════════════════════════════════════
  // REWARDS
  // ═══════════════════════════════════════════
  "rewards.none": {
    tr: "KULLANILABİLİR ÖDÜL BULUNMUYOR",
    de: "KEINE VERFÜGBAREN PRÄMIEN",
    en: "NO REWARDS AVAILABLE",
  },
  "rewards.active": { tr: "AKTİF ÖDÜLLER", de: "AKTIVE PRÄMIEN", en: "ACTIVE REWARDS" },
  "rewards.use": { tr: "KULLAN", de: "EINLÖSEN", en: "USE" },
  "rewards.close": { tr: "Kapat", de: "Schließen", en: "Close" },
  "rewards.codeLabel": { tr: "Ödül Kodu", de: "Prämiencode", en: "Reward Code" },
  "rewards.showAtCounter": {
    tr: "Barda bu ekranı göster",
    de: "Zeig diesen Bildschirm an der Bar",
    en: "Show this screen at the counter",
  },
  "rewards.validUntil": {
    tr: (date: string) => `Son geçerlilik: ${date}`,
    de: (date: string) => `Gültig bis: ${date}`,
    en: (date: string) => `Valid until: ${date}`,
  },

  // ═══════════════════════════════════════════
  // REVIEW — otomatik ret sebepleri (host'a kısa etiket)
  // ═══════════════════════════════════════════
  "review.autoRejectProfane": { tr: "UYGUNSUZ İÇERİK", de: "UNANGEMESSENER INHALT", en: "INAPPROPRIATE CONTENT" },
  "review.autoRejectTooShort": { tr: "ÇOK KISA", de: "ZU KURZ", en: "TOO SHORT" },
  "review.autoRejectRepeatedLetters": { tr: "TEKRARLANAN HARF", de: "WIEDERHOLTER BUCHSTABE", en: "REPEATED LETTER" },
  "review.autoRejectKeyboardMash": { tr: "KLAVYE EZMESİ", de: "TASTATUR-WIRRWARR", en: "KEYBOARD MASH" },
  "review.autoRejectRepeatedPattern": { tr: "TEKRARLANAN KALIP", de: "WIEDERHOLTES MUSTER", en: "REPEATED PATTERN" },
  "review.autoRejectNoVowel": { tr: "ÜNLÜ HARF YOK", de: "KEIN VOKAL", en: "NO VOWEL" },
  "review.autoRejectConsonantRun": { tr: "ÜNSÜZ YIĞILMASI", de: "KONSONANTENHÄUFUNG", en: "CONSONANT PILEUP" },
  "review.autoRejectSuspicious": { tr: "ŞÜPHELİ CEVAP", de: "VERDÄCHTIGE ANTWORT", en: "SUSPICIOUS ANSWER" },
  "review.autoRejectForeign": {
    tr: (lang: string) => `OYUNUN DİLİNDE DEĞİL (${lang})`,
    de: (lang: string) => `NICHT IN DER SPIELSPRACHE (${lang})`,
    en: (lang: string) => `NOT IN THE GAME LANGUAGE (${lang})`,
  },
  "review.typoLabel": {
    tr: (suggestion: string) => `YAZIM HATASI → ${suggestion}`,
    de: (suggestion: string) => `TIPPFEHLER → ${suggestion}`,
    en: (suggestion: string) => `TYPO → ${suggestion}`,
  },
  "review.typoHalfPoints": { tr: "YARIM PUAN", de: "HALBE PUNKTE", en: "HALF POINTS" },
  "lang.tr": { tr: "Türkçe", de: "Türkisch", en: "Turkish" },
  "lang.de": { tr: "Almanca", de: "Deutsch", en: "German" },
  "lang.en": { tr: "İngilizce", de: "Englisch", en: "English" },
  "review.jokerPenalty": { tr: "-10 PUAN CEZASI", de: "-10 PUNKTE STRAFE", en: "-10 POINT PENALTY" },
  "review.autoRejectWrongCategory": { tr: "YANLIŞ KATEGORİ", de: "FALSCHE KATEGORIE", en: "WRONG CATEGORY" },
  "review.categoryReject.abstractNotObject": {
    tr: "SOYUT KAVRAM (EŞYA DEĞİL)",
    de: "ABSTRAKT (KEIN GEGENSTAND)",
    en: "ABSTRACT (NOT AN OBJECT)",
  },
  "review.categoryReject.animalNotObject": {
    tr: "HAYVAN (EŞYA DEĞİL)",
    de: "TIER (KEIN GEGENSTAND)",
    en: "ANIMAL (NOT AN OBJECT)",
  },
  "review.categoryReject.placeNotObject": {
    tr: "ŞEHİR/ÜLKE (EŞYA DEĞİL)",
    de: "ORT / STADT (KEIN GEGENSTAND)",
    en: "PLACE / CITY (NOT AN OBJECT)",
  },
  "review.categoryReject.objectNotAnimal": {
    tr: "EŞYA (HAYVAN DEĞİL)",
    de: "GEGENSTAND (KEIN TIER)",
    en: "OBJECT (NOT AN ANIMAL)",
  },
  "review.categoryReject.abstractNotAnimal": {
    tr: "SOYUT KAVRAM (HAYVAN DEĞİL)",
    de: "ABSTRAKT (KEIN TIER)",
    en: "ABSTRACT (NOT AN ANIMAL)",
  },
  "review.categoryReject.placeNotAnimal": {
    tr: "ŞEHİR/ÜLKE (HAYVAN DEĞİL)",
    de: "ORT / STADT (KEIN TIER)",
    en: "PLACE / CITY (NOT AN ANIMAL)",
  },
  "review.categoryReject.countryNotCity": {
    tr: "ÜLKE (ŞEHİR DEĞİL)",
    de: "LAND (KEINE STADT)",
    en: "COUNTRY (NOT A CITY)",
  },
  "review.categoryReject.animalNotCity": {
    tr: "HAYVAN (ŞEHİR DEĞİL)",
    de: "TIER (KEINE STADT)",
    en: "ANIMAL (NOT A CITY)",
  },
  "review.categoryReject.objectNotCity": {
    tr: "EŞYA (ŞEHİR DEĞİL)",
    de: "GEGENSTAND (KEINE STADT)",
    en: "OBJECT (NOT A CITY)",
  },
  "review.categoryReject.abstractNotCity": {
    tr: "SOYUT KAVRAM (ŞEHİR DEĞİL)",
    de: "ABSTRAKT (KEINE STADT)",
    en: "ABSTRACT (NOT A CITY)",
  },
  "review.categoryReject.cityNotCountry": {
    tr: "ŞEHİR (ÜLKE DEĞİL)",
    de: "STADT (KEIN LAND)",
    en: "CITY (NOT A COUNTRY)",
  },
  "review.categoryReject.animalNotCountry": {
    tr: "HAYVAN (ÜLKE DEĞİL)",
    de: "TIER (KEIN LAND)",
    en: "ANIMAL (NOT A COUNTRY)",
  },
  "review.categoryReject.objectNotCountry": {
    tr: "EŞYA (ÜLKE DEĞİL)",
    de: "GEGENSTAND (KEIN LAND)",
    en: "OBJECT (NOT A COUNTRY)",
  },
  "review.categoryReject.abstractNotCountry": {
    tr: "SOYUT KAVRAM (ÜLKE DEĞİL)",
    de: "ABSTRAKT (KEIN LAND)",
    en: "ABSTRACT (NOT A COUNTRY)",
  },
  "review.categoryReject.animalNotPlant": {
    tr: "HAYVAN (BİTKİ DEĞİL)",
    de: "TIER (KEINE PFLANZE)",
    en: "ANIMAL (NOT A PLANT)",
  },
  "review.categoryReject.objectNotPlant": {
    tr: "EŞYA (BİTKİ DEĞİL)",
    de: "GEGENSTAND (KEINE PFLANZE)",
    en: "OBJECT (NOT A PLANT)",
  },
  "review.categoryReject.abstractNotPlant": {
    tr: "SOYUT KAVRAM (BİTKİ DEĞİL)",
    de: "ABSTRAKT (KEINE PFLANZE)",
    en: "ABSTRACT (NOT A PLANT)",
  },
  "review.categoryReject.objectNotName": {
    tr: "EŞYA (KİŞİ ADI DEĞİL)",
    de: "GEGENSTAND (KEIN NAME)",
    en: "OBJECT (NOT A PERSON NAME)",
  },
  "review.categoryReject.abstractNotName": {
    tr: "SOYUT KAVRAM (KİŞİ ADI DEĞİL)",
    de: "ABSTRAKT (KEIN NAME)",
    en: "ABSTRACT (NOT A PERSON NAME)",
  },
  "review.categoryReject.genericWrongCategory": {
    tr: "YANLIŞ KATEGORİ",
    de: "FALSCHE KATEGORIE",
    en: "WRONG CATEGORY",
  },

  // ═══════════════════════════════════════════
  // HOST HEADER / LOBBY EXTRAS
  // ═══════════════════════════════════════════
  "hostHeader.endEarly": { tr: "ERKEN BİTİR", de: "VORZEITIG BEENDEN", en: "END EARLY" },
  "hostHeader.voiceOn": { tr: "Spikeri aç", de: "Moderator einschalten", en: "Turn announcer on" },
  "hostHeader.voiceOff": { tr: "Spikeri kapat", de: "Moderator ausschalten", en: "Turn announcer off" },
  "hostHeader.roundLabel": {
    tr: (r: number, total: number) => `TUR ${r} / ${total}`,
    de: (r: number, total: number) => `RUNDE ${r} / ${total}`,
    en: (r: number, total: number) => `ROUND ${r} / ${total}`,
  },
  "hostHeader.roomCode": { tr: "Oda Kodu", de: "Raum-Code", en: "Room Code" },
  "hostHeader.menu": { tr: "Personel menüsü", de: "Personalmenü", en: "Staff menu" },
  "hostHeader.language": { tr: "Dil", de: "Sprache", en: "Language" },
  "hostLobby.cancelCountdown": {
    tr: "Geri Sayımı İptal Et",
    de: "Countdown abbrechen",
    en: "Cancel Countdown",
  },

  // ═══════════════════════════════════════════
  // LANDING PAGE — rol seçimi ve mod vitrin kartları
  // ═══════════════════════════════════════════
  "landing.loginCta": { tr: "SİSTEME GİRİŞ YAP", de: "IM SYSTEM ANMELDEN", en: "LOG INTO THE SYSTEM" },
  "landing.hostSectionLabel": { tr: "GECE OTURUMU (HOST)", de: "ABENDSESSION (HOST)", en: "NIGHT SESSION (HOST)" },
  "landing.hostSectionTitle": { tr: "YÖNETİCİ", de: "MODERATOR", en: "HOST" },
  "landing.hostSectionDesc": {
    tr: "Kafe gecesini başlat ve oyuncuları davet et.",
    de: "Starte den Café-Abend und lade Spieler ein.",
    en: "Start the café night and invite players.",
  },
  "landing.modeArenaDesc": {
    tr: "Klasik kelime oyununun hiper-modern versiyonu.",
    de: "Die hypermoderne Version des klassischen Wortspiels.",
    en: "The hyper-modern take on the classic word game.",
  },
  "landing.modeQuizDesc": {
    tr: "Zeka, hız ve bilginin çarpıştığı arena.",
    de: "Die Arena, in der Köpfchen, Tempo und Wissen aufeinandertreffen.",
    en: "The arena where wits, speed, and knowledge collide.",
  },
  "landing.modeBombDesc": {
    tr: "Bomba elinde patlamadan kelimeyi bul!",
    de: "Finde das Wort, bevor dir die Bombe in der Hand hochgeht!",
    en: "Find the word before the bomb goes off in your hand!",
  },

  // ═══════════════════════════════════════════
  // HOST DASHBOARD — mod seçim kartları (Landing'den biraz daha uzun metin)
  // ═══════════════════════════════════════════
  "dashboard.modeArenaDesc": {
    tr: "Klasik kelime oyununun hiper-modern versiyonu. Kelime yeteneğini test et.",
    de: "Die hypermoderne Version des klassischen Wortspiels. Teste dein Wortgeschick.",
    en: "The hyper-modern take on the classic word game. Test your wordplay skills.",
  },
  "dashboard.modeQuizDesc": {
    tr: "Genel kültürünü kanıtla. Zeka, hız ve bilginin çarpıştığı arena.",
    de: "Beweise dein Allgemeinwissen. Die Arena, in der Köpfchen, Tempo und Wissen aufeinandertreffen.",
    en: "Prove your general knowledge. The arena where wits, speed, and knowledge collide.",
  },
  "dashboard.modeBombDesc": {
    tr: "Bomba elinde patlamadan kelimeyi bul! Adrenalin dolu bomb party modu.",
    de: "Finde das Wort, bevor dir die Bombe hochgeht! Der adrenalingeladene Bomb-Party-Modus.",
    en: "Find the word before the bomb goes off! The adrenaline-packed bomb party mode.",
  },
  "dashboard.modeTrayDesc": { tr: "Garsonun tepsisine sırayla bardak koyun. Ağır bardak çok puan, çok risk; deviren takım o elin puanını kaybeder!", de: "Stellt reihum Gläser aufs Tablett. Schwere Gläser bringen mehr Punkte und mehr Risiko; wer es umkippt, verliert die Punkte der Runde!", en: "Take turns putting glasses on the waiter's tray. Heavy ones score more and risk more; topple it and you lose the hand's points!" },
  "dashboard.modeSliceDesc": { tr: "Vitrinde her tatlıdan tek dilim kaldı. Gizlice birine uzan; aynı tatlıya başkası da uzandıysa ikiniz de aç kalırsınız!", de: "Von jedem Dessert ist nur ein Stück übrig. Greif heimlich zu; will noch jemand dasselbe, gehen beide leer aus!", en: "Only one slice of each dessert is left. Reach for one in secret; if someone else wants the same, you both go hungry!" },
  "dashboard.modeCountDesc": { tr: "TV'de ışıklar birkaç saniyeliğine yanar. Kaç tane? En yakın tahmin en çok puanı alır.", de: "Am TV leuchten kurz Lichter auf. Wie viele waren es? Die beste Schätzung holt die meisten Punkte.", en: "Lights flash on the TV for a few seconds. How many? The closest guess scores the most." },
  "dashboard.modeMemoryDesc": { tr: "Dört ışık sırayla yanar; aynı sırayı telefonunda ezberden tekrarla. Dizi her tur uzar.", de: "Vier Lichter leuchten nacheinander auf; wiederhole die Folge am Handy aus dem Kopf. Jede Runde wird sie länger.", en: "Four lights flash in order; repeat the sequence on your phone from memory. It grows every round." },
  "dashboard.modeOddDesc": { tr: "Ekrandaki şekillerden biri diğerlerine benzemiyor. Yerini telefonunda ilk sen göster!", de: "Eine Form passt nicht zu den anderen. Zeig am Handy als Erster, wo sie ist!", en: "One shape is not like the others. Be first to point to it on your phone!" },
  // ── Neon oyunların ortak metinleri (KAÇ IŞIK?, AKLINDA TUT, FARKLI OLAN) ──
  "neon.round": {
    tr: (r: number, n: number) => `Tur ${r} / ${n}`,
    de: (r: number, n: number) => `Runde ${r} / ${n}`,
    en: (r: number, n: number) => `Round ${r} / ${n}`,
  },
  "neon.double": { tr: "ÇİFT PUAN", de: "DOPPELTE PUNKTE", en: "DOUBLE POINTS" },
  "neon.answered": {
    tr: (n: number, total: number) => `${n} / ${total} cevapladı`,
    de: (n: number, total: number) => `${n} / ${total} fertig`,
    en: (n: number, total: number) => `${n} / ${total} answered`,
  },
  "neon.standings": { tr: "Puan durumu", de: "Punktestand", en: "Standings" },
  "neon.more": {
    tr: (n: number) => `+${n} kişi`,
    de: (n: number) => `+${n} weitere`,
    en: (n: number) => `+${n} more`,
  },
  "neon.points": {
    tr: (n: number) => `${n} puan`,
    de: (n: number) => (n === 1 ? "1 Punkt" : `${n} Punkte`),
    en: (n: number) => (n === 1 ? "1 point" : `${n} points`),
  },
  "neon.gain": {
    tr: (n: number) => `+${n} puan`,
    de: (n: number) => (n === 1 ? "+1 Punkt" : `+${n} Punkte`),
    en: (n: number) => (n === 1 ? "+1 point" : `+${n} points`),
  },
  "neon.roundDone": { tr: "Tur bitti", de: "Runde vorbei", en: "Round over" },
  "neon.lookAtTv": { tr: "Ekrana bak!", de: "Schau auf den Bildschirm!", en: "Look at the screen!" },
  "neon.sent": { tr: "Cevabın gitti", de: "Antwort gesendet", en: "Answer sent" },
  "neon.noAnswer": { tr: "Bu turda cevap vermedin", de: "Diese Runde ohne Antwort", en: "No answer this round" },
  "neon.nobodyScored": { tr: "Bu gece kimse puan alamadı", de: "Heute hat niemand gepunktet", en: "Nobody scored tonight" },
  "neon.rankNow": {
    tr: (r: number) => `Şu an ${r}. sıradasın`,
    de: (r: number) => `Aktuell Platz ${r}`,
    en: (r: number) => `Currently in place ${r}`,
  },
  "neon.rankLead": { tr: "Liderlik sende!", de: "Du führst!", en: "You're in the lead!" },
  "neon.climb": {
    tr: (n: number) => `${n} sıra yükseldin`,
    de: (n: number) => (n === 1 ? "1 Platz aufgestiegen" : `${n} Plätze aufgestiegen`),
    en: (n: number) => (n === 1 ? "Up 1 place" : `Up ${n} places`),
  },
  // ── KAÇ IŞIK? ──
  "count.voice.acilis": { tr: "Gözünüzü dört açın! Işıklar birazdan yanıyor!", de: "Augen auf! Gleich gehen die Lichter an!", en: "Eyes wide open! The lights are coming on!" },
  "count.voice.tam": { tr: "Tam isabet! Helal olsun!", de: "Volltreffer! Respekt!", en: "Spot on! Well done!" },
  "count.voice.son-tur": { tr: "Son tur! Puanlar ikiye katlanıyor!", de: "Letzte Runde! Die Punkte zählen doppelt!", en: "Last round! Points count double!" },
  "count.voice.kazanan": { tr: "En keskin göz sizde! Tebrikler!", de: "Ihr habt die schärfsten Augen! Glückwunsch!", en: "You have the sharpest eyes! Congratulations!" },
  "count.introSubtitle": { tr: "Gözüne güven, sayıyı tuttur", de: "Trau deinen Augen", en: "Trust your eyes" },
  "count.introStep1": { tr: "Ekranda ışıklar birkaç saniyeliğine yanar", de: "Auf dem Bildschirm leuchten kurz Lichter auf", en: "Lights flash on the screen for a few seconds" },
  "count.introStep2": { tr: "Sönünce kaç tane olduğunu telefona yaz", de: "Sind sie aus, tippst du ins Handy, wie viele es waren", en: "When they go out, type how many there were" },
  "count.introStep3": { tr: "Ne kadar yakınsan o kadar çok puan", de: "Je näher dein Tipp, desto mehr Punkte", en: "The closer your guess, the more points" },
  "count.ready": { tr: "Gözler ekrana!", de: "Augen auf den Bildschirm!", en: "Eyes on the screen!" },
  "count.showPrompt": { tr: "Say! Kaç ışık var?", de: "Zählt! Wie viele Lichter sind es?", en: "Count! How many lights?" },
  "count.guessPrompt": { tr: "Tahminini telefona yaz!", de: "Tippt eure Zahl ins Handy!", en: "Type your guess on your phone!" },
  "count.revealPrompt": { tr: "Birlikte sayıyoruz…", de: "Wir zählen nach …", en: "Let's count together…" },
  "count.resultPrompt": {
    tr: (n: number) => `${n} ışık vardı`,
    de: (n: number) => `Es waren ${n} Lichter`,
    en: (n: number) => `There were ${n} lights`,
  },
  "count.lights": { tr: "ışık", de: "Lichter", en: "lights" },
  "count.stampExact": { tr: "Tam isabet!", de: "Volltreffer!", en: "Spot on!" },
  "count.stampClosest": {
    tr: (n: number) => `${n} farkla!`,
    de: (n: number) => `${n} daneben`,
    en: (n: number) => `Off by ${n}`,
  },
  "count.stampNone": { tr: "Tahmin yok", de: "Kein Tipp", en: "No guesses" },
  "count.finaleTitle": { tr: "En keskin gözler", de: "Die schärfsten Augen", en: "The sharpest eyes" },
  "count.lookBody": { tr: "Işıkları say, birazdan soracağız", de: "Zähl die Lichter, gleich wird gefragt", en: "Count the lights, we'll ask in a moment" },
  "count.guessTitle": { tr: "Kaç ışık vardı?", de: "Wie viele Lichter waren es?", en: "How many lights were there?" },
  "count.send": { tr: "GÖNDER", de: "SENDEN", en: "SEND" },
  "count.sendHint": { tr: "Sayıyı yaz", de: "Zahl eintippen", en: "Type the number" },
  "count.delete": { tr: "Sil", de: "Löschen", en: "Delete" },
  "count.lockedBody": { tr: "Tahminin kilitlendi", de: "Dein Tipp steht fest", en: "Your guess is locked in" },
  "count.timeUp": { tr: "Süre doldu", de: "Zeit abgelaufen", en: "Time's up" },
  "count.yourGuess": { tr: "Tahminin", de: "Dein Tipp", en: "Your guess" },
  "count.actual": { tr: "Gerçek", de: "Tatsächlich", en: "Actual" },
  "count.exactTitle": { tr: "Tam isabet!", de: "Volltreffer!", en: "Spot on!" },
  "count.closestTitle": { tr: "En yakın sendin!", de: "Du warst am nächsten dran!", en: "You were the closest!" },
  "count.nearTitle": { tr: "Yaklaştın!", de: "Nah dran!", en: "Close!" },
  "count.farTitle": { tr: "Bu sefer tutmadı", de: "Diesmal daneben", en: "Not this time" },
  "count.offBy": {
    tr: (n: number) => `${n} fark`,
    de: (n: number) => `${n} daneben`,
    en: (n: number) => `Off by ${n}`,
  },
  "count.youWon": { tr: "En keskin göz sensin!", de: "Du hast die schärfsten Augen!", en: "You have the sharpest eyes!" },
  "count.gameOver": { tr: "Işıklar söndü", de: "Die Lichter sind aus", en: "The lights are out" },
  "count.yourRank": {
    tr: (rank: number, total: number) => `${total} kişi içinde ${rank}. oldun`,
    de: (rank: number, total: number) => `Platz ${rank} von ${total}`,
    en: (rank: number, total: number) => `You placed ${rank} of ${total}`,
  },
  // ── AKLINDA TUT ──
  "memory.voice.acilis": { tr: "Işıkları iyi izleyin, sırayı aklınızda tutun!", de: "Schaut gut hin und merkt euch die Reihenfolge!", en: "Watch the lights and remember the order!" },
  "memory.voice.kusursuz": { tr: "Kusursuz! Harika bir hafıza!", de: "Fehlerfrei! Was für ein Gedächtnis!", en: "Flawless! What a memory!" },
  "memory.voice.son-tur": { tr: "Son tur! En uzun dizi geliyor!", de: "Letzte Runde! Jetzt kommt die längste Folge!", en: "Last round! Here comes the longest sequence!" },
  "memory.voice.kazanan": { tr: "Fil hafızası sizde! Tebrikler!", de: "Ein Gedächtnis wie ein Elefant! Glückwunsch!", en: "A memory like an elephant! Congratulations!" },
  "memory.introSubtitle": { tr: "Sırayı aklında tut", de: "Merk dir die Reihenfolge", en: "Remember the order" },
  "memory.introStep1": { tr: "TV'deki dört ışığın sırasını izle", de: "Schau dir am TV die Reihenfolge der vier Lichter an", en: "Watch the order of the four lights on the TV" },
  "memory.introStep2": { tr: "Aynı sırayı telefonunda tekrarla", de: "Tippe dieselbe Reihenfolge am Handy", en: "Repeat the same order on your phone" },
  "memory.introStep3": { tr: "Her doğru ışık 10 puan, hatasız dizi +50", de: "Jedes richtige Licht 10 Punkte, fehlerfrei +50", en: "10 points per correct light, +50 for a flawless run" },
  "memory.watchPrompt": { tr: "İyi izleyin, sırayı aklınızda tutun", de: "Gut hinschauen und die Reihenfolge merken", en: "Watch closely and remember the order" },
  "memory.inputPrompt": { tr: "Sıra sizde: telefonda aynı sırayla dokunun", de: "Ihr seid dran: Tippt die Reihenfolge am Handy", en: "Your turn: tap the same order on your phone" },
  "memory.revealPrompt": { tr: "Doğru sıra buydu", de: "Das war die richtige Reihenfolge", en: "This was the right order" },
  "memory.sequenceLabel": { tr: "Doğru sıra", de: "Richtige Reihenfolge", en: "Right order" },
  "memory.perfect": { tr: "KUSURSUZ", de: "FEHLERFREI", en: "FLAWLESS" },
  "memory.stampPerfect": { tr: "KUSURSUZ!", de: "FEHLERFREI!", en: "FLAWLESS!" },
  "memory.stampBest": {
    tr: (n: number, total: number) => `EN İYİ: ${n} / ${total}`,
    de: (n: number, total: number) => `BESTE: ${n} / ${total}`,
    en: (n: number, total: number) => `BEST: ${n} / ${total}`,
  },
  "memory.stampNone": { tr: "TUTTURAN YOK", de: "KEIN TREFFER", en: "NOBODY GOT IT" },
  "memory.noAnswerTag": { tr: "cevap yok", de: "keine Antwort", en: "no answer" },
  "memory.finaleTitle": { tr: "Gecenin fil hafızası", de: "Das Elefantengedächtnis des Abends", en: "Tonight's elephant memory" },
  "memory.sign.0": { tr: "Ay", de: "Mond", en: "Moon" },
  "memory.sign.1": { tr: "Yıldız", de: "Stern", en: "Star" },
  "memory.sign.2": { tr: "Kalp", de: "Herz", en: "Heart" },
  "memory.sign.3": { tr: "Şimşek", de: "Blitz", en: "Bolt" },
  "memory.tapTitle": { tr: "Sırayı tekrarla", de: "Wiederhole die Reihenfolge", en: "Repeat the order" },
  "memory.watchBody": { tr: "Işıkların sırasını aklında tut", de: "Merk dir die Reihenfolge der Lichter", en: "Remember the order of the lights" },
  "memory.undo": { tr: "Geri al", de: "Zurück", en: "Undo" },
  "memory.sentBody": { tr: "Sonuç birazdan ekranda", de: "Das Ergebnis kommt gleich auf dem Bildschirm", en: "The result is coming up on the screen" },
  "memory.timeUp": { tr: "Süre doldu", de: "Zeit abgelaufen", en: "Time's up" },
  "memory.resultTitle": {
    tr: (n: number, total: number) => `${n} / ${total} doğru`,
    de: (n: number, total: number) => `${n} von ${total} richtig`,
    en: (n: number, total: number) => `${n} of ${total} right`,
  },
  "memory.perfectTitle": { tr: "Kusursuz!", de: "Fehlerfrei!", en: "Flawless!" },
  "memory.perfectBody": { tr: "Bütün diziyi hatasız tekrarladın", de: "Du hast die ganze Folge fehlerfrei wiederholt", en: "You repeated the whole sequence without a mistake" },
  "memory.missBody": { tr: "Sayım ilk hatada durur", de: "Beim ersten Fehler ist Schluss", en: "Counting stops at the first mistake" },
  "memory.youWon": { tr: "Fil hafızası sende!", de: "Du hast ein Elefantengedächtnis!", en: "You have the memory of an elephant!" },
  "memory.gameOver": { tr: "Oyun bitti", de: "Spiel vorbei", en: "Game over" },
  "memory.yourRank": {
    tr: (r: number, n: number) => `Sıran ${r} / ${n}`,
    de: (r: number, n: number) => `Platz ${r} von ${n}`,
    en: (r: number, n: number) => `#${r} of ${n}`,
  },
  // ── FARKLI OLAN ──
  "odd.voice.acilis": { tr: "Biri diğerlerine benzemiyor. Bulan ilk siz olun!", de: "Eins passt nicht zu den anderen. Findet es zuerst!", en: "One is not like the others. Be the first to find it!" },
  "odd.voice.son-tur": { tr: "Son tur! Çift puan, gözler ekranda!", de: "Letzte Runde! Doppelte Punkte, Augen auf den Bildschirm!", en: "Last round! Double points, eyes on the screen!" },
  "odd.voice.kazanan": { tr: "Hiçbir şey gözünüzden kaçmıyor! Tebrikler!", de: "Euch entgeht nichts! Glückwunsch!", en: "Nothing gets past you! Congratulations!" },
  "odd.introSubtitle": { tr: "Farklı olanı ilk sen bul", de: "Finde zuerst, was nicht passt", en: "Spot the odd one first" },
  "odd.introStep1": { tr: "Ekranda aynı şekiller belirir; biri başka yöne bakar", de: "Auf dem Bildschirm erscheinen gleiche Formen; eine zeigt woandershin", en: "Identical shapes appear on screen; one points another way" },
  "odd.introStep2": { tr: "Yerini telefonundaki ızgarada göster", de: "Zeig ihr Feld im Raster auf deinem Handy", en: "Point to its cell on your phone's grid" },
  "odd.introStep3": { tr: "İlk bulan en çok puanı alır", de: "Wer sie zuerst findet, bekommt die meisten Punkte", en: "The first to find it scores the most" },
  "odd.prompt": { tr: "Farklı olan hangisi? Yerini telefonunda göster!", de: "Welche Form ist anders? Zeig ihr Feld am Handy!", en: "Which one is different? Point to it on your phone!" },
  "odd.speedTitle": { tr: "İlk bulan kazanır", de: "Schnell sein lohnt sich", en: "Fastest finder wins" },
  "odd.wrongZero": { tr: "Yanlış hücre: 0 puan", de: "Falsches Feld: 0 Punkte", en: "Wrong cell: 0 points" },
  "odd.answerLabel": { tr: "Farklı olan", de: "Hier war sie", en: "The odd one" },
  "odd.answer": {
    tr: (cell: string) => `Farklı olan: ${cell}`,
    de: (cell: string) => `Richtig war: ${cell}`,
    en: (cell: string) => `It was: ${cell}`,
  },
  "odd.foundCount": {
    tr: (n: number) => `${n} kişi buldu`,
    de: (n: number) => (n === 1 ? "1 hat sie gefunden" : `${n} haben sie gefunden`),
    en: (n: number) => `${n} found it`,
  },
  "odd.stampFound": { tr: "BULUNDU!", de: "GEFUNDEN!", en: "SPOTTED!" },
  "odd.stampNobody": { tr: "GÖZDEN KAÇTI", de: "ÜBERSEHEN", en: "MISSED" },
  "odd.nobodyFound": { tr: "Kimse bulamadı!", de: "Niemand hat sie gefunden!", en: "Nobody found it!" },
  "odd.wrongCount": {
    tr: (n: number) => `${n} kişi yanlış hücreyi seçti`,
    de: (n: number) => (n === 1 ? "1 falsches Feld getippt" : `${n} falsche Felder getippt`),
    en: (n: number) => (n === 1 ? "1 picked a wrong cell" : `${n} picked a wrong cell`),
  },
  "odd.finaleTitle": { tr: "Gecenin şahin gözleri", de: "Die Adleraugen des Abends", en: "Tonight's eagle eyes" },
  "odd.phoneTitle": { tr: "Farklı olan hangi hücrede?", de: "In welchem Feld ist die andere Form?", en: "Which cell is the odd one in?" },
  "odd.yourCell": { tr: "Seçimin", de: "Deine Wahl", en: "Your pick" },
  "odd.pickHint": { tr: "Bir hücreye dokun", de: "Tippe auf ein Feld", en: "Tap a cell" },
  "odd.send": { tr: "Gönder", de: "Senden", en: "Send" },
  "odd.found": {
    tr: (place: number) => `${place}. buldun!`,
    de: (place: number) => `Als ${place}. gefunden!`,
    en: (place: number) => `Found it, #${place}!`,
  },
  "odd.wrong": { tr: "Yanlış hücre", de: "Falsches Feld", en: "Wrong cell" },
  "odd.youWon": { tr: "Şahin göz sensin!", de: "Du hast die Adleraugen!", en: "You're the eagle eye!" },
  "odd.gameOver": { tr: "Oyun bitti", de: "Spiel vorbei", en: "Game over" },
  "odd.yourRank": {
    tr: (r: number, n: number) => `Sıran ${r} / ${n}`,
    de: (r: number, n: number) => `Platz ${r} von ${n}`,
    en: (r: number, n: number) => `#${r} of ${n}`,
  },
  // ── SON DİLİM ──
  "slice.voice.acilis": { tr: "Vitrinde son dilimler kaldı! Kim hangisini kapacak?", de: "Nur noch die letzten Stücke! Wer schnappt sich welches?", en: "Only the last slices are left! Who grabs which?" },
  "slice.voice.carpisti": { tr: "Aynı tatlıya uzandınız! Kimseye yok!", de: "Ihr wolltet dasselbe! Keiner bekommt es!", en: "You reached for the same one! Nobody gets it!" },
  "slice.voice.afiyet": { tr: "Tek başına uzandın, afiyet olsun!", de: "Allein zugegriffen, guten Appetit!", en: "You reached alone, enjoy!" },
  "slice.voice.son-tur": { tr: "Son tur! Bütün dilimler çift puan!", de: "Letzte Runde! Alle Stücke zählen doppelt!", en: "Last round! Every slice counts double!" },
  "slice.voice.kazanan": { tr: "Vitrin boşaldı! Tebrikler, en tatlı zafer sizin!", de: "Die Vitrine ist leer! Glückwunsch zum süßesten Sieg!", en: "The showcase is empty! Congrats on the sweetest win!" },
  "slice.dessert.0": { tr: "Baklava", de: "Baklava", en: "Baklava" },
  "slice.dessert.1": { tr: "Künefe", de: "Künefe", en: "Künefe" },
  "slice.dessert.2": { tr: "Cheesecake", de: "Käsekuchen", en: "Cheesecake" },
  "slice.dessert.3": { tr: "Çikolatalı pasta", de: "Schokotorte", en: "Chocolate cake" },
  "slice.dessert.4": { tr: "Tiramisu", de: "Tiramisu", en: "Tiramisu" },
  "slice.dessert.5": { tr: "Trileçe", de: "Trileçe", en: "Trileçe" },
  "slice.dessert.6": { tr: "Profiterol", de: "Profiteroles", en: "Profiteroles" },
  "slice.dessert.7": { tr: "San Sebastian", de: "San Sebastian", en: "San Sebastian" },
  "slice.dessert.8": { tr: "Elmalı turta", de: "Apfelkuchen", en: "Apple pie" },
  "slice.introSubtitle": { tr: "Tek başına uzanan yer", de: "Wer allein zugreift, isst", en: "Reach alone and you eat" },
  "slice.introStep1": { tr: "Telefondan gizlice bir tatlıya uzan", de: "Greif am Handy heimlich nach einem Dessert", en: "Secretly reach for a dessert on your phone" },
  "slice.introStep2": { tr: "Tek başına uzandıysan puanı senin", de: "Greifst du allein zu, gehören die Punkte dir", en: "Reach alone and the points are yours" },
  "slice.introStep3": { tr: "Aynı tatlıya iki kişi uzanırsa kimse alamaz", de: "Greifen zwei nach demselben, bekommt es keiner", en: "If two reach for the same one, nobody gets it" },
  "slice.round": {
    tr: (r: number, n: number) => `Tur ${r} / ${n}`,
    de: (r: number, n: number) => `Runde ${r} / ${n}`,
    en: (r: number, n: number) => `Round ${r} / ${n}`,
  },
  "slice.double": { tr: "ÇİFT PUAN", de: "DOPPELTE PUNKTE", en: "DOUBLE POINTS" },
  "slice.picked": {
    tr: (n: number, total: number) => `${n} / ${total} seçti`,
    de: (n: number, total: number) => `${n} / ${total} gewählt`,
    en: (n: number, total: number) => `${n} / ${total} picked`,
  },
  "slice.pickPrompt": { tr: "Telefondan bir tatlıya uzan!", de: "Greif am Handy nach einem Dessert!", en: "Reach for a dessert on your phone!" },
  "slice.revealing": { tr: "Bakalım kim neye uzandı?", de: "Wer hat wonach gegriffen?", en: "Who reached for what?" },
  "slice.roundDone": { tr: "Tur bitti", de: "Runde vorbei", en: "Round over" },
  "slice.standings": { tr: "Puan durumu", de: "Punktestand", en: "Standings" },
  "slice.more": {
    tr: (n: number) => `+${n} kişi`,
    de: (n: number) => `+${n} weitere`,
    en: (n: number) => `+${n} more`,
  },
  "slice.points": {
    tr: (n: number) => `${n} puan`,
    de: (n: number) => `${n} Punkte`,
    en: (n: number) => `${n} points`,
  },
  "slice.nobody": { tr: "Kimse uzanmadı", de: "Niemand griff zu", en: "Nobody reached" },
  "slice.clash": { tr: "ÇARPIŞTI!", de: "KOLLISION!", en: "CLASH!" },
  "slice.champion": { tr: "Vitrinin şampiyonu", de: "Champion der Vitrine", en: "Showcase champion" },
  "slice.nobodyAte": { tr: "Kimse doyamadı!", de: "Keiner wurde satt!", en: "Nobody got a bite!" },
  "slice.pickTitle": { tr: "Hangi dilime uzanıyorsun?", de: "Nach welchem Stück greifst du?", en: "Which slice do you reach for?" },
  "slice.confirm": { tr: "Uzan!", de: "Zugreifen!", en: "Reach!" },
  "slice.confirmHint": { tr: "Önce bir tatlı seç", de: "Wähl zuerst ein Dessert", en: "Pick a dessert first" },
  "slice.locked": { tr: "Seçimin kilitlendi. Bakalım başka uzanan var mı?", de: "Deine Wahl steht. Mal sehen, ob noch jemand zugreift.", en: "Your pick is locked. Let's see if anyone else reaches for it." },
  "slice.hungry": { tr: "Bu tur aç kaldın", de: "Diese Runde gehst du leer aus", en: "You go hungry this round" },
  "slice.hungryBody": { tr: "Hiçbir tatlıya uzanmadın", de: "Du hast nach keinem Dessert gegriffen", en: "You didn't reach for any dessert" },
  "slice.lookAtTv": { tr: "Vitrin açılıyor, TV'ye bak!", de: "Die Vitrine öffnet sich, schau auf den TV!", en: "The showcase is opening, look at the TV!" },
  "slice.solo": {
    tr: (n: number) => `Afiyet olsun! +${n}`,
    de: (n: number) => `Guten Appetit! +${n}`,
    en: (n: number) => `Enjoy! +${n}`,
  },
  "slice.soloBody": { tr: "Bu dilime yalnız sen uzandın", de: "Nur du hast nach diesem Stück gegriffen", en: "You were the only one reaching for this slice" },
  "slice.clashTitle": { tr: "Çarpıştınız!", de: "Zusammengestoßen!", en: "You clashed!" },
  "slice.clashBody": {
    tr: (n: number) => `${n} kişi daha aynısına uzandı`,
    de: (n: number) => (n === 1 ? "Noch jemand wollte dasselbe" : `${n} weitere wollten dasselbe`),
    en: (n: number) => (n === 1 ? "1 other player reached for the same one" : `${n} others reached for the same one`),
  },
  "slice.youWon": { tr: "Vitrinin şampiyonu sensin!", de: "Du bist Champion der Vitrine!", en: "You're the showcase champion!" },
  "slice.gameOver": { tr: "Vitrin boşaldı", de: "Die Vitrine ist leer", en: "The showcase is empty" },
  "slice.yourRank": {
    tr: (r: number, n: number) => `Sıran ${r} / ${n}`,
    de: (r: number, n: number) => `Platz ${r} von ${n}`,
    en: (r: number, n: number) => `#${r} of ${n}`,
  },
  "tray.introSubtitle": { tr: "Tepsiyi deviren kaybeder", de: "Wer das Tablett kippt, verliert", en: "Topple the tray and you lose" },
  "tray.introStep1": { tr: "Sıra takımındayken bardağı telefonda seç", de: "Ist dein Team dran, wähl das Glas am Handy", en: "On your team's turn, pick the glass on your phone" },
  "tray.introStep2": { tr: "Ağır bardak çok puan, çok risk", de: "Schweres Glas: mehr Punkte, mehr Risiko", en: "Heavy glass: more points, more risk" },
  "tray.introStep3": { tr: "Deviren, o elin puanını kaybeder", de: "Wer kippt, verliert die Punkte der Runde", en: "Whoever topples loses the hand's points" },
  "tray.hand": {
    tr: (n: number, max: number) => `El ${n} / ${max}`,
    de: (n: number, max: number) => `Runde ${n} / ${max}`,
    en: (n: number, max: number) => `Hand ${n} / ${max}`,
  },
  "tray.choosing": {
    tr: (a: string) => `${a} seçiyor`,
    de: (a: string) => `${a} wählt`,
    en: (a: string) => `${a} is choosing`,
  },
  "tray.placedLight": {
    tr: (a: string) => `${a}: hafif bardak`,
    de: (a: string) => `${a}: leichtes Glas`,
    en: (a: string) => `${a}: light glass`,
  },
  "tray.placedHeavy": {
    tr: (a: string) => `${a}: ağır bardak!`,
    de: (a: string) => `${a}: schweres Glas!`,
    en: (a: string) => `${a}: heavy glass!`,
  },
  "tray.passed": {
    tr: (a: string) => `${a} pas geçti`,
    de: (a: string) => `${a} passt`,
    en: (a: string) => `${a} passed`,
  },
  "tray.toppled": {
    tr: (a: string) => `${a} tepsiyi devirdi!`,
    de: (a: string) => `${a} hat das Tablett gekippt!`,
    en: (a: string) => `${a} toppled the tray!`,
  },
  "tray.lost": {
    tr: (n: number) => `Bu elin ${n} puanı gitti`,
    de: (n: number) => `${n} Punkte dieser Runde sind weg`,
    en: (n: number) => `${n} points from this hand are gone`,
  },
  "tray.othersKeep": { tr: "Diğer takımlar puanını cebe koydu", de: "Die anderen Teams behalten ihre Punkte", en: "The other teams keep their points" },
  "tray.points": {
    tr: (n: number) => `${n} puan`,
    de: (n: number) => `${n} Punkte`,
    en: (n: number) => `${n} points`,
  },
  "tray.inHand": {
    tr: (n: number) => `Bu elde +${n}`,
    de: (n: number) => `Diese Runde +${n}`,
    en: (n: number) => `This hand +${n}`,
  },
  "tray.yourTurn": { tr: "Sıra sizde!", de: "Ihr seid dran!", en: "Your turn!" },
  "tray.pick": { tr: "Tepsiye ne koyalım?", de: "Was kommt aufs Tablett?", en: "What goes on the tray?" },
  "tray.voice.acilis": { tr: "Buyurun! Tepsi hazır, dikkatli olun!", de: "Bitte schön! Das Tablett ist bereit, vorsichtig!", en: "Here we go! The tray is ready, careful now!" },
  "tray.voice.hafif-1": { tr: "Hafif hafif, sorun yok.", de: "Leicht, leicht, kein Problem.", en: "Nice and light, no problem." },
  "tray.voice.hafif-2": { tr: "Bir çay daha? Olur!", de: "Noch eins? Geht schon!", en: "One more? Sure thing!" },
  "tray.voice.agir-1": { tr: "Ooo! Bu ağır geldi!", de: "Oha! Das ist schwer!", en: "Whoa! That one's heavy!" },
  "tray.voice.agir-2": { tr: "Kolum gidiyor… ama tamam!", de: "Mein Arm… aber gut!", en: "My arm… but okay!" },
  "tray.voice.risk-1": { tr: "Aman aman… sallanıyor! Yavaş, yavaş!", de: "Oje, oje… es wackelt! Langsam, langsam!", en: "Oh no, no… it's wobbling! Easy, easy!" },
  "tray.voice.risk-2": { tr: "Bir tane daha koyarsanız, ben karışmam!", de: "Noch eins, und ich garantiere für nichts!", en: "One more, and I can't promise anything!" },
  "tray.voice.pas": { tr: "Pas mı? Akıllıca.", de: "Passen? Clever.", en: "Passing? Smart move." },
  "tray.voice.devrildi-1": { tr: "Eyvah! Hepsi gitti!", de: "Oh nein! Alles kaputt!", en: "Oh no! There it all goes!" },
  "tray.voice.devrildi-2": { tr: "Patron beni öldürecek!", de: "Der Chef bringt mich um!", en: "The boss is going to kill me!" },
  "tray.voice.yeni-tepsi": { tr: "Tamam, tamam… yeni tepsi geliyor!", de: "Schon gut… ein neues Tablett kommt!", en: "Alright, alright… a new tray is coming!" },
  "tray.voice.kazanan": { tr: "Tebrikler! Bu gecenin en sağlam elleri sizde!", de: "Glückwunsch! Ihr habt die ruhigsten Hände des Abends!", en: "Congratulations! The steadiest hands of the night!" },
  "tray.scene.cati": { tr: "Çatı kafe", de: "Dachterrasse", en: "Rooftop café" },
  "tray.scene.cay": { tr: "Çay evi", de: "Teehaus", en: "Tea house" },
  "tray.scene.tatli": { tr: "Tatlıcı", de: "Eisdiele", en: "Dessert parlor" },
  "tray.scene.otel": { tr: "Otel lobisi", de: "Hotellobby", en: "Hotel lobby" },
  "tray.light": { tr: "Hafif bardak", de: "Leichtes Glas", en: "Light glass" },
  "tray.heavy": { tr: "Ağır bardak", de: "Schweres Glas", en: "Heavy glass" },
  "tray.pass": { tr: "Pas geç", de: "Passen", en: "Pass" },
  "tray.passHint": { tr: "Bu elde bir hakkınız var", de: "Einmal pro Runde", en: "Once per hand" },
  "tray.passUsed": { tr: "Bu elde hakkınız bitti", de: "In dieser Runde verbraucht", en: "Used up this hand" },
  "tray.risk": {
    tr: (n: number) => `Devrilme riski %${n}`,
    de: (n: number) => `Kipprisiko ${n} %`,
    en: (n: number) => `Topple risk ${n}%`,
  },
  "tray.votedBody": { tr: "Takımın en çok seçtiği bardak tepsiye gider.", de: "Das meistgewählte Glas deines Teams kommt aufs Tablett.", en: "Your team's most picked glass goes on the tray." },
  "tray.wait": { tr: "Sıranızı bekleyin, tepsiyi izleyin", de: "Gleich seid ihr dran, behaltet das Tablett im Blick", en: "Your turn is coming, watch the tray" },
  "tray.lookAtTv": { tr: "Tepsi sallanıyor, TV'ye bak!", de: "Das Tablett wackelt, schau auf den TV!", en: "The tray is wobbling, look at the TV!" },
  "tray.onTray": { tr: "Tepside", de: "Auf dem Tablett", en: "On the tray" },
  "tray.emptyTray": { tr: "Tepsi boş, ilk bardak geliyor", de: "Noch leer, gleich kommt das erste Glas", en: "Empty for now, first glass incoming" },
  "tray.bet": { tr: "Şimdi devrilir!", de: "Jetzt kippt es!", en: "It falls now!" },
  "tray.betTerms": {
    tr: (win: number, cost: number) => `Tutarsa +${win}, tutmazsa −${cost} puan`,
    de: (win: number, cost: number) => `Richtig: +${win}, falsch: −${cost} Punkte`,
    en: (win: number, cost: number) => `Right: +${win}, wrong: −${cost} points`,
  },
  "tray.betPlaced": { tr: "İddiaya girdin", de: "Wette platziert", en: "Bet placed" },
  "tray.betWon": {
    tr: (n: number) => `İddia tuttu +${n}`,
    de: (n: number) => `Wette gewonnen +${n}`,
    en: (n: number) => `Bet won +${n}`,
  },
  "tray.betLost": {
    tr: (n: number) => `İddia tutmadı −${n}`,
    de: (n: number) => `Wette verloren −${n}`,
    en: (n: number) => `Bet lost −${n}`,
  },
  "tray.youToppled": { tr: "Tepsiyi devirdiniz!", de: "Ihr habt das Tablett gekippt!", en: "You toppled the tray!" },
  "tray.safe": { tr: "Puanınız cepte", de: "Eure Punkte sind sicher", en: "Your points are safe" },
  "dashboard.modeRaceDesc": { tr: "Dört takım, zarlar ve yıldız halkası. Rakibi üssüne yolla, iki piyonunu çekirdeğe ilk sen ulaştır!", de: "Vier Teams, Würfel und ein Sternenring. Schick die Gegner zurück zur Basis und bring beide Figuren zuerst in den Kern!", en: "Four teams, dice and a ring of stars. Send rivals back to base and get both pawns to the core first!" },
  "race.team.fire": { tr: "Ateş", de: "Feuer", en: "Fire" },
  "race.team.earth": { tr: "Toprak", de: "Erde", en: "Earth" },
  "race.team.air": { tr: "Hava", de: "Luft", en: "Air" },
  "race.team.water": { tr: "Su", de: "Wasser", en: "Water" },
  "race.introSubtitle": { tr: "Zarlı takım yarışı", de: "Das Würfelrennen der Teams", en: "The team dice race" },
  "race.introStep1": { tr: "Her tur takımına bir zar atılır", de: "Jede Runde würfelt dein Team", en: "Each round your team gets a die" },
  "race.introStep2": { tr: "Telefonda oynayacak piyonu seç", de: "Wähle am Handy die Figur", en: "Pick the pawn on your phone" },
  "race.introStep3": { tr: "Rakibin üstüne gel, üssüne yolla", de: "Triff Gegner und schick sie zur Basis", en: "Land on rivals to send them home" },
  "race.round": {
    tr: (n: number, max: number) => `Tur ${n} / ${max}`,
    de: (n: number, max: number) => `Runde ${n} / ${max}`,
    en: (n: number, max: number) => `Round ${n} / ${max}`,
  },
  "race.needPlayers": { tr: "En az 2 oyuncu gerekli", de: "Mindestens 2 Spieler nötig", en: "At least 2 players needed" },
  "race.voteNow": { tr: "Piyonunu seç!", de: "Wähl deine Figur!", en: "Pick your pawn!" },
  "race.moving": { tr: "Hamleler oynanıyor", de: "Die Züge laufen", en: "Moves in play" },
  "race.sentHome": {
    tr: (a: string, b: string) => `${a}, ${b} piyonunu üsse yolladı!`,
    de: (a: string, b: string) => `${a} schickt ${b} zurück zur Basis!`,
    en: (a: string, b: string) => `${a} sent ${b} back to base!`,
  },
  "race.six": { tr: "Altı! Bir zar daha", de: "Sechs! Noch ein Wurf", en: "Six! Roll again" },
  "race.noMove": { tr: "Hamle yok", de: "Kein Zug", en: "No move" },
  "race.reachedCore": {
    tr: (a: string) => `${a} çekirdeğe ulaştı!`,
    de: (a: string) => `${a} erreicht den Kern!`,
    en: (a: string) => `${a} reached the core!`,
  },
  "race.homeCount": {
    tr: (n: number, max: number) => `Evde ${n}/${max}`,
    de: (n: number, max: number) => `Im Kern ${n}/${max}`,
    en: (n: number, max: number) => `Home ${n}/${max}`,
  },
  "race.members": {
    tr: (n: number) => `${n} kişi`,
    de: (n: number) => `${n} Spieler`,
    en: (n: number) => `${n} players`,
  },
  "race.winner": { tr: "Kazanan takım", de: "Siegerteam", en: "Winning team" },
  "race.winners": { tr: "Kazanan takımlar", de: "Siegerteams", en: "Winning teams" },
  "race.noWinner": { tr: "Kazanan yok", de: "Kein Sieger", en: "No winner" },
  "race.playAgain": { tr: "Tekrar oyna", de: "Nochmal spielen", en: "Play again" },
  "race.backToLobby": { tr: "Lobiye dön", de: "Zur Lobby", en: "Back to lobby" },
  "race.yourTeam": { tr: "Takımın", de: "Dein Team", en: "Your team" },
  "race.yourDie": { tr: "Takımının zarı", de: "Der Würfel deines Teams", en: "Your team's die" },
  "race.pickPawn": { tr: "Hangi piyon oynasın?", de: "Welche Figur soll ziehen?", en: "Which pawn should move?" },
  "race.pawn": {
    tr: (n: number) => `Piyon ${n}`,
    de: (n: number) => `Figur ${n}`,
    en: (n: number) => `Pawn ${n}`,
  },
  "race.atBase": { tr: "Üste", de: "In der Basis", en: "At base" },
  "race.onRing": {
    tr: (n: number, max: number) => `${n}/${max} adım`,
    de: (n: number, max: number) => `Schritt ${n}/${max}`,
    en: (n: number, max: number) => `Step ${n}/${max}`,
  },
  "race.inCore": { tr: "Çekirdekte", de: "Im Kern", en: "In the core" },
  "race.hintCapture": { tr: "Rakibi üsse yollar!", de: "Schickt einen Gegner heim!", en: "Sends a rival home!" },
  "race.hintCore": { tr: "Çekirdeğe ulaşır!", de: "Erreicht den Kern!", en: "Reaches the core!" },
  "race.hintBlocked": { tr: "Oynayamaz", de: "Kann nicht ziehen", en: "Can't move" },
  "race.voted": { tr: "Oyun alındı", de: "Stimme gezählt", en: "Vote counted" },
  "race.votedBody": { tr: "Takımın en çok seçtiği piyon oynar.", de: "Die meistgewählte Figur deines Teams zieht.", en: "Your team's most picked pawn moves." },
  "race.noMoveBody": { tr: "Bu zarla oynayabilecek piyonunuz yok.", de: "Mit diesem Wurf kann keine Figur ziehen.", en: "No pawn can move with this roll." },
  "race.watchMoves": { tr: "Hamleler ana ekranda", de: "Die Züge laufen auf dem Hauptbildschirm", en: "Moves are on the main screen" },
  "race.joinNext": { tr: "Sıradaki turda takıma katılacaksın", de: "Du steigst in der nächsten Runde ein", en: "You'll join a team next round" },
  "race.getReady": { tr: "Hazırlan", de: "Mach dich bereit", en: "Get ready" },
  "race.youWon": { tr: "Takımın kazandı!", de: "Dein Team hat gewonnen!", en: "Your team won!" },
  "race.youLost": { tr: "Oyun bitti", de: "Spiel vorbei", en: "Game over" },
  "race.yourRank": {
    tr: (r: number, n: number) => `Takımın ${r}. / ${n}`,
    de: (r: number, n: number) => `Dein Team: Platz ${r} / ${n}`,
    en: (r: number, n: number) => `Your team: #${r} of ${n}`,
  },
  "dashboard.joinNight": { tr: "Geceye Katıl", de: "Am Abend teilnehmen", en: "Join the Night" },
  "dashboard.playersCount": {
    tr: (n: number) => `Oyuncular (${n})`,
    de: (n: number) => `Spieler (${n})`,
    en: (n: number) => `Players (${n})`,
  },
  "dashboard.waiting": { tr: "Bekleniyor...", de: "Warten...", en: "Waiting..." },
  "dashboard.pointsSuffix": {
    tr: (p: number) => `${p} Puan`,
    de: (p: number) => `${p} Punkte`,
    en: (p: number) => `${p} Points`,
  },
  "dashboard.startGame": { tr: "Oyun Başlat", de: "Spiel starten", en: "Start Game" },
  "dashboard.startSession": { tr: "Oturumu Başlat", de: "Session starten", en: "Start Session" },
  "dashboard.comingSoon": { tr: "ÇOK YAKINDA", de: "BALD VERFÜGBAR", en: "COMING SOON" },
  "dashboard.comingSoonBadge": { tr: "🔒 ÇOK YAKINDA", de: "🔒 BALD VERFÜGBAR", en: "🔒 COMING SOON" },
  "dashboard.modeSlingshotDesc": {
    tr: "Dokunmatik sapanı ger, falsoyu ver ve 90'a as! 3D stadyum penaltı şöleni.",
    de: "Zieh die Touch-Schleuder, gib Effet und triff in den Winkel! Das 3D-Stadion-Elfmeterschießen.",
    en: "Pull the touch slingshot, add curve, and hit the top corner! 3D stadium shootout.",
  },

  // YÖRÜNGE SAPANI — TV ve misafir telefonu
  "slingshot.title": { tr: "YÖRÜNGE SAPANI", de: "YÖRÜNGE SAPANI", en: "YÖRÜNGE SAPANI" },
  "slingshot.introEyebrow": { tr: "HENGAME STADYUM DÜELLOSU", de: "HENGAME STADION-DUELL", en: "HENGAME STADIUM DUEL" },
  "slingshot.introBody": {
    tr: "Telefonunuzdaki sapanı parmağınızla geriye doğru çekin, falso açısını verin ve TV kalesine fırlatın! 90'a asan maçın yıldızı olur!",
    de: "Zieh die Schleuder auf deinem Handy mit dem Finger zurück, gib Effet und schieß aufs TV-Tor! Wer in den Winkel trifft, ist der Star des Abends!",
    en: "Pull back the slingshot on your phone, add curve and fire at the TV goal! Hit the top corner and you're the star of the night!",
  },
  "slingshot.introReady": {
    tr: "Stadyum ışıkları açılıyor... ŞUTLARINIZI HAZIRLAYIN!",
    de: "Flutlicht an... MACHT EUCH BEREIT!",
    en: "Floodlights on... GET YOUR SHOTS READY!",
  },
  "slingshot.arenaEyebrow": { tr: "HENGAME MAÇ ÖNÜ DÜELLOSU", de: "HENGAME DUELL VOR DEM ANPFIFF", en: "HENGAME PRE-MATCH DUEL" },
  "slingshot.shooter": {
    tr: (name: string) => `${name} ŞUT ÇEKİYOR`,
    de: (name: string) => `${name} SCHIESST`,
    en: (name: string) => `${name} SHOOTS`,
  },
  "slingshot.wind": { tr: "RÜZGAR", de: "WIND", en: "WIND" },
  "slingshot.windRight": {
    tr: (speed: number) => `+${speed} m/s SAĞ`,
    de: (speed: number) => `+${speed} m/s RECHTS`,
    en: (speed: number) => `+${speed} m/s RIGHT`,
  },
  "slingshot.goals": {
    tr: (n: number) => `${n} GOL`,
    de: (n: number) => (n === 1 ? "1 TOR" : `${n} TORE`),
    en: (n: number) => (n === 1 ? "1 GOAL" : `${n} GOALS`),
  },
  "slingshot.goal": { tr: "GOOOOOL! ⚽", de: "TOOOOOR! ⚽", en: "GOOOOAL! ⚽" },
  "slingshot.goalPoints": {
    tr: (n: number) => `+${n} PUAN KAZANILDI`,
    de: (n: number) => `+${n} PUNKTE`,
    en: (n: number) => `+${n} POINTS`,
  },
  "slingshot.saved": { tr: "KALECİ UZANDI! 🧤", de: "GEHALTEN! 🧤", en: "SAVED! 🧤" },
  "slingshot.crossbar": { tr: "DİREKTEN DÖNDÜ! 💥", de: "AN DEN PFOSTEN! 💥", en: "OFF THE POST! 💥" },
  "slingshot.out": { tr: "AUTA GİTTİ 💨", de: "DANEBEN 💨", en: "WIDE 💨" },
  "slingshot.arenaHint": {
    tr: "Telefonda topu geriye doğru çek, rüzgarı ve falsoyu hesaplayıp fırlat!",
    de: "Zieh den Ball am Handy zurück, rechne Wind und Effet ein und schieß!",
    en: "Pull the ball back on your phone, factor in wind and curve, and shoot!",
  },
  "slingshot.revealEyebrow": { tr: "DÜELLO TAMAMLANDI", de: "DUELL BEENDET", en: "DUEL COMPLETE" },
  "slingshot.revealTitle": { tr: "ALTIN AYAK SIRALAMASI", de: "RANGLISTE GOLDENER SCHUH", en: "GOLDEN BOOT STANDINGS" },
  "slingshot.playAgain": { tr: "⚽ Tekrar Penaltı At", de: "⚽ Nochmal schießen", en: "⚽ Shoot again" },
  "slingshot.backToLobby": { tr: "🏠 Lobiye Dön", de: "🏠 Zur Lobby", en: "🏠 Back to lobby" },
  "slingshot.playerIntroBody": {
    tr: "Ekrana dokun, sapanı geriye doğru çek ve falsoyu vererek TV kalesine fırlat!",
    de: "Tippe aufs Display, zieh die Schleuder zurück, gib Effet und schieß aufs TV-Tor!",
    en: "Tap the screen, pull the slingshot back, add curve and fire at the TV goal!",
  },
  "slingshot.watchTv": {
    tr: "TV Ekranına Bakın — Maç Başlıyor...",
    de: "Schau auf den TV — gleich geht's los...",
    en: "Watch the TV — kick-off soon...",
  },
  "slingshot.penaltyShot": { tr: "PENALTI ŞUTU", de: "ELFMETER", en: "PENALTY SHOT" },
  "slingshot.angle": { tr: "AÇI", de: "WINKEL", en: "ANGLE" },
  "slingshot.power": { tr: "GÜÇ", de: "KRAFT", en: "POWER" },
  "slingshot.pullHint": { tr: "Topu Geriye Çek & Bırak", de: "Ball zurückziehen & loslassen", en: "Pull the ball back & release" },
  "slingshot.reloading": { tr: "Top hazırlanıyor…", de: "Ball wird geladen…", en: "Reloading…" },
  "slingshot.curveLeft": { tr: "SOL FALSO", de: "EFFET LINKS", en: "LEFT CURVE" },
  "slingshot.curveRight": { tr: "SAĞ FALSO", de: "EFFET RECHTS", en: "RIGHT CURVE" },
  "slingshot.spin": { tr: "FALSO", de: "EFFET", en: "SPIN" },
  "slingshot.playerRevealEyebrow": { tr: "PENALTI DÜELLOSU BİTTİ", de: "ELFMETERSCHIESSEN VORBEI", en: "SHOOTOUT OVER" },
  "slingshot.playerRevealTitle": { tr: "MÜKEMMEL ŞUTLAR!", de: "STARKE SCHÜSSE!", en: "GREAT SHOTS!" },
  "slingshot.yourScore": { tr: "Toplam Puanın", de: "Deine Punkte", en: "Your score" },
  "slingshot.rankingOnTv": {
    tr: "Sıralama TV ekranında gösteriliyor.",
    de: "Die Rangliste läuft auf dem TV.",
    en: "Standings are on the TV.",
  },

  // ═══════════════════════════════════════════
  // OYUN EKRANLARI — ortak
  // ═══════════════════════════════════════════
  "common.followMainScreen": { tr: "Ana Ekranı Takip Et", de: "Achte auf den Hauptbildschirm", en: "Watch the main screen" },

  // ═══════════════════════════════════════════
  // AUTH — sayfa başlıkları
  // ═══════════════════════════════════════════
  "auth.loginHeading": { tr: "SİSTEME GİRİŞ", de: "SYSTEM-ANMELDUNG", en: "SYSTEM LOGIN" },

  // ═══════════════════════════════════════════
  // PLAYER GAME — harf/tur geçiş ekranı
  // ═══════════════════════════════════════════
  "game.determiningLetter": { tr: "HARF BELİRLENİYOR...", de: "BUCHSTABE WIRD BESTIMMT...", en: "DETERMINING LETTER..." },
  "game.starting": { tr: "OYUN BAŞLIYOR!", de: "DAS SPIEL BEGINNT!", en: "GAME STARTING!" },
  "game.watchMainScreen": {
    tr: "Lütfen Ana Ekrana Bakın...",
    de: "Bitte auf den Hauptbildschirm schauen...",
    en: "Please watch the main screen...",
  },
  "game.roundHint": {
    tr: (round: number, total: number) =>
      `Tur ${round} / ${total} • Hızlı yazan ekstra bonus puan kazanır!`,
    de: (round: number, total: number) =>
      `Runde ${round} / ${total} • Wer schnell tippt, bekommt einen Extra-Bonus!`,
    en: (round: number, total: number) =>
      `Round ${round} / ${total} • Type fast for an extra bonus!`,
  },

  // ═══════════════════════════════════════════
  // WAITING ROOM (PlayerLobby — katılım sonrası bekleme ekranı)
  // ═══════════════════════════════════════════
  "waitingRoom.categoriesTitle": {
    tr: "BU TURDAKİ KATEGORİLER",
    de: "KATEGORIEN DIESER RUNDE",
    en: "THIS ROUND'S CATEGORIES",
  },
  "waitingRoom.playersConnected": {
    tr: (n: number) => `${n} oyuncu bağlandı`,
    de: (n: number) => `${n} Spieler verbunden`,
    en: (n: number) => `${n} players connected`,
  },
  "waitingRoom.timerLabel": {
    tr: (s: string) => `⏱ ${s}sn`,
    de: (s: string) => `⏱ ${s}s`,
    en: (s: string) => `⏱ ${s}s`,
  },
  "waitingRoom.roundsLabel": {
    tr: (n: string) => `🏁 ${n} tur`,
    de: (n: string) => `🏁 ${n} Runden`,
    en: (n: string) => `🏁 ${n} rounds`,
  },
  "tips.early": {
    tr: "Erken gönder → Erken bonus puan kazan!",
    de: "Früh abschicken → Frühbonus kassieren!",
    en: "Submit early → Earn an early bonus!",
  },
  "tips.uniqueBonus": {
    tr: "Benzersiz cevap → 20 puan. Ortak cevap → 10 puan.",
    de: "Einzigartige Antwort → 20 Punkte. Geteilte Antwort → 10 Punkte.",
    en: "Unique answer → 20 points. Shared answer → 10 points.",
  },
  "tips.joker": {
    tr: "JOKER ile bir kategoride puanını 2 katına çıkar.",
    de: "Verdopple mit dem JOKER deine Punkte in einer Kategorie.",
    en: "Use the JOKER to double your points in one category.",
  },
  "tips.ranking": {
    tr: "Her turda sıralama değişir. Son tura kadar mücadele et!",
    de: "Die Rangliste ändert sich jede Runde. Kämpfe bis zur letzten Runde!",
    en: "Rankings shift every round. Fight until the final round!",
  },
  "tips.validLetter": {
    tr: "Harfle başlayan her geçerli cevap sayılır.",
    de: "Jede gültige Antwort mit dem richtigen Buchstaben zählt.",
    en: "Every valid answer starting with the letter counts.",
  },

  // ═══════════════════════════════════════════
  // TUTORIAL — HOST (TV ekranı, oyun başlamadan önce)
  // ═══════════════════════════════════════════
  "tutorial.howToPlay": { tr: "Nasıl Oynanır?", de: "Spielanleitung", en: "How to Play?" },
  "tutorial.startGame": { tr: "OYUNU BAŞLAT", de: "SPIEL STARTEN", en: "START GAME" },
  "tutorial.next": { tr: "SONRAKİ", de: "WEITER", en: "NEXT" },
  "tutorial.host.scattegories.1.title": {
    tr: "HARFİ GÖR, KELİMELERİ BUL",
    de: "BUCHSTABE SEHEN, WÖRTER FINDEN",
    en: "SEE THE LETTER, FIND THE WORDS",
  },
  "tutorial.host.scattegories.1.desc": {
    tr: "Her turun başında rastgele bir harf seçilir. Amacın, o harfle başlayan ve kategorilere uygun kelimeleri en hızlı şekilde bulmak.",
    de: "Zu Beginn jeder Runde wird ein zufälliger Buchstabe gezogen. Finde so schnell wie möglich Wörter, die mit ihm beginnen und zu den Kategorien passen.",
    en: "A random letter is drawn at the start of each round. Your goal: find words starting with it that fit the categories, as fast as you can.",
  },
  "tutorial.host.scattegories.2.title": {
    tr: "KOPYA YOK, YARATICILIK ŞART",
    de: "NICHT ABSCHREIBEN, KREATIV SEIN",
    en: "NO COPYING, CREATIVITY REQUIRED",
  },
  "tutorial.host.scattegories.2.desc": {
    tr: "Başkasıyla aynı kelimeyi yazarsan az puan alırsın. Sadece sana özel, benzersiz kelimeler ekstra puan kazandırır!",
    de: "Schreibst du dasselbe Wort wie jemand anderes, gibt es weniger Punkte. Nur einzigartige Wörter bringen den Extra-Bonus!",
    en: "Writing the same word as someone else scores less. Only unique words earn the bonus!",
  },
  "tutorial.host.quiz.1.title": { tr: "BİLGİNİ KANITLA", de: "BEWEISE DEIN WISSEN", en: "PROVE YOUR KNOWLEDGE" },
  "tutorial.host.quiz.1.desc": {
    tr: "Ekranda beliren soruları oku ve en hızlı şekilde doğru şıkkı seç. Zaman daralıyor!",
    de: "Lies die Fragen auf dem Bildschirm und wähle so schnell wie möglich die richtige Antwort. Die Zeit läuft!",
    en: "Read the questions on screen and pick the right answer as fast as you can. Time is running out!",
  },
  "tutorial.host.quiz.2.title": { tr: "HIZ VE DİKKAT", de: "TEMPO UND AUFMERKSAMKEIT", en: "SPEED AND FOCUS" },
  "tutorial.host.quiz.2.desc": {
    tr: "Soru zorlaştıkça ve sen ne kadar hızlı cevaplarsan o kadar yüksek puan alırsın. Yanlış cevapta puan yok!",
    de: "Je schwerer die Frage und je schneller du antwortest, desto mehr Punkte. Für falsche Antworten gibt es nichts!",
    en: "The harder the question and the faster you answer, the more points you get. Wrong answers score nothing!",
  },
  "tutorial.host.bomb.1.title": { tr: "BOMBAYI ELİNDEN AT!", de: "WIRF DIE BOMBE WEITER!", en: "PASS THE BOMB!" },
  "tutorial.host.bomb.1.desc": {
    tr: "Bomba sana geldiğinde telefonun titrer ve ekran kızarır. Hemen kategoriye uygun bir kelime yaz ve gönder!",
    de: "Wenn die Bombe bei dir landet, vibriert dein Handy und der Bildschirm wird rot. Tippe sofort ein passendes Wort und schick es ab!",
    en: "When the bomb reaches you, your phone vibrates and the screen turns red. Type a matching word and send it, fast!",
  },
  "tutorial.host.bomb.2.title": {
    tr: "KULLANILMIŞ KELİME YASAK",
    de: "BEREITS GENUTZTE WÖRTER VERBOTEN",
    en: "NO REUSING WORDS",
  },
  "tutorial.host.bomb.2.desc": {
    tr: "Daha önce yazılan bir kelimeyi yazamazsın! Süre dolduğunda bomba kimin elindeyse bir canı gider.",
    de: "Ein bereits genanntes Wort zählt nicht! Wer die Bombe beim Ablauf der Zeit hält, verliert ein Leben.",
    en: "A word already used doesn't count! Whoever holds the bomb when time runs out loses a life.",
  },

  // ═══════════════════════════════════════════
  // TUTORIAL — PLAYER (telefon ekranı)
  // ═══════════════════════════════════════════
  "tutorial.watchBigScreen": { tr: "Dev ekrana da bakın", de: "Schaut auch auf den großen Bildschirm", en: "Watch the big screen too" },
  "tutorial.waitingHost": {
    tr: "Oyun Yöneticisi Bekleniyor...",
    de: "Warte auf den Spielleiter...",
    en: "Waiting for the host...",
  },
  "tutorial.player.scattegories.1.title": {
    tr: "KLAVYE HIZINI HAZIRLA!",
    de: "MACH DEINE TIPPFINGER BEREIT!",
    en: "GET YOUR TYPING FINGERS READY!",
  },
  "tutorial.player.scattegories.1.desc": {
    tr: "Ana ekranda harf belirdiğinde, telefonun senin oyun kumandan olacak. Panik yapma, odaklan.",
    de: "Sobald der Buchstabe auf dem Hauptbildschirm erscheint, wird dein Handy zum Controller. Keine Panik, konzentrier dich.",
    en: "When the letter appears on the main screen, your phone becomes your controller. Don't panic, focus.",
  },
  "tutorial.player.scattegories.2.title": { tr: "KUTUCUKLARI DOLDUR", de: "FÜLL DIE FELDER AUS", en: "FILL IN THE BOXES" },
  "tutorial.player.scattegories.2.desc": {
    tr: "Kategorilere uygun en ilginç kelimeleri yaz ve süre bitmeden 'GÖNDER' butonuna bas!",
    de: "Tippe die originellsten passenden Wörter und drück vor Ablauf der Zeit auf 'SENDEN'!",
    en: "Type the most interesting matching words and hit 'SEND' before time runs out!",
  },
  "tutorial.player.quiz.1.title": {
    tr: "SORU EKRANDA, CEVAP BURADA",
    de: "FRAGE AUF DEM BILDSCHIRM, ANTWORT HIER",
    en: "QUESTION ON SCREEN, ANSWER HERE",
  },
  "tutorial.player.quiz.1.desc": {
    tr: "Sorular ana ekranda (TV) görünecek. Sen telefonundan A, B, C veya D şıklarından birini seçeceksin.",
    de: "Die Fragen erscheinen auf dem Hauptbildschirm (TV). Du wählst auf deinem Handy A, B, C oder D.",
    en: "Questions appear on the main screen (TV). You pick A, B, C, or D on your phone.",
  },
  "tutorial.player.quiz.2.title": { tr: "EN HIZLI SEN TIKLA!", de: "SEI DER SCHNELLSTE!", en: "TAP FASTEST!" },
  "tutorial.player.quiz.2.desc": {
    tr: "Doğru cevabı ne kadar hızlı seçersen o kadar çok puan alırsın. Hızlı ol!",
    de: "Je schneller du die richtige Antwort wählst, desto mehr Punkte. Sei schnell!",
    en: "The faster you pick the right answer, the more points you get. Be quick!",
  },
  "tutorial.player.bomb.1.title": { tr: "BOMBA SANA GELİRSE...", de: "WENN DIE BOMBE BEI DIR LANDET...", en: "IF THE BOMB REACHES YOU..." },
  "tutorial.player.bomb.1.desc": {
    tr: "Ekranın aniden KIRMIZI olacak ve telefonun titreyecek. Panik yapma, sakin kal!",
    de: "Dein Bildschirm wird plötzlich ROT und dein Handy vibriert. Keine Panik, bleib ruhig!",
    en: "Your screen suddenly turns RED and your phone vibrates. Don't panic, stay calm!",
  },
  "tutorial.player.bomb.2.title": { tr: "HEMEN YAZ VE AT!", de: "SOFORT TIPPEN UND WEITERGEBEN!", en: "TYPE AND PASS IT ON!" },
  "tutorial.player.bomb.2.desc": {
    tr: "Kategoriye uygun, DAHA ÖNCE YAZILMAMIŞ bir kelime yaz ve BOMBAYI AT butonuna basarak kurtul!",
    de: "Tippe ein passendes, NOCH NICHT GENANNTES Wort und drück auf BOMBE WEITERGEBEN, um dich zu retten!",
    en: "Type a matching word that hasn't been used yet, then hit PASS THE BOMB to save yourself!",
  },

  // ═══════════════════════════════════════════
  // BOMB PARTY
  // ═══════════════════════════════════════════
  "bomb.category": { tr: "KATEGORİ", de: "KATEGORIE", en: "CATEGORY" },
  "bomb.activating": { tr: "BOMBA AKTİFLEŞİYOR...", de: "BOMBE WIRD SCHARF GEMACHT...", en: "ARMING BOMB..." },
  "bomb.exploded": { tr: "BOMBA PATLADI!", de: "BOMBE EXPLODIERT!", en: "BOMB EXPLODED!" },
  "bomb.livesLost": { tr: "CAN KAYBEDEN", de: "LEBEN VERLOREN", en: "LOST A LIFE" },
  "bomb.eliminated": { tr: "ELENDİ", de: "AUSGESCHIEDEN", en: "ELIMINATED" },
  "bomb.whoseTurn": { tr: "Sıra Kimde?", de: "Wer ist dran?", en: "Whose Turn?" },
  "bomb.rejectWord": {
    tr: "KELİMEYİ REDDET & CEZALANDIR",
    de: "WORT ABLEHNEN & BESTRAFEN",
    en: "REJECT WORD & PENALIZE",
  },
  "bomb.eliminatedYou": { tr: "ELENDİN", de: "DU BIST AUSGESCHIEDEN", en: "YOU'RE ELIMINATED" },
  "bomb.watchOthers": {
    tr: "Diğer oyuncuların patlamasını izle!",
    de: "Schau zu, wie die anderen hochgehen!",
    en: "Watch the others blow up!",
  },
  "bomb.changingHands": { tr: "Bomba yeni sahibine geçiyor…", de: "Die Bombe wechselt den Besitzer…", en: "The bomb is changing hands…" },
  "bomb.preparing": { tr: "BOMBA HAZIRLANIYOR", de: "BOMBE WIRD VORBEREITET", en: "PREPARING BOMB" },
  "bomb.explodedShort": { tr: "PATLADI!", de: "EXPLODIERT!", en: "EXPLODED!" },
  "bomb.watchMainScreen": {
    tr: "Lütfen dev ekrana bakınız.",
    de: "Bitte auf den großen Bildschirm schauen.",
    en: "Please watch the big screen.",
  },
  "bomb.gameOver": { tr: "OYUN BİTTİ", de: "SPIEL VORBEI", en: "GAME OVER" },
  "bomb.resultsOnScreen": { tr: "Sonuçlar ekranda!", de: "Ergebnisse auf dem Bildschirm!", en: "Results are on screen!" },
  "bomb.categoryLabel": {
    tr: (letter: string) => `Kategori: ${letter}`,
    de: (letter: string) => `Kategorie: ${letter}`,
    en: (letter: string) => `Category: ${letter}`,
  },
  "bomb.yourTurn": { tr: "BOMBA SENDE!", de: "DU HAST DIE BOMBE!", en: "YOU HAVE THE BOMB!" },
  "bomb.wordPlaceholder": { tr: "KELİME YAZ", de: "WORT EINGEBEN", en: "TYPE A WORD" },
  "bomb.typeAndThrow": {
    tr: "Geçerli bir kelime yaz ve bombayı fırlat!",
    de: "Schreib ein gültiges Wort und wirf die Bombe weiter!",
    en: "Type a valid word and throw the bomb!",
  },
  "bomb.fuse": { tr: "Fitil", de: "Zündschnur", en: "Fuse" },
  "bomb.atAnotherTable": { tr: "Bomba başka masada!", de: "Die Bombe ist an einem anderen Tisch!", en: "The bomb is at another table!" },
  "bomb.lastWord": { tr: "SON SÖYLENEN KELİME", de: "ZULETZT GESAGTES WORT", en: "LAST WORD SAID" },
  "bomb.throwing": { tr: "ATIYOR...", de: "WIRD GEWORFEN...", en: "THROWING..." },
  "bomb.throwBomb": { tr: "BOMBAYI AT!", de: "BOMBE WERFEN!", en: "THROW THE BOMB!" },
  "bomb.elsewhereLabel": { tr: "BOMBA", de: "BOMBE", en: "BOMB" },
  "bomb.elsewhere": { tr: "BAŞKASINDA", de: "BEI JEMAND ANDEREM", en: "WITH SOMEONE ELSE" },
  "bomb.waitYourTurn": {
    tr: "Sıranın sana gelmesini bekle...",
    de: "Warte, bis du dran bist...",
    en: "Wait for your turn...",
  },
  "bomb.toastWordUsed": {
    tr: "Bu kelime zaten kullanıldı!",
    de: "Dieses Wort wurde bereits verwendet!",
    en: "This word has already been used!",
  },
  "bomb.toastProfane": {
    tr: "Uygunsuz kelime kabul edilmiyor!",
    de: "Unangemessene Wörter werden nicht akzeptiert!",
    en: "Inappropriate words aren't accepted!",
  },
  "bomb.toastGibberish": {
    tr: "Gerçek bir kelime yaz!",
    de: "Schreib ein echtes Wort!",
    en: "Write a real word!",
  },
  "bomb.toastError": { tr: "Bir hata oluştu!", de: "Ein Fehler ist aufgetreten!", en: "An error occurred!" },
  "bomb.generalCategory": { tr: "GENEL", de: "ALLGEMEIN", en: "GENERAL" },
  "bomb.livesShort": {
    tr: (n: string | number) => `${n} CAN`,
    de: (n: string | number) => `${n} LEBEN`,
    en: (n: string | number) => `${n} ${Number(n) === 1 ? "LIFE" : "LIVES"}`,
  },
  "bomb.rosterTitle": {
    tr: (n: string | number) => `⚡ OYUNCULAR (${n})`,
    de: (n: string | number) => `⚡ SPIELER (${n})`,
    en: (n: string | number) => `⚡ PLAYERS (${n})`,
  },
  "bomb.rejectHint": { tr: "Bombayı geri gönderir", de: "Bombe geht zurück", en: "Sends the bomb back" },
  "bomb.wordChain": {
    tr: (n: string | number) => `🔥 KELİME ZİNCİRİ (${n})`,
    de: (n: string | number) => `🔥 WORTKETTE (${n})`,
    en: (n: string | number) => `🔥 WORD CHAIN (${n})`,
  },
  "bomb.waitingFirstWord": { tr: "İlk kelime bekleniyor…", de: "Warte auf das erste Wort…", en: "Waiting for the first word…" },

  // ═══════════════════════════════════════════
  // INTRO CINEMATICS (HostIntro + HostQuizIntro ortak "hacker" açılışı)
  // ═══════════════════════════════════════════
  "intro.howToPlay": { tr: "NASIL OYNANIR", de: "SO WIRD GESPIELT", en: "HOW TO PLAY" },
  "intro.phonesReady": { tr: "TELEFONLAR HAZIR", de: "HANDYS BEREIT", en: "PHONES READY" },
  "intro.liveBroadcast": { tr: "CANLI YAYIN", de: "LIVE ÜBERTRAGUNG", en: "LIVE BROADCAST" },
  "intro.getReady": { tr: "HAZIRLANIN // OYUN BAŞLIYOR!", de: "BEREIT MACHEN // SPIEL STARTET!", en: "GET READY // GAME STARTING!" },
  "intro.arenaTip": {
    tr: "Hedef harfle en hızlı ve özgün kelimeleri yaz, hız bonusunu kap!",
    de: "Schreibe die schnellsten und einzigartigsten Wörter, hol dir den Speed-Bonus!",
    en: "Type the fastest and most unique words, claim the speed bonus!",
  },
  "intro.quizTip": {
    tr: "Soru TV'de, şıklar telefonunda. Hızlı cevap daha çok puan getirir.",
    de: "Die Frage steht auf dem TV, die Antworten auf deinem Handy. Wer schnell antwortet, holt mehr Punkte.",
    en: "The question is on the TV, the answers on your phone. Faster answers score more.",
  },
  "intro.quiz.titleShort": { tr: "QUIZ", de: "QUIZ", en: "QUIZ" },
  "intro.quiz.step1": { tr: "Soru TV'de, şıklar telefonunda", de: "Frage auf dem TV, Antworten auf dem Handy", en: "Question on the TV, answers on your phone" },
  "intro.quiz.step2": { tr: "Hızlı cevap, daha çok puan", de: "Schnell antworten, mehr Punkte", en: "Answer fast, score more" },
  "intro.quiz.step3": { tr: "En çok puanı toplayan kazanır", de: "Wer die meisten Punkte hat, gewinnt", en: "Most points wins" },
  "intro.arena.titleShort": { tr: "ARENA", de: "ARENA", en: "ARENA" },
  "intro.arena.step1": { tr: "Her turda bir harf çıkar", de: "Jede Runde bringt einen Buchstaben", en: "Each round reveals a letter" },
  "intro.arena.step2": { tr: "Her kategoriye o harfle cevap yaz", de: "Schreib zu jeder Kategorie eine Antwort mit diesem Buchstaben", en: "Answer every category with that letter" },
  "intro.arena.step3": { tr: "Kimsenin yazmadığı cevap daha çok puan getirir", de: "Einzigartige Antworten bringen mehr Punkte", en: "Unique answers score more" },
  "intro.arena.title": { tr: "HENGAME ARENA", de: "HENGAME ARENA", en: "HENGAME ARENA" },
  "intro.arena.subtitle": { tr: "ATEŞ SERBEST", de: "FEUER FREI", en: "FIRE AT WILL" },
  "arena.spinnerProtocol": { tr: "HENGAME ARENA", de: "HENGAME ARENA", en: "HENGAME ARENA" },
  "arena.spinnerResolving": { tr: "KUANTUM ÇEKİRDEK KİLİTLENİYOR...", de: "QUANTUM-KERN WIRD GESPERRT...", en: "LOCKING QUANTUM CORE..." },
  "arena.spinnerLocked": { tr: "HEDEF HARF KİLİTLENDİ!", de: "ZIELBUCHSTABE ARRETIERT!", en: "TARGET LETTER LOCKED!" },
  "arena.progress": {
    tr: (c: string | number, total: string | number) => `${c} / ${total} Kategori Hazır`,
    de: (c: string | number, total: string | number) => `${c} / ${total} Kategorien bereit`,
    en: (c: string | number, total: string | number) => `${c} / ${total} Categories ready`,
  },
  "arena.allReady": { tr: "TÜM CEVAPLAR HAZIR! ⚡", de: "ALLE ANTWORTEN BEREIT! ⚡", en: "ALL ANSWERS READY! ⚡" },
  "arena.speedBonusActive": { tr: "HIZ BONUSU İÇİN KİLİTLE! 🚀", de: "FÜR SPEED-BONUS ARRETIEREN! 🚀", en: "LOCK IN FOR SPEED BONUS! 🚀" },
  "arena.letterMatch": { tr: "Harf Eşleşti", de: "Buchstabe passt", en: "Letter matches" },
  "arena.letterMismatch": {
    tr: (letter: string) => `"${letter}" ile başlamalı`,
    de: (letter: string) => `Muss mit "${letter}" beginnen`,
    en: (letter: string) => `Must start with "${letter}"`,
  },
  "arena.jokerActiveBadge": { tr: "2X JOKER AKTİF", de: "2X JOKER AKTIV", en: "2X JOKER ACTIVE" },
  "intro.quiz.title": { tr: "HENGAME QUIZ", de: "HENGAME QUIZ", en: "HENGAME QUIZ" },
  "intro.quiz.subtitle": { tr: "ZİHİNLER ÇARPIŞIYOR", de: "KÖPFE PRALLEN AUFEINANDER", en: "MINDS COLLIDE" },

  // ═══════════════════════════════════════════
  // QUIZ (HostQuizDisplay + PlayerQuizController)
  // ═══════════════════════════════════════════
  "quiz.title": { tr: "HENGÂME QUIZ", de: "HENGAME QUIZ", en: "HENGAME QUIZ" },
  "quiz.subtitle": { tr: "SİBER BİLGİ SAVAŞI", de: "CYBER QUIZ BATTLE", en: "CYBER QUIZ BATTLE" },
  "quiz.questionCounter": {
    tr: (c: string | number, total: string | number) => `SORU ${c} / ${total}`,
    de: (c: string | number, total: string | number) => `FRAGE ${c} / ${total}`,
    en: (c: string | number, total: string | number) => `QUESTION ${c} / ${total}`,
  },
  "quiz.questionOf": {
    tr: (c: string | number, total: string | number) => `Soru ${c} / ${total}`,
    de: (c: string | number, total: string | number) => `Frage ${c} / ${total}`,
    en: (c: string | number, total: string | number) => `Question ${c} / ${total}`,
  },
  "quiz.loading": { tr: "SORU YÜKLENİYOR...", de: "FRAGE WIRD GELADEN...", en: "LOADING QUESTION..." },
  "quiz.startTimer": { tr: "SÜREYİ BAŞLAT", de: "TIMER STARTEN", en: "START TIMER" },
  "quiz.endTimer": { tr: "SÜREYİ BİTİR", de: "TIMER BEENDEN", en: "END TIMER" },
  "quiz.correctAnswer": { tr: "DOĞRU CEVAP", de: "RICHTIGE ANTWORT", en: "CORRECT ANSWER" },
  "quiz.revealPending": { tr: "Cevaplar kilitlendi…", de: "Antworten gesperrt…", en: "Answers locked…" },
  "quiz.seeRanking": { tr: "SIRALAMAYI GÖR", de: "RANGLISTE ANZEIGEN", en: "SEE RANKING" },
  "quiz.currentRanking": { tr: "LİDER TABLOSU", de: "AKTUELLE RANGLISTE", en: "CURRENT LEADERBOARD" },
  "quiz.pts": { tr: "PUAN", de: "PKT", en: "PTS" },
  "quiz.nextQuestion": { tr: "SIRADAKİ SORU →", de: "NÄCHSTE FRAGE →", en: "NEXT QUESTION →" },
  "quiz.finishGame": { tr: "OYUNU TAMAMLA 🏆", de: "SPIEL BEENDEN 🏆", en: "FINISH GAME 🏆" },
  "quiz.champion": { tr: "HENGÂME ŞAMPİYONU", de: "HENGAME CHAMPION", en: "HENGAME CHAMPION" },
  "quiz.newGame": { tr: "YENİ OYUN BAŞLAT", de: "NEUES SPIEL STARTEN", en: "START NEW GAME" },
  "quiz.timeLeft": { tr: "Kalan süre", de: "Verbleibende Zeit", en: "Time left" },
  "quiz.watchMainScreen": {
    tr: "TV ekranına odaklan, sorular açılmak üzere!",
    de: "Schau auf den TV-Bildschirm, die Fragen starten gleich!",
    en: "Watch the TV screen, questions are about to begin!",
  },
  "quiz.getReady": { tr: "HAZIRLAN!", de: "MACH DICH BEREIT!", en: "GET READY!" },
  "quiz.answerSaved": { tr: "CEVAP KİLİTLENDİ 🔒", de: "ANTWORT GESPEICHERT 🔒", en: "ANSWER LOCKED 🔒" },
  "quiz.tapHint": {
    tr: "Cevabına dokun — doğruyu TV gösterecek.",
    de: "Tippe deine Antwort — der TV zeigt die Auflösung.",
    en: "Tap your answer — the TV shows the result.",
  },
  "quiz.lockedWait": {
    tr: "Cevabın Kilitlendi · TV Ekranını Takip Et",
    de: "Antwort eingeloggt · Schau auf den TV",
    en: "Answer Locked · Watch the TV Screen",
  },
  "quiz.speedLockBadge": {
    tr: (sec: string | number) => `⚡ ${sec}s İÇİNDE KİLİTLENDİ`,
    de: (sec: string | number) => `⚡ IN ${sec}s EINGELOGGT`,
    en: (sec: string | number) => `⚡ LOCKED IN ${sec}s`,
  },
  "quiz.result": { tr: "TUR SONUCU", de: "RUNDENERGEBNIS", en: "ROUND RESULT" },
  "quiz.ranking": { tr: "SIRALAMA", de: "RANGLISTE", en: "RANKING" },
  "quiz.followRankingOnScreen": {
    tr: "TV ekranındaki sıralamanı takip et!",
    de: "Verfolge deinen Rang auf dem Hauptbildschirm!",
    en: "Follow your rank on the main screen!",
  },
  "quiz.yourScore": { tr: "Toplam Puanın:", de: "Deine Gesamtpunkte:", en: "Your Total Score:" },
  "quiz.gameOver": { tr: "OYUN BİTTİ", de: "SPIEL VORBEI", en: "GAME OVER" },
  "quiz.finalScore": { tr: "FİNAL PUANIN", de: "ENDSTAND", en: "FINAL SCORE" },
  "quiz.liveAnswered": {
    tr: (ans: string | number, tot: string | number) => `⚡ ${ans} / ${tot} OYUNCU KİLİTLEDİ`,
    de: (ans: string | number, tot: string | number) => `⚡ ${ans} / ${tot} SPIELER BEREIT`,
    en: (ans: string | number, tot: string | number) => `⚡ ${ans} / ${tot} PLAYERS LOCKED`,
  },
  "quiz.fastestPlayer": { tr: "⚡ TURUN EN HIZLISI", de: "⚡ SCHNELLSTER DER RUNDE", en: "⚡ SPEED DEMON OF THE ROUND" },
  "quiz.funFactTitle": { tr: "💡 BİLİYOR MUYDUNUZ?", de: "💡 WUSSTEST DU SCHON?", en: "💡 DID YOU KNOW?" },
  "quiz.streakActive": {
    tr: (mult: string | number) => `🔥 ${mult}X KOMBO SERİSİ!`,
    de: (mult: string | number) => `🔥 ${mult}X COMBO-SERIE!`,
    en: (mult: string | number) => `🔥 ${mult}X COMBO STREAK!`,
  },
  "quiz.finalRoundDouble": {
    tr: "💥 FİNAL TURU: 2X ÇİFT PUAN ÇILGINLIĞI!",
    de: "💥 FINALE RUNDE: 2X DOPPELTE PUNKTE!",
    en: "💥 FINAL ROUND: 2X DOUBLE POINTS!",
  },
  "quiz.voteDistribution": { tr: "OY DAĞILIMI", de: "STIMMENVERTEILUNG", en: "VOTE BREAKDOWN" },
  "quiz.podium1st": { tr: "🥇 ŞAMPİYON", de: "🥇 CHAMPION", en: "🥇 CHAMPION" },
  "quiz.podium2nd": { tr: "🥈 İKİNCİ", de: "🥈 2. PLATZ", en: "🥈 2ND PLACE" },
  "quiz.podium3rd": { tr: "🥉 ÜÇÜNCÜ", de: "🥉 3. PLATZ", en: "🥉 3RD PLACE" },
  "quiz.badgeSpeedDemon": { tr: "⚡ Şimşek Parmak", de: "⚡ Blitz-Finger", en: "⚡ Lightning Fingers" },
  "quiz.badgeStreakMaster": { tr: "🔥 Alev Makinesi", de: "🔥 Flammen-Meister", en: "🔥 Streak Master" },
  "quiz.badgeSharpMind": { tr: "🎯 Keskin Zeka", de: "🎯 Scharfer Verstand", en: "🎯 Sharp Mind" },
  "quiz.playerCorrect": { tr: "HARİKA! DOĞRU CEVAP! 🎯", de: "PERFEKT! RICHTIGE ANTWORT! 🎯", en: "PERFECT! CORRECT ANSWER! 🎯" },
  "quiz.playerWrong": { tr: "YANLIŞ CEVAP! 💀", de: "FALSCHE ANTWORT! 💀", en: "WRONG ANSWER! 💀" },
  "quiz.speedBonus": {
    tr: (pts: string | number) => `+${pts} Hız Bonusu`,
    de: (pts: string | number) => `+${pts} Tempo-Bonus`,
    en: (pts: string | number) => `+${pts} Speed Bonus`,
  },
  "quiz.finalDouble": { tr: "💥 2X FİNAL", de: "💥 2X FINALE", en: "💥 2X FINAL" },
  "quiz.voteCount": {
    tr: (n: string | number) => `${n} oyuncu`,
    de: (n: string | number) => `${n} Spieler`,
    en: (n: string | number) => `${n} ${Number(n) === 1 ? "player" : "players"}`,
  },
  "quiz.streakFire": { tr: "ALEV", de: "FEUER", en: "ON FIRE" },
  "common.morePlayers": {
    tr: (n: string | number) => `+${n} oyuncu daha`,
    de: (n: string | number) => `+${n} weitere Spieler`,
    en: (n: string | number) => `+${n} more players`,
  },
  "quiz.waitingForTimer": { tr: "Soru TV ekranında gösteriliyor, süre başlamak üzere...", de: "Frage wird auf dem TV gezeigt, Timer startet gleich...", en: "Question is shown on TV, timer starting soon..." },

  "host.champion": { tr: "ŞAMPİYON", de: "CHAMPION", en: "CHAMPION" },
  "host.winnerPrize": { tr: "KAZANAN ÖDÜL", de: "GEWINN", en: "WINNER PRIZE" },
  "host.redTeam": { tr: "Kırmızı Takım", de: "Team Rot", en: "Red Team" },
  "host.blueTeam": { tr: "Mavi Takım", de: "Team Blau", en: "Blue Team" },
  "gameCategory.knowledge": { tr: "Bilgi", de: "Wissen", en: "Knowledge" },
  "gameCategory.reflex": { tr: "Refleks", de: "Reflex", en: "Reflex" },
  "gameCategory.team": { tr: "Takım", de: "Team", en: "Team" },
  "gameCategory.social": { tr: "Sosyal", de: "Sozial", en: "Social" },
  "gameCategory.reward": { tr: "Ödül", de: "Preis", en: "Prize" },
  "dashboard.rankUp": {
    tr: (n: number) => `${n} sıra yükseldi`,
    de: (n: number) => `${n} Plätze aufgestiegen`,
    en: (n: number) => `Up ${n} places`,
  },
  "dashboard.rankDown": {
    tr: (n: number) => `${n} sıra düştü`,
    de: (n: number) => `${n} Plätze abgerutscht`,
    en: (n: number) => `Down ${n} places`,
  },
  "dashboard.step1": { tr: "ADIM 1", de: "SCHRITT 1", en: "STEP 1" },
  "dashboard.joinTitle": { tr: "Oyuna katıl", de: "Spiel beitreten", en: "Join the game" },
  "dashboard.joinBody": {
    tr: "Telefonunun kamerasıyla QR kodu okut ya da oda kodunu gir.",
    de: "Scanne den QR-Code mit deiner Handykamera oder gib den Raum-Code ein.",
    en: "Scan the QR code with your phone camera or enter the room code.",
  },
  "dashboard.rewardsNeedStaff": {
    tr: "Ödüller kapalı: bu TV mekan hesabıyla giriş yapmadı",
    de: "Prämien aus: Dieser TV ist nicht mit dem Betriebskonto angemeldet",
    en: "Rewards off: this TV isn't signed in with the venue account",
  },
  "dashboard.kioskExit": { tr: "Çıkmak için ekrana dokunun", de: "Zum Beenden auf den Bildschirm tippen", en: "Tap the screen to exit" },
  "host.step2": { tr: "ADIM 2: ", de: "SCHRITT 2: ", en: "STEP 2: " },
  "host.selectGame": { tr: "OYUN SEÇ", de: "SPIEL WÄHLEN", en: "SELECT GAME" },
  "host.joinGame": { tr: "Oyuna Katıl", de: "Spiel Beitreten", en: "Join Game" },
  "host.login": { tr: "GİRİŞ YAP", de: "ANMELDEN", en: "LOGIN" },
  "host.word": { tr: "KELİME", de: "WORT", en: "WORD" },
  "host.luck": { tr: "ŞANS", de: "GLÜCK", en: "LUCK" },
  "host.red": { tr: "KIRMIZI", de: "ROT", en: "RED" },
  "host.blue": { tr: "MAVİ", de: "BLAU", en: "BLUE" },

  // ═══════════════════════════════════════════
  // PLAYER REVIEW (cevap gönderim/inceleme bekleme ekranı)
  // ═══════════════════════════════════════════
  "playerReview.title": { tr: "DEĞERLENDİRME", de: "AUSWERTUNG", en: "REVIEW" },
  "playerReview.answersSent": { tr: "Cevaplar Gönderildi", de: "Antworten gesendet", en: "Answers Sent" },
  "playerReview.reviewing": { tr: "Cevaplanır İnceleniyor...", de: "Antworten werden geprüft...", en: "Reviewing answers..." },
  "playerReview.dataTransferred": { tr: "VERİ AKTARILDI", de: "DATEN ÜBERTRAGEN", en: "DATA TRANSFERRED" },
  "playerReview.watchMainScreen": {
    tr: "Lütfen ana ekranı takip ediniz.",
    de: "Bitte den Hauptbildschirm im Blick behalten.",
    en: "Please keep an eye on the main screen.",
  },

  // ═══════════════════════════════════════════
  // PLAYER STANDINGS (mobil sıralama ekranı)
  // ═══════════════════════════════════════════
  "playerStandings.ranking": { tr: "SIRA", de: "RANG", en: "RANKING" },
  "playerStandings.score": { tr: "PUAN", de: "PUNKTE", en: "SCORE" },
  "playerStandings.leaderboard": { tr: "LİDERLİK TABLOSU", de: "RANGLISTE", en: "LEADERBOARD" },
  "playerStandings.watchMainScreen": {
    tr: "Lütfen ana ekranı takip ediniz.",
    de: "Bitte den Hauptbildschirm im Blick behalten.",
    en: "Please keep an eye on the main screen.",
  },

  // ═══════════════════════════════════════════
  // PLAYER PLAYING (cevap giriş ekranı ek metinler)
  // ═══════════════════════════════════════════
  "game.inputPlaceholder": {
    tr: (letter: string) => `${letter} ile başlayan...`,
    de: (letter: string) => `Beginnt mit ${letter}...`,
    en: (letter: string) => `Starting with ${letter}...`,
  },
  "game.jokerLabel": { tr: "JOKER (x2)", de: "JOKER (x2)", en: "JOKER (x2)" },
  "game.adBreakTitle": { tr: "REKLAM ARASI", de: "WERBEPAUSE", en: "AD BREAK" },
  "game.adBreakDesc": {
    tr: "Sponsorumuzdan kısa bir mesaj, lütfen ana ekrana bakın",
    de: "Kurze Nachricht von unserem Sponsor, bitte schauen Sie auf den Hauptbildschirm",
    en: "A short message from our sponsor, please look at the main screen",
  },

  // ═══════════════════════════════════════════
  // HOST PLAYING (TV süre bitiş ve grid ek metinler)
  // ═══════════════════════════════════════════
  "playing.timeUp": { tr: "SÜRE BİTTİ", de: "ZEIT ABGELAUFEN", en: "TIME'S UP" },

  // ═══════════════════════════════════════════
  // HOST LOBBY (countdown ekranı metinleri)
  // ═══════════════════════════════════════════
  "hostLobby.countdownTitle": {
    tr: "Oyun Birazdan Başlıyor",
    de: "Das Spiel beginnt gleich",
    en: "Game Starting Soon",
  },
  "hostLobby.joinWithCode": { tr: "Kodla Katıl", de: "Mit Code beitreten", en: "Join with Code" },
  "hostLobby.wait5min": { tr: "5 Dk Bekle", de: "5 Min warten", en: "Wait 5 Min" },
  "hostLobby.wait10min": { tr: "10 Dk Bekle", de: "10 Min warten", en: "Wait 10 Min" },
  "hostLobby.waitingRoom": { tr: "Bekleme salonu", de: "Warteraum", en: "Waiting room" },
  "hostLobby.minutes": {
    tr: (n: string | number) => `${n} dk`,
    de: (n: string | number) => `${n} Min`,
    en: (n: string | number) => `${n} min`,
  },
  "lobby.quickPresets": { tr: "Hazır setler", de: "Schnellauswahl", en: "Quick presets" },

  // ═══════════════════════════════════════════
  // 404 ve yönetim ekranlarının kapısı
  // ═══════════════════════════════════════════
  "notFound.title": { tr: "Sayfa bulunamadı", de: "Seite nicht gefunden", en: "Page not found" },
  "notFound.body": {
    tr: "Aradığın sayfa taşınmış ya da hiç var olmamış olabilir.",
    de: "Die Seite wurde verschoben oder hat nie existiert.",
    en: "The page may have moved or never existed.",
  },
  "admin.venueTitle": { tr: "Mekan Ayarları", de: "Location-Einstellungen", en: "Venue Settings" },
  "admin.rewardsTitle": { tr: "Ödül Doğrula", de: "Prämie prüfen", en: "Verify Reward" },
  "admin.reportTitle": { tr: "Gecelik Rapor", de: "Abendbericht", en: "Nightly Report" },
  "staff.loginRequired": {
    tr: "Bu ekran yalnızca işletme hesabıyla giriş yapıldığında açılır.",
    de: "Diese Seite ist nur mit dem Betriebskonto zugänglich.",
    en: "This screen opens only when signed in with a venue account.",
  },
  "staff.thisAccount": { tr: "Bu hesap", de: "Dieses Konto", en: "This account" },
  "staff.notStaff": {
    tr: "bir işletme personeli hesabı değil. Yönetim ekranları yalnızca mekan sahibinin yetkilendirdiği hesaplara açık.",
    de: "ist kein Personalkonto. Die Verwaltung steht nur Konten offen, die der Betreiber freigeschaltet hat.",
    en: "is not a staff account. Admin screens are open only to accounts the venue owner has authorised.",
  },
  "staff.ownerHint": {
    tr: "Mekan sahibiyseniz: Firebase Console → Firestore → staff koleksiyonuna bu hesabın kimliğiyle bir doküman ekleyin.",
    de: "Als Betreiber: Firebase Console → Firestore → in der Sammlung staff ein Dokument mit der Kennung dieses Kontos anlegen.",
    en: "If you own the venue: Firebase Console → Firestore → add a document with this account's ID to the staff collection.",
  },

  // ═══════════════════════════════════════════
  // HOST HEADER (reklam arası butonu)
  // ═══════════════════════════════════════════
  "hostHeader.adBreak": { tr: "Reklam Arası", de: "Werbepause", en: "Ad Break" },

  // ═══════════════════════════════════════════
  // HOST AD BREAK (sponsor ve skip butonları)
  // ═══════════════════════════════════════════
  "adBreak.sponsor": { tr: "Sponsor", de: "Sponsor", en: "Sponsor" },
  "adBreak.skip": { tr: "Geç (Skip)", de: "Überspringen (Skip)", en: "Skip" },

  // ═══════════════════════════════════════════
  // HOST DISPLAY (oyun bitirme onay diyaloğu)
  // ═══════════════════════════════════════════
  "host.confirmEndGame": {
    tr: "Oyunu şimdi bitirmek istediğinize emin misiniz? (Tüm sonuçlar toplanıp şampiyon ekranına geçilecek)",
    de: "Möchten Sie das Spiel wirklich jetzt beenden? (Alle Ergebnisse werden gesammelt und der Champion-Bildschirm wird angezeigt)",
    en: "Are you sure you want to end the game now? (All results will be tallied and the champion screen will be shown)",
  },

  // ═══════════════════════════════════════════
  // GAME SETTINGS MODAL (HIGH READABILITY & CLARITY)
  // ═══════════════════════════════════════════
  "gameSettings.presets": { tr: "📁 HIZLI KATEGORİ ŞABLONLARI", de: "📁 KATEGORIE-VORLAGEN", en: "📁 CATEGORY PRESETS" },
  "gameSettings.categories": { tr: "✍️ KATEGORİLER (VİRGÜLLE AYIRIN)", de: "✍️ KATEGORIEN (KOMMAGETRENNT)", en: "✍️ CATEGORIES (COMMA-SEPARATED)" },
  "gameSettings.roundTime": { tr: "⏱️ TUR SÜRESİ", de: "⏱️ RUNDENDAUER", en: "⏱️ ROUND DURATION" },
  "gameSettings.totalRounds": { tr: "🔄 TUR SAYISI", de: "🔄 RUNDENANZAHL", en: "🔄 TOTAL ROUNDS" },
  "gameSettings.roundsSuffix": { tr: "Tur", de: "Runden", en: "Rounds" },
  "gameSettings.secondsSuffix": { tr: "Sn", de: "Sek", en: "Sec" },
  "gameSettings.quizPool": { tr: "🎯 SORU KATEGORİLERİ", de: "🎯 FRAGEN-KATEGORIEN", en: "🎯 QUESTION CATEGORIES" },
  "gameSettings.quizQuestionsCount": { tr: "❓ SORU SAYISI", de: "❓ ANZAHL DER FRAGEN", en: "❓ NUMBER OF QUESTIONS" },
  "gameSettings.quizQuestionsSuffix": { tr: "Soru", de: "Fragen", en: "Questions" },
  "gameSettings.quizTimePerQuestion": { tr: "⏱️ CEVAP SÜRESİ", de: "⏱️ ANTWORTZEIT PRO FRAGE", en: "⏱️ TIME PER QUESTION" },
  "gameSettings.trayScene": { tr: "MEKÂN", de: "ORT", en: "VENUE" },
  "gameSettings.startSession": { tr: "OYUNU BAŞLAT", de: "SPIEL STARTEN", en: "START GAME" },
  "gameSettings.cancel": { tr: "İPTAL", de: "ABBRECHEN", en: "CANCEL" },

  // ═══════════════════════════════════════════
  // B2B MARKETING (PITCH PAGE)
  // ═══════════════════════════════════════════
  "b2b.heroTitle": { 
    tr: "Mekanınızın Eğlence Potansiyelini Katlayın", 
    de: "Maximieren Sie das Unterhaltungspotenzial Ihrer Location", 
    en: "Maximize Your Venue's Entertainment Potential" 
  },
  "b2b.heroSubtitle": {
    tr: "Müşterilerinizin içeride geçirdiği süreyi (Dwell Time) eşsiz bir dijital deneyimle artırın. Sipariş oranlarınızı ve müşteri sadakatini katlayın.",
    de: "Erhöhen Sie die Verweildauer (Dwell Time) Ihrer Gäste mit einem einzigartigen digitalen Erlebnis. Steigern Sie Ihre Bestellraten und Kundenbindung.",
    en: "Increase your guests' dwell time with a unique digital experience. Multiply your order rates and customer loyalty."
  },
  "b2b.problemTitle": { tr: "PROBLEM", de: "DAS PROBLEM", en: "THE PROBLEM" },
  "b2b.problemDesc": {
    tr: "Misafirler kısa süre vakit geçirip telefonlarına bakıyor ve mekandan erken ayrılıyorlar.",
    de: "Gäste verbringen wenig Zeit, schauen auf ihre Handys und verlassen die Location frühzeitig.",
    en: "Guests spend little time, look at their phones, and leave the venue early."
  },
  "b2b.solutionTitle": { tr: "ÇÖZÜM: HENGAME", de: "DIE LÖSUNG: HENGAME", en: "THE SOLUTION: HENGAME" },
  "b2b.solutionDesc": {
    tr: "Televizyonlarınızı dev bir interaktif oyun konsoluna dönüştürün. Müşterileriniz sadece kendi telefonlarından (uygulama indirmeden) oyuna dahil olur.",
    de: "Verwandeln Sie Ihre Fernseher in eine riesige interaktive Spielekonsole. Ihre Gäste nehmen einfach mit ihren eigenen Smartphones teil (ohne App-Download).",
    en: "Transform your TVs into a giant interactive game console. Guests join simply using their own smartphones (no app download)."
  },
  "b2b.feature1Title": { tr: "🚫 UYGULAMA İNDİRMEK YOK", de: "🚫 KEIN APP-DOWNLOAD", en: "🚫 NO APP DOWNLOAD" },
  "b2b.feature1Desc": {
    tr: "Misafirler masalarındaki veya TV'deki QR kodu okutarak anında oyuna başlar.",
    de: "Gäste scannen den QR-Code auf ihren Tischen oder am TV und spielen sofort mit.",
    en: "Guests scan the QR code on their tables or on the TV and start playing instantly."
  },
  "b2b.feature2Title": { tr: "⚡ GERÇEK ZAMANLI SENKRONİZASYON", de: "⚡ ECHTZEIT-SYNCHRONISATION", en: "⚡ REAL-TIME SYNCHRONIZATION" },
  "b2b.feature2Desc": {
    tr: "Milisaniyelik hızla tüm ekranlar senkronize çalışır. %100 bulut tabanlı altyapı.",
    de: "Alle Bildschirme synchronisieren sich in Millisekunden. 100% cloudbasierte Infrastruktur.",
    en: "All screens synchronize in milliseconds. 100% cloud-based infrastructure."
  },
  "b2b.feature3Title": { tr: "📺 HER TV'YE UYUMLU", de: "📺 KOMPATIBEL MIT JEDEM TV", en: "📺 COMPATIBLE WITH ANY TV" },
  "b2b.feature3Desc": {
    tr: "Sadece bir internet bağlantısı ve Chromecast veya Smart TV tarayıcısı yeterlidir.",
    de: "Alles was Sie brauchen ist eine Internetverbindung und einen Chromecast oder Smart TV-Browser.",
    en: "All you need is an internet connection and a Chromecast or Smart TV browser."
  },
  "b2b.roiTitle": { tr: "YATIRIM GETİRİSİ (ROI)", de: "RETURN ON INVESTMENT (ROI)", en: "RETURN ON INVESTMENT (ROI)" },
  "b2b.roiDesc": {
    tr: "Oyuncular arası rekabet, mekana bağlılığı ve ekstra siparişleri tetikler.",
    de: "Der Wettbewerb zwischen den Spielern fördert die Kundenbindung und löst zusätzliche Bestellungen aus.",
    en: "Competition between players fosters loyalty and triggers extra orders."
  },
  "b2b.ctaButton": { tr: "DEMO RANDEVUSU İSTE", de: "DEMO-TERMIN VEREINBAREN", en: "REQUEST A DEMO" }
} as const;

export type TranslationKey = keyof typeof translations;
type TranslationValue = string | ((...args: (string | number)[]) => string);

// ───────── STATE MANAGEMENT ─────────
// Açılış varsayılanı Almanca: bu ürün önce Almanya'daki mekanlara
// pazarlanıyor, host/oyuncu ilk açılışta ekstra tıklama yapmadan kendi
// dilini görmeli. Daha önce ziyaret edip başka bir dil seçmiş kullanıcının
// tercihi localStorage'dan (varsa) önceliklidir.
const DEFAULT_LOCALE: Locale = "de";

let currentLocale: Locale = DEFAULT_LOCALE;
try {
  if (typeof window !== "undefined" && typeof localStorage !== "undefined" && typeof localStorage.getItem === "function") {
    const saved = localStorage.getItem("alaz_neon_locale") as Locale | null;
    if (saved) currentLocale = saved;
  }
} catch {
  // localStorage access may fail in restricted/test environments
}

// index.html varsayılan olarak lang="tr" ile geliyor; açılış dili farklıysa
// (artık Almanca) burada anında düzeltiyoruz. Kullanıcı daha önce başka bir
// dil seçtiyse açılışta onu yansıtır (bkz. setLocale'deki not).
if (typeof window !== "undefined" && typeof document !== "undefined") {
  document.documentElement.lang = currentLocale;
}

export function getLocale(): Locale {
  return currentLocale;
}

// `LanguageSwitcher` artık host header'dan oyuncu katılım ekranına kadar
// birçok yerde, HER SEFERİNDE KENDİ useLocale() çağrısıyla kullanılıyor.
// Eskiden useLocale() dili düz bir useState ile tutuyordu — bir bileşenin
// switchLocale çağırması yalnızca KENDİ yerel state'ini güncelliyordu,
// aynı sayfadaki BAŞKA bir useLocale() örneği (asıl çevrilen metni basan
// bileşen) bundan habersiz kalıp yeniden render olmuyordu: dil değişiyor
// gibi görünüyor ama ekrandaki metin eskisi kalıyordu. Bu dinleyici listesi
// useLocale()'in useSyncExternalStore ile paylaşılan tek bir kaynağa
// abone olmasını sağlıyor — DatabaseStatus.tsx'teki navigator.onLine
// deseniyle aynı çözüm.
const listeners = new Set<() => void>();

export function subscribeLocale(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function setLocale(locale: Locale): void {
  currentLocale = locale;
  try {
    if (typeof window !== "undefined" && typeof localStorage !== "undefined" && typeof localStorage.setItem === "function") {
      localStorage.setItem("alaz_neon_locale", locale);
    }
    if (typeof document !== "undefined") {
      // <html lang> arayüz için kozmetik değil: CSS `text-transform: uppercase`
      // dile göre çalışıyor ve arayüz büyük harf ağırlıklı. Yanlış dilde
      // "Giriş" → "GIRIŞ" (noktasız I) çıkıyor, Türkçede doğrusu "GİRİŞ".
      document.documentElement.lang = locale;
    }
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((callback) => callback());
}

/**
 * Get a translated string by key.
 * Supports both plain strings and function-based translations for interpolation.
 */
export function t(key: TranslationKey, ...args: (string | number)[]): string {
  const entry = translations[key];
  if (!entry) {
    // Kod tabanında `t("bir.anahtar", "Yedek Metin")` deseni yaygın: çağıran
    // taraf ikinci argümanı YEDEK metin sanıyor, oysa o interpolasyon
    // argümanı. Anahtar tanımlıyken zararsız, ama bir yazım hatasında ekrana
    // ham anahtar ("player.unityTitle") basılırdı. Niyete uyuyoruz: anahtar
    // yoksa ve metin bir yedek verilmişse onu döndür.
    const fallback = args[0];
    return typeof fallback === "string" ? fallback : key;
  }

  const val = entry[currentLocale] as TranslationValue;
  if (typeof val === "function") {
    return val(...args);
  }
  return val;
}

// Expose for reactive React usage
export const i18n = { t, getLocale, setLocale };
