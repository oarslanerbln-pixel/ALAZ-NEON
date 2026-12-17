"""SON BARDAK bardakları: saydam arka planlı görseli sahnenin ışığına uydurur.

Kullanım: python scripts/blender/bardak_isle.py <ham klasörü> public/tray
Girdi <ham>/<ad>.png (RGBA), çıktı <ad>.webp. TV tepside, telefon seçim
düğmesinde aynı dosyayı kullanır. Gerekenler: pillow, numpy, scipy.
"""

import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC, OUT = sys.argv[1:3]
# ad: (renksiz camın saydamlığı, bu yüksekliğin altı opak — porselen tabak)
DRINKS = {"cay": (0.6, 0.62), "kahve": (0.0, 0.0), "kokteyl": (0.6, 1.0), "uzun": (0.6, 1.0), "kadeh": (0.6, 1.0), "kristal": (0.7, 1.0)}
HEIGHT = 420


def blur(mask, radius):
    return np.asarray(Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))) / 255


for name, (glass, solid_from) in DRINKS.items():
    a = np.asarray(Image.open(f"{SRC}/{name}.png").convert("RGBA")).astype(float) / 255
    rgb, opaque = a[..., :3], a[..., 3] > 0.5
    high, low = rgb.max(-1), rgb.min(-1)
    sat = (high - low) / (high + 1e-4)
    if name == "cay":  # Donuk buhar lekesi: bardağın üstünde kalan renksiz parça.
        rows = np.arange(len(a))[:, None] / len(a)
        opaque = opaque & ~((rows < 0.245) & (sat < 0.25))
    # Kenardaki kırıntılar gider, yalnız en büyük parça kalır.
    parts, count = ndimage.label(opaque)
    body = parts == 1 + np.argmax(ndimage.sum(opaque, parts, range(1, count + 1)))
    body = ndimage.binary_erosion(ndimage.binary_opening(body, iterations=2), iterations=2)
    ys, xs = np.where(body)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    depth = np.clip((np.arange(len(a))[:, None] - y0) / (y1 - y0), 0, 1)

    clear = blur(np.clip((0.30 - sat) / 0.22, 0, 1) * (depth < solid_from), 2)
    shine = np.clip((high - 0.90) / 0.10, 0, 1)
    if name == "kokteyl":  # Köpük renksiz ama opak.
        clear = clear * (depth > 0.5)
    alpha = blur(body, 1.6) * (1 - clear * (1 - shine) * glass)
    warm = rgb ** 1.18 * np.array([1.0, 0.90, 0.76]) * (1.06 - 0.30 * depth)[..., None]

    out = np.dstack([np.clip(warm, 0, 1) * alpha[..., None], alpha])[y0:y1, x0:x1].astype(np.float32)
    size = (round((x1 - x0) * HEIGHT / (y1 - y0)), HEIGHT)
    out = np.dstack([np.asarray(Image.fromarray(out[..., c]).resize(size, Image.LANCZOS)) for c in range(4)]).clip(0, 1)
    out[..., :3] = (out[..., :3] / np.maximum(out[..., 3:], 1e-4)).clip(0, 1)
    Image.fromarray((out * 255).round().astype(np.uint8)).save(f"{OUT}/{name}.webp", quality=88, method=6)
    print(name, size)
