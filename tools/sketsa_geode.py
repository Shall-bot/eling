"""Sketsa kedua: geode terbelah dengan badan batu, dan pengganti tiang. python tools/sketsa_geode.py <keluar.svg>"""
import sys, math
from pathlib import Path
exec(Path(__file__).with_name("sketsa_kristal.py").read_text(encoding="utf8").split("\nW, H = ")[0])
KULIT = ("#dcc6b6", "#c2a596", "#a88a7e", "#8e6f68", "#745853")

def bayang(x, y, rx, ry): out.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#b98c6a" opacity=".45"/>')
def muka(x, y, a, b, sudut, w, n=20):
    """Sisi terbelah: tepi kulit batu, lapisan, lalu gigi kristal."""
    l = oval(x, y, a, b, sudut, 18, .035); isi(l, KULIT[0]); garis(l, 2.8, True)
    for f, c in ((.88, KULIT[2]), (.82, w[3]), (.76, w[1])): q = oval(x, y, a * f, b * f, sudut, 20, .015); isi(q, c); garis(q, 1.2, True, .65)
    isi(oval(x, y, a * .5, b * .46, sudut, 16), w[3]); luar = oval(x, y, a * .74, b * .74, sudut, n)
    for i in range(n):
        f = .46 if i % 2 else .3; t = i * 2 * math.pi / n; s = math.radians(sudut); T = (x + math.cos(t) * a * f * math.cos(s) - math.sin(t) * b * f * math.sin(s), y + math.cos(t) * a * f * math.sin(s) + math.sin(t) * b * f * math.cos(s)); T = j(T, 2.5)
        A, B = luar[i - 1], luar[(i + 1) % n]; A = ((A[0] + luar[i][0]) / 2, (A[1] + luar[i][1]) / 2); B = ((B[0] + luar[i][0]) / 2, (B[1] + luar[i][1]) / 2); M = luar[i]
        isi([A, M, T], w[0]); isi([M, B, T], w[2]); garis([A, T, B], 1.5, a=.8); garis([M, T], .9, a=.5)
def badan(x, y, a, b, sudut, dalam, sisi, tanah=None):
    """Badan batu di belakang belahan: sisi=1 menggembung ke arah +b, -1 ke arah -b."""
    s = math.radians(sudut); e = (math.cos(s), math.sin(s)); d = (-math.sin(s) * sisi, math.cos(s) * sisi); N = 10
    def P(t, k): q = (x + e[0] * a * math.cos(t) * (1 + .05 * k) + d[0] * (b + dalam * k) * math.sin(t), y + e[1] * a * math.cos(t) * (1 + .05 * k) + d[1] * (b + dalam * k) * math.sin(t)); q = j(q, 5 if 0 < t < math.pi and k else 0); return (q[0], min(q[1], tanah)) if tanah else q
    ring = [[P(i * math.pi / N, k) for i in range(N + 1)] for k in (0, .45, .82, 1)]
    for r in range(3):
        for i in range(N):
            A, B, C, D = ring[r][i], ring[r][i + 1], ring[r + 1][i + 1], ring[r + 1][i]; my = (A[1] + B[1] + C[1] + D[1]) / 4; k = (my - (y - a)) / (2 * a); w = KULIT[max(0, min(4, int(k * 4.2 + (.5 if (i + r) % 2 else 0))))]
            isi([A, B, C, D], w); garis([B, C], 1.1, a=.4)
            if r and i % 2: garis([A, B], 1, a=.35)
    tepi = [ring[0][0]] + ring[3] + [ring[0][-1]]; garis(tepi, 2.9)
    m = ring[2]; c = ring[1]; garis([m[3], c[3], (c[4][0] + 4, c[4][1] + 6)], 1.8, a=.7); garis([m[7], c[6], c[5]], 1.5, a=.6); arsir(ring[3][5], ring[2][5], ((ring[3][7][0] - ring[3][5][0]) * .8, (ring[3][7][1] - ring[3][5][1]) * .8), 6)
def geode2(x, y, w, depan):
    """depan=False: belahannya menghadap kiri atas. depan=True: menghadap kanan bawah, badannya di belakang."""
    bayang(x, y + 4, 122, 25)
    if depan: badan(x + 12, y - 78, 112, 50, -45, 74, -1); muka(x + 12, y - 78, 112, 50, -45, w)
    else: badan(x - 18, y - 104, 112, 50, -45, 78, 1, y + 4); muka(x - 18, y - 104, 112, 50, -45, w)
    for a, b, c, d in (((-86, 10, 34, 22), (74, 12, 40, 24), (104, 6, 22, 14)) if depan else ((-104, 10, 40, 24), (-72, 16, 26, 16), (92, 10, 30, 18))): bongkah(x + a, y + b, c, d)
    prisma(x + (-60 if depan else -48), y + 12, -20 if depan else 16, 36, 14, w)

def telur(x, y, w, nyala):   # 1: batu bulat yang merekah saat kena sinar
    bayang(x, y + 2, 62, 14)
    if not nyala:
        p = oval(x, y - 44, 50, 46, 0, 13, .04); isi(p, KULIT[1]); isi([p[i] for i in (7, 8, 9, 10, 11)] + [(x + 6, y - 58), (x - 18, y - 50)], KULIT[0]); isi([p[i] for i in (0, 1, 2, 3, 4)] + [(x + 8, y - 30)], KULIT[3]); garis(p, 2.8, True)
        r = [(x - 4, y - 90), (x + 5, y - 72), (x - 7, y - 54), (x + 4, y - 36), (x - 4, y - 18)]; garis(r, 3.2); garis([r[1], (x + 20, y - 66)], 1.8, a=.7); garis([r[3], (x + 22, y - 28), (x + 28, y - 34)], 1.8, a=.7); garis([r[2], (x - 24, y - 46)], 1.8, a=.7); arsir((x + 30, y - 56), (x + 40, y - 24), (-16, 12), 5)
    else:
        for s in (-1, 1):
            p = [(x + s * a, y + b) for a, b in ((14, -2), (30, -30), (34, -62), (28, -86), (52, -74), (68, -44), (62, -12), (40, 2))]; isi(p, KULIT[1 if s < 0 else 2]); isi([p[0], p[1], p[2], p[3], (x + s * 38, y - 66), (x + s * 42, y - 32), (x + s * 26, y - 2)], w[2]); garis(p, 2.7, True); garis([p[3], (x + s * 38, y - 66), (x + s * 42, y - 32), (x + s * 26, y - 2)], 1.4, a=.7)
        for a, s, L, l in ((-13, -24, 62, 15), (13, 24, 60, 15), (-7, -10, 86, 18), (8, 9, 78, 18), (0, 0, 104, 22)): prisma(x + a, y - 4, s, L, l, w)
    for a, b, c, d in ((-52, 8, 28, 16), (-14, 11, 34, 15), (34, 9, 32, 17)): bongkah(x + a, y + b, c, d)
def bunga(x, y, w, nyala):   # 2: kuncup kristal rendah yang mekar
    bayang(x, y + 2, 66, 14); L = ((-62, 58), (62, 58), (-40, 66), (40, 66), (-20, 72), (20, 72), (0, 78)) if nyala else ((-26, 48), (26, 48), (-15, 56), (15, 56), (0, 64))
    for s, h in L: prisma(x + s * .22, y - 4, s, h, 21 if nyala else 19, w)
    for s, h in (((-76, 40), (76, 40), (-34, 34), (34, 34), (0, 32)) if nyala else ((-34, 28), (34, 28), (0, 30))): prisma(x + s * .3, y + 3, s, h, 18, w)
def lingkar(x, y, w, nyala): # 3: lingkaran batu rendah di tanah, sinarnya lewat di atasnya
    bayang(x, y - 14, 84, 32); isi(oval(x, y - 16, 62, 25, 0, 22), KULIT[1] if not nyala else w[0]); garis(oval(x, y - 16, 62, 25, 0, 22), 1.8, True); garis(oval(x, y - 16, 44, 17, 0, 18), 1.4, True, .6)
    for i in range(8): t = i * math.pi / 4; garis([(x + math.cos(t) * 20, y - 16 + math.sin(t) * 8), (x + math.cos(t) * 42, y - 16 + math.sin(t) * 16)], 1.3, a=.6)
    def batu(i): t = i * 2 * math.pi / 9 - math.pi / 2; bongkah(x + math.cos(t) * 70, y - 8 + math.sin(t) * 29, 32, 24)
    for i in (0, 1, 8, 2, 7): batu(i)
    prisma(x - 6, y - 10, -18, 30, 13, w); prisma(x + 7, y - 10, 18, 28, 13, w); prisma(x, y - 8, 0, 42, 17, w)
    for i in (3, 6, 4, 5): batu(i)

W, H = 1560, 1090; out.append(f'<rect width="{W}" height="{H}" fill="#f6efe2"/>')
teks = lambda x, y, s, b=26, w=700, tengah=False: out.append(f'<text x="{x}" y="{y}" font-family="Segoe UI" font-size="{b}" font-weight="{w}" fill="{TINTA}"' + (' text-anchor="middle"' if tengah else "") + f'>{s}</text>')
def grup(f, t): n = len(out); f(); g = "".join(out[n:]); del out[n:]; out.append(f'<g transform="{t}">{g}</g>')
out.append(f'<rect x="20" y="20" width="1520" height="500" rx="18" fill="#efe2cc"/>'); teks(44, 66, "Batu geode yang terbelah", 32); teks(44, 100, "Diputar ke empat arah. Hanya sisi yang terbelah yang memantulkan sinar.", 20, 500)
for i, (d, m, w, nama) in enumerate(((0, 1, BIRU, "kiri atas"), (0, -1, BIRU, "kanan atas"), (1, 1, BIRU, "kanan bawah"), (1, -1, BIRU, "kiri bawah"), (0, 1, EMAS, "kena sinar"))):
    X = 172 + i * 300
    if i == 4: pendar(X - 14, 270, 150)
    grup(lambda: geode2(0, 0, w, d), f"translate({X} 388) scale({m} 1)"); teks(X, 452, nama, 20, 600, True)
    grup(lambda: geode2(0, 0, w, d), f"translate({X + 104} 492) scale({m * .34} .34)")
for i, (nama, f, ket) in enumerate((("1  Batu merekah", telur, "Batu bulat retak, terbuka saat kena sinar"), ("2  Kuncup kristal", bunga, "Kuncup rendah, mekar saat kena sinar"), ("3  Lingkaran batu", lingkar, "Rendah di tanah, sinarnya lewat di atasnya"))):
    X = 20 + i * 512; out.append(f'<rect x="{X}" y="540" width="496" height="530" rx="18" fill="#efe2cc"/>'); teks(X + 24, 588, nama, 30); teks(X + 24, 620, ket, 19, 500)
    grup(lambda: f(0, 0, ABU, False), f"translate({X + 130} 860) scale(1.35)"); pendar(X + 366, 800, 118); grup(lambda: f(0, 0, EMAS, True), f"translate({X + 366} 860) scale(1.35)"); teks(X + 130, 930, "padam", 19, 600, True); teks(X + 366, 930, "menyala", 19, 600, True)
    grup(lambda: f(0, 0, ABU, False), f"translate({X + 130} 1030) scale(.5)"); grup(lambda: f(0, 0, EMAS, True), f"translate({X + 366} 1030) scale(.5)")
open(sys.argv[1], "w", encoding="utf8").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">' + "".join(out) + "</svg>")
