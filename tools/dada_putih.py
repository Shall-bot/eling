"""Asep berbaju putih memegang dada (bingkai 14-16, mata terbuka dan terpejam): lengan kanan benar-benar terlipat, jadi tangannya dua.
Dijalankan PALING AKHIR setelah ekspresi.py; aman dijalankan berulang. python tools/dada_putih.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image
import langkah_asep as J
J.W, J.H = 40, 50; J.Y0 = np.arange(50)[:, None]; P = J.GT / "asep-putih.png"; b = J.BAJU["asep-putih"]; g = (48, 42, 72)
a = np.asarray(Image.open(P).convert("RGBA")).copy()
for k in range(3):
    n = 1 if k else 0; badan = a[:50, k * 40:k * 40 + 40].copy(); badan[:29 - n] = 0
    badan[30 - n:45 - n, 28:] = 0
    for y in range(31 - n, 45 - n):                                                  # sisi kanan jubah setelah lengannya diangkat
        if badan[y, 26, 3]: badan[y, 27] = (*g, 255); badan[y, 26, :3] = b["baju"][2]
    J.bagian(badan, [(25.6, 32.6 - n), (28.4, 37 - n), (22.6, 36.6 - n)], (5.4, 5.2, 4.6), b["baju"], g, b["lipat"])
    J.bagian(badan, [(21, 36 - n), (20.2, 35.6 - n)], (3.7, 3.5), J.KULIT, g, (150, 92, 74))
    for x in (19, 21): badan[37 - n, x, :3] = J.KULIT[2]                              # sela jari
    for y0 in range(0, a.shape[0], 50):
        f = a[y0:y0 + 50, (14 + k) * 40:(15 + k) * 40]; kepala = f.copy(); kepala[29 - n:] = 0; d = badan.copy(); q = kepala[..., 3] > 0; d[q] = kepala[q]; f[:] = d
Image.fromarray(a).save(P, optimize=True)
