# Web-only copies of heavy assets (docs/lanes/S4.md). metro.config.js swaps them in for the web build; the iPhone app keeps the originals.
#   demo-screenshots/png/*.png -> demo-screenshots/webp/*.webp: lossless WebP (pixel-identical), or quality-90 WebP for the
#     few photo-like screenshots where that is under 70% of the lossless size. Only written when smaller than the PNG.
#   the four web fonts -> assets/fonts/web/*.woff2 (the same font data, Brotli-compressed by WOFF2).
# Run after changing a demo screenshot or a font: python3 scripts/web-assets.py   (needs: pip install pillow fonttools brotli)
import glob, io, os
from PIL import Image
from fontTools.ttLib import TTFont

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)

os.makedirs("demo-screenshots/webp", exist_ok=True)
for old in glob.glob("demo-screenshots/webp/*.webp"):
    os.remove(old)
saved = 0
for f in sorted(glob.glob("demo-screenshots/png/*.png")):
    im = Image.open(f)
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA") or "transparency" in im.info else "RGB")
    lossless, lossy = io.BytesIO(), io.BytesIO()
    im.save(lossless, "WEBP", lossless=True, method=6)
    im.save(lossy, "WEBP", quality=90, method=6)
    best = lossy if lossy.tell() < 0.7 * lossless.tell() else lossless
    if best.tell() >= os.path.getsize(f):
        continue
    with open(f"demo-screenshots/webp/{os.path.basename(f)[:-4]}.webp", "wb") as out:
        out.write(best.getvalue())
    saved += os.path.getsize(f) - best.tell()
print(f"webp: {saved // 1024} KB smaller in total")

FONTS = {
    "assets/fonts/ShantellSans_500Medium-latin.ttf": "ShantellSans_500Medium-latin",
    "node_modules/@expo-google-fonts/fraunces/600SemiBold/Fraunces_600SemiBold.ttf": "Fraunces_600SemiBold",
    "node_modules/@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf": "Figtree_500Medium",
    "node_modules/@expo-google-fonts/figtree/600SemiBold/Figtree_600SemiBold.ttf": "Figtree_600SemiBold",
}
os.makedirs("assets/fonts/web", exist_ok=True)
for src, name in FONTS.items():
    font = TTFont(src)
    font.flavor = "woff2"
    out = f"assets/fonts/web/{name}.woff2"
    font.save(out)
    print(f"woff2: {name} {os.path.getsize(src) // 1024} KB -> {os.path.getsize(out) // 1024} KB")
