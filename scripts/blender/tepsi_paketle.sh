#!/usr/bin/env bash
# SON BARDAK çizimlerini TV varlıklarına çevirir.
# Kullanım: tepsi_paketle.sh <katman klasörü> <devril klasörü>
# Çıktı: public/tray/*.webp, public/tray/devril.mp4, src/components/tray/trayLayers.ts
set -euo pipefail
K=$1 D=$2 OUT=public/tray
mkdir -p "$OUT" src/components/tray
for f in "$K"/*.png; do
  n=$(basename "$f" .png); q=82
  case $n in garson*) n=${n/+/p}; n=${n/-/m} ;; esac
  ffmpeg -hide_banner -loglevel error -y -i "$f" -c:v libwebp -quality $q -compression_level 6 "$OUT/$n.webp"
done
ffmpeg -hide_banner -loglevel error -y -framerate 24 -i "$D/d%03d.png" -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -movflags +faststart -an "$OUT/devril.mp4"
{
  echo "/** Çizimle birlikte üretilir (scripts/blender/tepsi_paketle.sh); elle değiştirme. */"
  echo "export const TRAY_LAYERS = $(cat "$K/katman.json");"
} > src/components/tray/trayLayers.ts
du -sh "$OUT"
