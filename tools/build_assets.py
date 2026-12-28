"""Ambil suara dan logo dari game lama (Greenfoot). Semua gambar lain digambar
ulang lewat kode di src/art.

    python tools/build_assets.py [folder Lomba]

Folder sumber hanya dibaca, tidak pernah diubah.
"""
import shutil
import sys
from pathlib import Path

from PIL import Image

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "D:/Project/GAME/Lomba") / "Coba"
OUT = Path(__file__).resolve().parent.parent / "public/assets"
OUT.mkdir(parents=True, exist_ok=True)

# Logo putih di atas merah: ambil bagian putihnya saja.
im = Image.open(SRC / "images/Bondowoso/7.png").convert("RGB")
alpha = im.getchannel("G").point(lambda g: max(0, min(255, round((g - 40) * 255 / 200))))
logo = Image.new("RGBA", im.size, (255, 255, 255, 0))
logo.putalpha(alpha)
logo.crop(alpha.getbbox()).save(OUT / "logo.png", optimize=True)

(OUT / "audio").mkdir(exist_ok=True)
for src, name in (("menu.mp3", "menu"), ("Intro3.mp3", "club"), ("jantung.MP3", "heart"),
                  ("Stage.MP3", "grave"), ("dialogue3.mp3", "dialog"),
                  ("click1.mp3", "hover"), ("click2.mp3", "click")):
    shutil.copy(SRC / "sounds" / src, OUT / f"audio/{name}.mp3")
