"""Genera mipmaps, icono adaptativo y splash de Android desde los assets de marca."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / "android" / "branding"
BRAND.mkdir(parents=True, exist_ok=True)
ICON_SRC = BRAND / "paso-icon.png"
SPLASH_SRC = BRAND / "paso-splash.png"
FALLBACK_ICON = Path(
  r"C:\Users\User\.cursor\projects\c-Users-User-Desktop-salud-app\assets\paso-icon.png"
)
FALLBACK_SPLASH = Path(
  r"C:\Users\User\.cursor\projects\c-Users-User-Desktop-salud-app\assets\paso-splash.png"
)
RES = ROOT / "android" / "app" / "src" / "main" / "res"

LAUNCHER = {
  "mipmap-mdpi": 48,
  "mipmap-hdpi": 72,
  "mipmap-xhdpi": 96,
  "mipmap-xxhdpi": 144,
  "mipmap-xxxhdpi": 192,
}
FOREGROUND = {
  "mipmap-mdpi": 108,
  "mipmap-hdpi": 162,
  "mipmap-xhdpi": 216,
  "mipmap-xxhdpi": 324,
  "mipmap-xxxhdpi": 432,
}


def circle_mask(size: int) -> Image.Image:
  mask = Image.new("L", (size, size), 0)
  ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
  return mask


def resize_cover(image: Image.Image, size: tuple[int, int]) -> Image.Image:
  target_w, target_h = size
  src_w, src_h = image.size
  scale = max(target_w / src_w, target_h / src_h)
  resized = image.resize((max(1, int(src_w * scale)), max(1, int(src_h * scale))), Image.Resampling.LANCZOS)
  left = (resized.width - target_w) // 2
  top = (resized.height - target_h) // 2
  return resized.crop((left, top, left + target_w, top + target_h))


def main() -> None:
  icon_path = ICON_SRC if ICON_SRC.exists() else FALLBACK_ICON
  splash_path = SPLASH_SRC if SPLASH_SRC.exists() else FALLBACK_SPLASH
  icon = Image.open(icon_path).convert("RGBA")
  if not ICON_SRC.exists():
    ICON_SRC.write_bytes(icon_path.read_bytes())
  if not SPLASH_SRC.exists():
    SPLASH_SRC.write_bytes(splash_path.read_bytes())

  for folder, size in LAUNCHER.items():
    out_dir = RES / folder
    out_dir.mkdir(parents=True, exist_ok=True)
    square = icon.resize((size, size), Image.Resampling.LANCZOS)
    square.save(out_dir / "ic_launcher.png", "PNG")
    round_img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    round_img.paste(square, (0, 0), circle_mask(size))
    round_img.save(out_dir / "ic_launcher_round.png", "PNG")

  for folder, size in FOREGROUND.items():
    out_dir = RES / folder
    out_dir.mkdir(parents=True, exist_ok=True)
    fg = icon.resize((size, size), Image.Resampling.LANCZOS)
    fg.save(out_dir / "ic_launcher_foreground.png", "PNG")

  splash_photo = resize_cover(Image.open(SPLASH_SRC).convert("RGB"), (1080, 1920))
  nodpi = RES / "drawable-nodpi"
  nodpi.mkdir(parents=True, exist_ok=True)
  splash_photo.save(nodpi / "splash_photo.jpg", "JPEG", quality=88)

  drawable = RES / "drawable"
  drawable.mkdir(parents=True, exist_ok=True)
  icon.resize((256, 256), Image.Resampling.LANCZOS).save(drawable / "splash_logo.png", "PNG")
  print("branding generated")


if __name__ == "__main__":
  main()
