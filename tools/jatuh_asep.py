"""Asep berbaju putih saat jatuh: empat bingkai 48x60. Badan, jubah, dan wajah takutnya dari bingkai 20 di asep-putih.png, kedua lengannya dari lengan_atas.py; hanya kakinya yang digambar baru.
python tools/jatuh_asep.py -> public/assets/gt/terjun.png"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image
import langkah_asep as J
from lengan_atas import angkat
W, H = 48, 60; J.W, J.H = W, H; J.Y0 = np.arange(H)[:, None]
b = J.BAJU["asep-putih"]; g = (48, 42, 72); src = np.asarray(Image.open(J.GT / "asep-putih.png").convert("RGBA"))
naik = lambda d: angkat(d, b["baju"][1], b["baju"][2], g, J.KULIT[0], J.KULIT[2])
badan = naik(naik(src[:50, 800:840].copy())[:, ::-1])[:, ::-1].copy()
badan[47:] = 0
# Tiap bingkai: telapak kiri dan kanan, lengan mana yang lebih tinggi, dan goyangan ujung jubahnya.
POSE = [((15, 55), (31, 52), 0, 0), ((13, 52), (30, 56), 1, 1), ((16, 52), (32, 55), 0, 0), ((14, 56), (33, 52), -1, -1)]
o = []
for kiri, kanan, tinggi, goyang in POSE:
    d = np.zeros((H, W, 4), np.uint8)
    for x, (tx, ty) in ((19, kiri), (28, kanan)):
        s = -1 if x < 24 else 1
        J.bagian(d, [(tx - .6 * s, ty - .6), (tx + 2 * s, ty + .8)], (4, 3.6), J.KULIT, g)
        mata = (x + (tx - x) * .74, 46 + (ty - 46) * .74)
        J.bagian(d, [(x, 46), ((x + mata[0]) / 2 + s * .6, (46 + mata[1]) / 2), mata], (6, 5.6, 5), b["celana"], g, b["lipat2"])
    k = badan.copy()
    for s, x0, x1 in ((-1, 0, 9), (1, 31, 40)):                # lengan bawah dan tangannya melambai satu piksel
        if tinggi == s: k[18:30, x0:x1] = np.roll(k[18:31, x0:x1], -1, 0)[:12]
    for y, n in ((44, 1), (45, 1), (46, 2)):                    # ujung jubahnya mengembang
        q = np.flatnonzero(k[y, 8:32, 3]) + 8; a, z = q[0], q[-1]; baris = k[y].copy(); tengah = k[y, a + 1:z].copy() if y < 46 else k[y, a:z + 1].copy()
        kiri2, kanan2 = n + (goyang < 0), n + (goyang > 0); baris[a - kiri2:z + kanan2 + 1] = (*(g if y == 46 else b["baju"][1]), 255)
        if y < 46: baris[a + 1:z] = tengah; baris[a - kiri2] = baris[z + kanan2] = (*g, 255)
        k[y] = baris
    r = d[:50, 4:44]; q = k[..., 3] > 0; r[q] = k[q]; o.append(d)
Image.fromarray(np.concatenate(o, 1)).save(J.GT / "terjun.png", optimize=True)
