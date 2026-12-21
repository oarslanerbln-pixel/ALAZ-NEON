#!/bin/bash
# SON BARDAK garson sesleri (ElevenLabs, Veyzel, Eleven v4) → public/tray/ses.
# Kullanım: ses_isle.sh <ham klasörü>   (dosyalar: <replik>.<tr|de|en>.mp3)
# Baştaki/sondaki sessizlik kırpılır, ses -16 LUFS'e çekilir, mono 64 kbps.
set -euo pipefail
OUT="$(dirname "$0")/../../public/tray/ses"
mkdir -p "$OUT"
for f in "$1"/*.mp3; do
  ffmpeg -v error -y -i "$f" -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11" \
    -ac 1 -ar 44100 -b:a 64k "$OUT/$(basename "$f")"
done
ls "$OUT" | wc -l
