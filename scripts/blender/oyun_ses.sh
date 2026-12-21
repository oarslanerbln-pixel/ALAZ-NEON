#!/bin/bash
# Oyun sunucusu replikleri (ElevenLabs, Veyzel, Eleven v4) → public/<oyun>/ses.
# Kullanım: oyun_ses.sh <ham klasörü>
#   dosyalar: <oyun>.<replik>.<tr|de|en>.mp3 (oyun: dilim, isik, akil, fark)
# Baştaki/sondaki sessizlik kırpılır, ses -16 LUFS'e çekilir, mono 64 kbps.
set -euo pipefail
PUB="$(dirname "$0")/../../public"
for f in "$1"/*.mp3; do
  name="$(basename "$f")"
  mkdir -p "$PUB/${name%%.*}/ses"
  ffmpeg -v error -y -i "$f" -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" \
    -ac 1 -ar 44100 -b:a 64k "$PUB/${name%%.*}/ses/${name#*.}"
done
du -sh "$PUB"/{dilim,isik,akil,fark}/ses
