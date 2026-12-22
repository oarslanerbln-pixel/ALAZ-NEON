#!/bin/bash
# Kısa ses efektleri (ElevenLabs Sound Effects) → public/audio/sfx.
# Kullanım: efekt_isle.sh <ham dosya> <ad>
# Baştaki sessizlik kırpılır (vuruş anında başlasın), kuyruk doğal kalır ve
# kısa bir sönümle biter; tepe -3 dB'ye çekilir, mono 96 kbps.
set -euo pipefail
OUT="$(dirname "$0")/../../public/audio/sfx"
mkdir -p "$OUT"
TMP="$(mktemp --suffix=.wav)"
ffmpeg -v error -y -i "$1" -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,afade=t=in:d=0.12,areverse" -ac 1 -ar 44100 "$TMP"
PEAK="$(ffmpeg -i "$TMP" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p')"
GAIN="$(awk -v p="$PEAK" 'BEGIN { printf "%.1f", -3 - p }')"
ffmpeg -v error -y -i "$TMP" -af "volume=${GAIN}dB" -b:a 96k "$OUT/$2.mp3"
rm -f "$TMP"
printf "%s %ss\n" "$2" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$2.mp3")"
