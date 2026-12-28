"""Batu geode puzzle cahaya, dari sketsa yang disetujui (mockup/gt/sketsa-geode.png). Digambar besar lalu dikecilkan ke piksel.
cermin.png: 8 bingkai 52x50, empat arah bukaannya (atas, kanan, bawah, kiri) padam lalu menyala. Permatanya dari pilihan_kristal.py."""
import math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
OUT = Path(__file__).resolve().parents[1] / "public/assets/gt"; Z = 8; G = (44, 26, 44)
KULIT = ((224, 196, 176), (196, 162, 146), (166, 130, 122), (136, 102, 100), (104, 76, 82))
BIRU = ((248, 253, 255), (198, 228, 248), (128, 176, 230), (70, 104, 184), (44, 62, 132)); EMAS = ((255, 255, 240), (255, 238, 164), (255, 204, 84), (240, 146, 40), (190, 92, 30)); ABU = ((206, 200, 214), (166, 158, 178), (126, 118, 142), (88, 80, 106), (62, 54, 80))

class Kertas:
    def __init__(s, w, h): s.w, s.h = w, h; s.o = Image.new("RGBA", (w * Z, h * Z)); s.t = ImageDraw.Draw(s.o)
    def isi(s, ps, c): s.t.polygon([(x * Z, y * Z) for x, y in ps], fill=(*c, 255))
    def garis(s, ps, c, w=1): s.t.line([(x * Z, y * Z) for x, y in ps], fill=(*c, 255), width=int(w * Z), joint="curve")
    def jadi(s):
        """Tiap piksel mengambil warna terbanyak, jadi tepinya tajam tanpa warna campuran."""
        a = np.array(s.o); d = np.zeros((s.h, s.w, 4), np.uint8)
        for y in range(s.h):
            for x in range(s.w):
                b = a[y * Z:y * Z + Z, x * Z:x * Z + Z].reshape(-1, 4); b = b[b[:, 3] > 0]
                if len(b) * 2 >= Z * Z: v, n = np.unique(b, axis=0, return_counts=True); d[y, x] = v[n.argmax()]
        m = np.pad(d[:, :, 3] > 0, 1); luar = (m[:-2, 1:-1] | m[2:, 1:-1] | m[1:-1, :-2] | m[1:-1, 2:]) & ~m[1:-1, 1:-1]; d[luar] = (*G, 255)
        return Image.fromarray(d)

def oval(x, y, a, b, n): return [(x + a * math.cos(i * 2 * math.pi / n), y + b * math.sin(i * 2 * math.pi / n)) for i in range(n)]
# Tiap arah: pusat dan jari-jari bukaannya, arah badan batu di belakangnya, dan tebal badannya.
ARAH = {"atas": ((26, 14), (19, 6.5), (0, 1), 26), "kanan": ((36, 26), (8.5, 19.5), (-1, 0), 18), "bawah": ((26, 28), (20, 17.5), (0, -1), 7)}
def geode(arah, w):
    """Batu bulat yang terbelah. Bukaannya menghadap ke arah sinarnya keluar: dari belakang (atas), samping (kanan), atau depan (bawah)."""
    R = random.Random(4); K = Kertas(52, 50); (x, y), (a, b), (dx, dy), D = ARAH[arah]; N = 8; lantai = 47
    A, B = (a, b) if dy else (b, a)  # A = sepanjang tepi belahannya, B = ke arah badannya
    def P(t, k):
        j = 1 + (R.uniform(-.05, .05) if k and 0 < t < math.pi else 0); c, p = math.cos(t), 1 - (.2 if arah == 'atas' else .34) * k; u, v = (A + 2.4 * math.sin(t) * k) * math.copysign(abs(c) ** p, c), (B + D * k) * max(0, math.sin(t)) ** p * j
        return (x + (u if dy else dx * v), min(lantai, y + (dy * v if dy else -u)))
    ring = [[P(i * math.pi / N, k) for i in range(N + 1)] for k in (0, .5, 1)]
    K.isi(ring[2], KULIT[2])
    for r in (0, 1):
        for i in range(N):
            q = [ring[r][i], ring[r][i + 1], ring[r + 1][i + 1], ring[r + 1][i]]; h = (sum(p[1] for p in q) / 4 - 6) / 38 + (sum(p[0] for p in q) / 4 - 26) / 130; K.isi(q, KULIT[max(0, min(4, int(h * 4 + (.6 if (i + r) % 2 else 0))))])
    c = ring[1]
    if arah != "bawah": K.garis([ring[2][3], c[3], c[4]], KULIT[4], .9); K.garis([ring[2][6], c[5]], KULIT[4], .8)
    if arah == "atas": K.isi([(9, 21), (17, 23), (15, 33), (9, 31)], KULIT[1]); K.isi([(17, 23), (27, 24), (25, 32), (15, 33)], KULIT[2]); K.isi([(27, 24), (37, 22.5), (36, 34), (25, 32)], KULIT[1]); K.garis([(17, 22), (15, 33), (20, 41)], KULIT[4], .8); K.garis([(37, 22), (36, 34), (41, 38)], KULIT[4], .8); K.garis([(15, 33), (25, 32), (36, 34)], KULIT[3], .8)
    # Sisi terbelah: tepi kulit terang, garis gelap, lalu rongga kristal.
    K.isi(oval(x, y, a + .5, b + .5, 32), G); K.isi(oval(x, y, a - .6, b - .6, 32), KULIT[0]); K.isi(oval(x, y, a - 2.4, b - 1.9, 32), KULIT[3]); K.isi(oval(x, y, a - 3.2, b - 2.5, 32), w[2])
    a, b = a - 3.4, b - 2.7; n = 14 if arah != "atas" else 11; luar, tengah = oval(x, y, a, b, n * 2), [oval(x, y, a * f, b * f, n * 2) for f in (.42, .62)]
    K.isi(oval(x, y, a * .64, b * .66, 24), w[3]); K.isi(oval(x, y, a * .36, b * .38, 20), w[4] if w is not EMAS else w[0])
    for i in range(n): p, M, q, T = luar[2 * i - 1], luar[2 * i], luar[(2 * i + 1) % (2 * n)], tengah[i % 2][2 * i]; K.isi([p, M, T], w[0]); K.isi([M, q, T], w[1 + i % 2])
    if arah == "atas":  # dari belakang hanya bibirnya yang terlihat, jadi ujung kristalnya menyembul
        for px, L in ((13.5, 6), (19.5, 9), (26, 11), (32.5, 9), (38.5, 5)):
            K.isi([(px - 2.9, 15), (px - 2.4, 15 - L * .6), (px, 14 - L - 1.4), (px + 2.6, 15 - L * .6), (px + 2.9, 15)], w[4] if w is not EMAS else w[3]); K.isi([(px - 1.9, 15), (px - 1.6, 15 - L * .6), (px, 14 - L), (px, 15)], w[0]); K.isi([(px, 15), (px, 14 - L), (px + 1.8, 15 - L * .6), (px + 1.9, 15)], w[2])
        K.isi([(x + (19 - .6) * math.cos(t), y + 5.9 * math.sin(t)) for t in [i * math.pi / 16 for i in range(17)]] + [(x + 16 * math.cos(t), y + 3 * math.sin(t)) for t in [i * math.pi / 16 for i in range(16, -1, -1)]], KULIT[0])
    # Serpihan di kakinya.
    for px, py, r in {"atas": ((7, 46, 3.4), (45, 46, 3.4), (14, 47.5, 2.2), (39, 47.5, 2)), "kanan": ((9, 46, 3.4), (16, 47.5, 2.2), (45, 46.5, 3)), "bawah": ((8, 46, 3.4), (44, 46, 3.4), (15, 47.5, 2.2), (37, 47.5, 2))}[arah]: K.isi([(px - r, py + 1.5), (px - r * .6, py - r * .7), (px + r * .4, py - r), (px + r, py + 1.5)], KULIT[1]); K.isi([(px, py + 1.5), (px + r * .4, py - r), (px + r, py + 1.5)], KULIT[3])
    return K.jadi()
if __name__ == "__main__":
    o = Image.new("RGBA", (52 * 8, 50))
    for k, w in enumerate((BIRU, EMAS)):
        t, r, d = (geode(n, w) for n in ("atas", "kanan", "bawah"))
        for i, g in enumerate((t, r, d, r.transpose(0))): o.paste(g, (52 * (k * 4 + i), 0))
    o.save(OUT / "cermin.png", optimize=True)
