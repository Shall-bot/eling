"""Wajah default Asep netral; senyumnya dipindah jadi ekspresi 'senang' (bingkai 27-32: depan x3, samping x3).
Dijalankan paling akhir, setelah jalan_asep.py dan aset_hisab.py. Aman dijalankan berulang. python tools/wajah_asep.py"""
from pathlib import Path
import numpy as np
from PIL import Image
OUT = Path(__file__).resolve().parent.parent / "public/assets/gt"; BERWAJAH = (0, 1, 2, 6, 7, 8)

def netral(d, x0, samping, naik):
    """Depan: kedua sudut mulut yang terangkat dihapus. Samping: mulutnya diratakan."""
    if samping: y = 24 - naik; d[y, x0 + 26] = d[y, x0 + 25]; d[y + 1, x0 + 26] = d[y + 1, x0 + 27]
    else:
        y = 25 - naik
        for x in (17, 22): d[y, x0 + x] = d[y - 1, x0 + x]

def senyum(d, x0, samping, naik):
    y, x = (24 - naik, 26) if samping else (25 - naik, 17); r, g = d[y, x0 + x, :2]; return r < 200 and g < 115

if __name__ == "__main__":
    for n in ("asep", "asep-putih"):
        d = np.asarray(Image.open(OUT / f"{n}.png").convert("RGBA")).copy()
        if d.shape[1] == 27 * 40: d = np.concatenate([d] + [d[:, i * 40:i * 40 + 40] for i in BERWAJAH], 1)
        for i in (*BERWAJAH, 12):
            t = (i * 40, i > 5, i in (1, 2, 7, 12))
            if senyum(d, *t): netral(d, *t)
        Image.fromarray(d).save(OUT / f"{n}.png", optimize=True); print(n, d.shape[1] // 40, "bingkai")
    d = np.asarray(Image.open(OUT / "menoleh.png").convert("RGBA")).copy()
    for naik in (-1, 0, 1):
        if senyum(d, 0, True, naik): netral(d, 0, True, naik); Image.fromarray(d).save(OUT / "menoleh.png", optimize=True); print("menoleh netral"); break
