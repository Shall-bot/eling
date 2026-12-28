"""Asep minum di bar, tampak samping: 0 meraih, 1 memegang di dada, 2 mengangkat, 3-5 meneguk sampai habis sambil mendongak, 6 menurunkan gelas kosong.
Lengan, badan, dan warnanya sama dengan jalan samping (langkah_asep.py). Permukaan minumannya selalu datar walau gelasnya miring.
Keluaran: minum.png (bingkai 56x50, Asep di tengah) dan gelas.png (penuh, kosong). Dijalankan setelah ekspresi.py. python tools/minum_asep.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image
import langkah_asep as J
GT = J.GT; W, H, X0, Z = 56, 50, 8, 8; B = J.BAJU["asep"]; G = B["garis"]; J.W, J.H = W, H; J.Y0 = np.arange(H)[:, None]
lembar = np.asarray(Image.open(GT / "asep.png").convert("RGBA"))
KACA, KILAU, DALAM, DASAR = (176, 200, 228), (240, 247, 255), (206, 224, 246), (146, 172, 218)
TERANG, ISI, TUA = (250, 208, 134), (212, 134, 44), (176, 98, 36)

# Gelas tegak di meja, digambar per piksel: bibir bundar, dinding bening tembus pandang, alas kaca tebal, bayangan kecil.
TEGAK = {"penuh": [".LLLLL.", "GoooooG", "GtttttG", "GyyyyyG", "GkcccuG", "GkcccuG", "GkcccuG", "GkcccuG", "GkuuuuG", "DuuuuuD", ".BbbbB.", ".sssss."],
         "kosong": [".LLLLL.", "GoooooG", "GtLLLtG", "GwttttG", "GwttttG", "GwttttG", "GwttttG", "GtttttG", "GttttwG", "DyuuuuD", ".BbbbB.", ".sssss."]}
CAT = {"L": (*KILAU, 235), "G": (*KACA, 215), "o": (70, 78, 116, 150), "t": (*DALAM, 62), "w": (*KILAU, 205), "y": (246, 196, 104, 255), "k": (*TERANG, 255), "c": (*ISI, 255), "u": (*TUA, 255),
       "D": (112, 130, 172, 230), "B": (*DASAR, 255), "b": (190, 210, 240, 255), "s": (38, 20, 34, 120), ".": (0, 0, 0, 0)}

def gelas(d, pusat, miring, isi):
    """Gelas 7x11 berpusat di `pusat`; `miring` derajat, mulut gelas ke arah wajah (kiri). `isi` 0-1."""
    if miring < 10:                                                                  # tegak: gambar yang sama persis dengan yang di meja, tanpa bayangannya
        x0, y0 = round(pusat[0] - 3.5), round(pusat[1] - 5.5)
        for j, baris in enumerate(TEGAK["penuh" if isi else "kosong"][:11]):
            for i, c in enumerate(baris):
                *w, al = CAT[c]; asal = d[y0 + j, x0 + i]
                if al: d[y0 + j, x0 + i] = (*(int(p * al / 255 + q * (1 - al / 255)) for p, q in zip(w, asal)), 255) if asal[3] else (*w, al)
        return
    a = np.radians(miring); hh, ww = d.shape[:2]; yy, xx = (np.mgrid[:hh * Z, :ww * Z] + .5) / Z; ux, uy = xx - pusat[0], yy - pusat[1]
    u = ux * np.cos(a) - uy * np.sin(a); v = ux * np.sin(a) + uy * np.cos(a)          # v ke bawah gelas
    lebar = 3.55 - .4 * np.clip((v + 5.6) / 11.2, 0, 1); dalam = (np.abs(v) < 5.6) & (np.abs(u) < lebar) & (np.clip(np.abs(u) - lebar + 1.5, 0, 9) ** 2 + np.clip(np.abs(v) - 4.1, 0, 9) ** 2 < 1.5); rongga = (v > -5.6) & (v < 4.4) & (np.abs(u) < lebar - .95)
    ys = np.sort(yy[rongga]); batas = ys[int((1 - isi) * (len(ys) - 1))] if isi > 0 else 99      # permukaan datar menurut banyaknya isi
    c = np.zeros((hh * Z, ww * Z), int); c[dalam] = 1; c[rongga] = 2; cair = rongga & (yy >= batas); c[cair] = 4; c[cair & (yy < batas + 1)] = 5; c[cair & (u > lebar - 2.1)] = 6; c[cair & (v > 2.7)] = 6
    c[rongga & ~cair & (u < -lebar + 1.95) & (np.abs(v) < 3)] = 3; c[cair & (u < -lebar + 1.95) & (v < 2)] = 5; c[dalam & (v > 4.4)] = 7; c[dalam & (v < -4.45)] = 3
    warna = [None, KACA, DALAM, KILAU, ISI, TERANG, TUA, DASAR]; k = c.reshape(hh, Z, ww, Z).transpose(0, 2, 1, 3).reshape(hh, ww, -1); hitung = np.stack([(k == i).sum(-1) for i in range(8)], -1)
    for y, x in zip(*np.nonzero(hitung[..., 1:].sum(-1) > Z * Z * .5)):
        i = 1 + hitung[y, x, 1:].argmax(); asal = d[y, x]
        if i == 2 and asal[3]: d[y, x, :3] = (asal[:3].astype(int) * .74 + np.array(DALAM) * .26).astype(np.uint8)
        else: d[y, x] = (*warna[i], 72 if i == 2 else 255)

def genggam(d, p, arah):
    """Kepalan yang melingkari gelas: punggung tangan bulat, lalu tiga jari pendek di depan kaca."""
    J.bagian(d, [p, (p[0] + .8 * np.cos(arah), p[1] + .8 * np.sin(arah))], (4.3, 4.1), J.KULIT, G)
    n = (-np.sin(arah), np.cos(arah))
    for i in (-1, 0, 1):
        x, y = int(np.floor(p[0] + 2.6 * np.cos(arah) + 1.35 * i * n[0])), int(np.floor(p[1] + 2.6 * np.sin(arah) + 1.35 * i * n[1])); d[y, x] = (*J.KULIT[1 if i else 0], 255); d[int(np.floor(y + np.sin(arah) + .5)), int(np.floor(x + np.cos(arah) + .5))] = (*J.KULIT[2], 255)

def kepala(d, terpejam, dongak, maju=0, turun=0):
    k = np.zeros((50, 40, 4), np.uint8); f = lembar[50 * terpejam:50 * terpejam + 50, 35 * 40:36 * 40]; k[:27] = f[:27]                                   # badan bingkai asal mulai di baris 27
    if dongak:                                                                       # geser kolom, bukan memutar, supaya pikselnya tetap bersih
        o = np.zeros_like(k)
        for x in range(40): g = -(dongak if x >= 20 else dongak - 1 if x >= 14 else 0) + (1 if x < 11 and dongak > 1 else 0); o[:, x] = np.roll(k[:, x], g, 0)
        k = np.roll(o, -1 if dongak > 1 else 0, 1)
    k = np.roll(np.roll(k, turun, 0), maju, 1); q = k[..., 3] > 0; d[:, X0:X0 + 40][q] = k[q]

def siku(p, t, l1=5.6, l2=6.2):
    dx, dy = t[0] - p[0], t[1] - p[1]; j = np.hypot(dx, dy)
    if j >= l1 + l2 - .1: return p[0] + dx * .47, p[1] + dy * .47 + .5
    c = np.arccos(np.clip((l1 * l1 + j * j - l2 * l2) / (2 * l1 * j), -1, 1)); a = np.arctan2(dy, dx) + c; return p[0] + l1 * np.cos(a), p[1] + l1 * np.sin(a)

# tangan, pusat gelas, miring, isi, terpejam, dongak, condong badan ke depan
GERAK = [((33.6, 32.2), None, 0, 0, 0, 0, 1.4), ((30.4, 32.4), (33.6, 30.2), 0, .72, 0, 0, 0), ((30.6, 28.6), (32.8, 25.8), 24, .72, 0, 0, 0),
         ((32.6, 27), (33.4, 22.4), 60, .58, 1, 1, 0), ((33.4, 25), (33.6, 20.6), 82, .36, 1, 2, -.4), ((33.4, 23.6), (33.4, 19), 100, .14, 1, 2, -.6), ((30.6, 31.6), (33.6, 29.6), 6, 0, 1, 0, 0)]
def bingkai(t, g, miring, isi, terpejam, dongak, condong):
    d = np.zeros((H, W, 4), np.uint8); s = lambda x, y: (x + X0, y); bahu = s(19.4 + condong, 31)
    J.bagian(d, [s(18.6 + condong, 31), s(17.6 + condong * .5, 35), s(18, 38.4)], (4.8, 4.4, 4.2), B["jauh"], G)
    J.bagian(d, [s(21.2, 47.2), s(23.6, 47.2)], (3.4, 3), B["kakijauh"], G); J.bagian(d, [s(19.6, 38), s(20.6, 45)], (6.4, 5), B["celanajauh"], G)
    J.bagian(d, [s(18.6, 47.2), s(21, 47.2)], (3.4, 3), B["kaki"], G); J.bagian(d, [s(19, 38), s(18.4, 45)], (6.8, 5.2), B["celana"], G, B["lipat2"])
    J.bagian(d, [s(19.8 + condong, 31), s(19.3 + condong * .3, 36.4)], (10, 9.6), B["baju"], G, B["lipat2"]); kepala(d, terpejam, dongak, round(condong), 0)
    if g: gelas(d, s(*g), miring, isi)
    q = s(*t); e = siku(bahu, q); w = (q[0] - e[0], q[1] - e[1]); n = np.hypot(*w); arah = np.arctan2(w[1], w[0]) if not g else np.radians(-miring * .75 - 4)
    J.bagian(d, [bahu, e, (e[0] + w[0] * (n - 1.6) / n, e[1] + w[1] * (n - 1.6) / n)], (5.4, 4.8, 4.2), B["baju"], G, B["lipat"]); genggam(d, q, arah); return d

if __name__ == "__main__":
    o = np.concatenate([bingkai(*q) for q in GERAK], 1); Image.fromarray(o).save(GT / "minum.png", optimize=True)
    k = np.array([[CAT[c] for c in a + b] for a, b in zip(TEGAK["penuh"], TEGAK["kosong"])], np.uint8)
    Image.fromarray(k).save(GT / "gelas.png", optimize=True)
