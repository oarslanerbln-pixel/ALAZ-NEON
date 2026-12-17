#!/usr/bin/env bash
# SON BARDAK çizimlerini oyun varlıklarına çevirir.
# Kullanım: tepsi_paketle.sh <katman klasörü> <ham bardak klasörü> <bar.jpg>
# Çıktı: public/tray/*.webp ve src/components/tray/trayLayers.ts
set -euo pipefail
K=$1 DRINKS=$2 BAR=$3 OUT=public/tray HERE=$(dirname "$0")
mkdir -p "$OUT" src/components/tray
rm -f "$OUT"/*
for f in "$K"/*.png; do
  n=$(basename "$f" .png)
  case $n in garson*) n=${n/+/p}; n=${n/-/m} ;; esac
  ffmpeg -hide_banner -loglevel error -y -i "$f" -c:v libwebp -quality 82 -compression_level 6 "$OUT/$n.webp"
done
python "$HERE/bardak_isle.py" "$DRINKS" "$OUT"
python "$HERE/telefon_gorsel.py" "$BAR" "$K/garson+0.png" "$OUT"
{
  echo "/** Çizimle birlikte üretilir (scripts/blender/tepsi_paketle.sh); elle değiştirme. */"
  echo "export const TRAY_LAYERS = $(cat "$K/katman.json");"
} > src/components/tray/trayLayers.ts
du -sh "$OUT"
