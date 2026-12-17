"""SON BARDAK telefon görselleri: bar (bekleme ekranları) ve barın ardındaki garson.

Kullanım: python scripts/blender/telefon_gorsel.py <bar.jpg> <garson+0.png> public/tray
Bardaklar public/tray/*.webp'ten gelir (önce bardak_isle.py).
"""

import sys

from PIL import Image, ImageDraw, ImageFilter

bar_path, waiter_path, out = sys.argv[1:4]
W, H = 720, 1280
bar = Image.open(bar_path).convert("RGB")
k = max(W / bar.width, H / bar.height)
bar = bar.resize((round(bar.width * k), round(bar.height * k)), Image.LANCZOS)
left = (bar.width - W) // 2
bar = bar.crop((left, 0, left + W, H))
bar.filter(ImageFilter.GaussianBlur(1.5)).save(f"{out}/telefon-bar.webp", quality=72, method=6)

waiter = Image.open(waiter_path).convert("RGBA")
for name, x, base, height in [("uzun", 395, 925, 190), ("kadeh", 600, 925, 170), ("kristal", 495, 985, 150)]:
    drink = Image.open(f"{out}/{name}.webp").convert("RGBA")
    drink = drink.resize((round(drink.width * height / drink.height), height), Image.LANCZOS)
    shade = Image.new("RGBA", waiter.size)
    ImageDraw.Draw(shade).ellipse((x - 52, base - 24, x + 60, base + 8), fill=(10, 5, 0, 170))
    waiter = Image.alpha_composite(waiter, shade.filter(ImageFilter.GaussianBlur(9)))
    waiter.alpha_composite(drink, (x - drink.width // 2, base - height))

# Garson kendi görseli: telefon onu arka planın önünde hafifçe hareket ettirir.
waiter = waiter.crop((110, 20, 890, 1080))
fade = Image.linear_gradient("L").rotate(180).resize((waiter.width, 60))
alpha = waiter.getchannel("A")
alpha.paste(Image.composite(alpha.crop((0, waiter.height - 60, waiter.width, waiter.height)), Image.new("L", fade.size), fade), (0, waiter.height - 60))
waiter.putalpha(alpha)
waiter.resize((640, round(waiter.height * 640 / waiter.width)), Image.LANCZOS).save(f"{out}/telefon-garson.webp", quality=82, method=6)
