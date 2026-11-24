"""Genera los íconos de la marca Esfera a partir de la geometría del logo.

La esfera: un anillo, una marca a las 12 y una sola aguja ámbar a las dos en punto.
Misma geometría que src/components/Logo.tsx (viewBox 48×48).

Salidas:
  android/branding/paso-icon.png            maestro 1024×1024
  android/app/src/main/res/mipmap-*/        ic_launcher.png e ic_launcher_round.png (Android < 8)
  ios/Paso/Images.xcassets/AppIcon.appiconset/AppIcon-1024.png + Contents.json
  web/favicon.png                           192×192

El ícono adaptativo de Android (8+) y el splash son vectores en res/drawable.
Uso: python scripts/generate_brand_assets.py
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android" / "app" / "src" / "main" / "res"

GRAPHITE = (26, 28, 30)
STONE = (236, 237, 234)
AMBER = (242, 179, 33)

LAUNCHER = {
  "mipmap-mdpi": 48,
  "mipmap-hdpi": 72,
  "mipmap-xhdpi": 96,
  "mipmap-xxhdpi": 144,
  "mipmap-xxxhdpi": 192,
}


def _round_line(draw: ImageDraw.ImageDraw, a, b, width: float, fill) -> None:
  draw.line([a, b], fill=fill, width=int(round(width)))
  r = width / 2
  for x, y in (a, b):
    draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def render_icon(size: int, *, mark_ratio: float = 0.62, corner: float = 0.0) -> Image.Image:
  """Esfera de piedra sobre grafito. mark_ratio = diámetro del anillo / lado."""
  ss = 4
  big = size * ss
  img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
  draw = ImageDraw.Draw(img)
  if corner > 0:
    draw.rounded_rectangle((0, 0, big - 1, big - 1), radius=big * corner, fill=GRAPHITE)
  else:
    draw.rectangle((0, 0, big, big), fill=GRAPHITE)

  scale = (big * mark_ratio) / 38.0  # el anillo mide 38 unidades de diámetro
  c = big / 2
  r = 19 * scale
  ring_w = 2.6 * scale
  draw.ellipse((c - r, c - r, c + r, c + r), outline=STONE, width=int(round(ring_w)))
  _round_line(draw, (c, c - 17.5 * scale), (c, c - 13.5 * scale), ring_w, STONE)
  _round_line(draw, (c, c), (c + 12.5 * scale, c - 7.2 * scale), 3.6 * scale, AMBER)
  dr = 3.2 * scale
  draw.ellipse((c - dr, c - dr, c + dr, c + dr), fill=STONE)
  return img.resize((size, size), Image.Resampling.LANCZOS)


def circle_mask(size: int) -> Image.Image:
  mask = Image.new("L", (size * 4, size * 4), 0)
  ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
  return mask.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
  branding = ROOT / "android" / "branding"
  branding.mkdir(parents=True, exist_ok=True)
  render_icon(1024).convert("RGB").save(branding / "paso-icon.png", "PNG")

  for folder, size in LAUNCHER.items():
    out = RES / folder
    out.mkdir(parents=True, exist_ok=True)
    render_icon(size, corner=0.18).save(out / "ic_launcher.png", "PNG")
    square = render_icon(size, mark_ratio=0.56)
    rounded = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rounded.paste(square, (0, 0), circle_mask(size))
    rounded.save(out / "ic_launcher_round.png", "PNG")

  iconset = ROOT / "ios" / "Paso" / "Images.xcassets" / "AppIcon.appiconset"
  iconset.mkdir(parents=True, exist_ok=True)
  render_icon(1024).convert("RGB").save(iconset / "AppIcon-1024.png", "PNG")
  contents = {
    "images": [
      {"filename": "AppIcon-1024.png", "idiom": "universal", "platform": "ios", "size": "1024x1024"},
    ],
    "info": {"author": "xcode", "version": 1},
  }
  (iconset / "Contents.json").write_text(json.dumps(contents, indent=2) + "\n", encoding="utf-8")

  render_icon(192, corner=0.22).save(ROOT / "web" / "favicon.png", "PNG")
  print("Íconos generados.")


if __name__ == "__main__":
  main()
