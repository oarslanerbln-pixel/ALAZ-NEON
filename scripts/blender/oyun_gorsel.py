"""SON DİLİM tatlıları: saydam arka planlı görseli kırpar, küçültür.

Kullanım: python scripts/blender/oyun_gorsel.py <ham klasörü> public
Girdi <ham>/tatli-0..8.png (RGBA; Meshy text_to_image).
Çıktı public/dilim/tatli-<n>.webp.
Gerekenler: pillow, numpy, scipy.
"""

import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SRC, OUT = sys.argv[1:3]
# ad: (çıktı, en uzun kenar px)
ITEMS = {f"tatli-{n}": (f"dilim/tatli-{n}", 480) for n in range(9)}

for name, (target, size) in ITEMS.items():
    img = Image.open(f"{SRC}/{name}.png").convert("RGBA")
    a = np.asarray(img).copy()
    opaque = a[..., 3] > 128
    # Kenardaki kırıntılar gider: yalnız en büyük parça ve ona değenler kalır.
    parts, count = ndimage.label(ndimage.binary_dilation(opaque, iterations=6))
    body = parts == 1 + np.argmax(ndimage.sum(opaque, parts, range(1, count + 1)))
    a[~body, 3] = 0
    # Kesim kenarındaki açık gri saçak: kenarı bir piksel içeri al.
    edge = ndimage.binary_erosion(a[..., 3] > 128, iterations=1)
    a[..., 3] = np.where(edge, a[..., 3], (a[..., 3] * 0.35).astype(np.uint8))
    ys, xs = np.where(a[..., 3] > 16)
    out = Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    out.thumbnail((size, size), Image.LANCZOS)
    os.makedirs(os.path.dirname(f"{OUT}/{target}"), exist_ok=True)
    out.save(f"{OUT}/{target}.webp", quality=88, method=6)
    print(name, out.size, os.path.getsize(f"{OUT}/{target}.webp") // 1024, "KB")
