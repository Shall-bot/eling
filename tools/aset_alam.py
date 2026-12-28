"""Latar pembuka alam 2 sampai 6 (alam 1 memakai adegan kuburnya langsung), diambil dari gambar lokasi yang sudah disetujui di mockup/gt.
Pakai: python tools/aset_alam.py  -> public/assets/gt/alam2..6.webp"""
from pathlib import Path
from PIL import Image

AKAR = Path(__file__).resolve().parent.parent
for i, n in enumerate(("baats", "mahsyar-ramai", "hisab", "mizan", "shirath"), 2):
    a = Image.open(AKAR / f"mockup/gt/{n}.png").convert("RGB"); print(n, a.size)
    a.save(AKAR / f"public/assets/gt/alam{i}.webp", lossless=True, method=6)
