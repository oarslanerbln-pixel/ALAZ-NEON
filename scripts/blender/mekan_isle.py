"""SON BARDAK mekânları (Google Flow görselleri) → TV, telefon ve seçim küçüğü.

Kullanım: python scripts/blender/mekan_isle.py <mekân klasörü> public/tray
Klasörde her mekân için <ad>.jpg (cati, cay, tatli, otel). Çıktı:
mekan-<ad>.webp (TV, 1920×1080), telefon-<ad>.webp (720×1280),
mekan-<ad>-kucuk.webp (ayar penceresi, 480×270).
"""

import sys
from pathlib import Path

from PIL import Image, ImageFilter

src, out = Path(sys.argv[1]), Path(sys.argv[2])


def cover(img: Image.Image, w: int, h: int) -> Image.Image:
    k = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    left, top = (img.width - w) // 2, (img.height - h) // 2
    return img.crop((left, top, left + w, top + h))


for path in sorted(src.glob("*.jpg")):
    name = path.stem
    img = Image.open(path).convert("RGB")
    # Garson önde keskin kalsın: salon hafif flu (alan derinliği).
    cover(img, 1920, 1080).filter(ImageFilter.GaussianBlur(1.2)).save(out / f"mekan-{name}.webp", quality=78, method=6)
    cover(img, 720, 1280).filter(ImageFilter.GaussianBlur(1.5)).save(out / f"telefon-{name}.webp", quality=72, method=6)
    cover(img, 480, 270).save(out / f"mekan-{name}-kucuk.webp", quality=74, method=6)
    print(name, img.size)
