"""Sketsa kasar kristal puzzle cahaya. python tools/sketsa_kristal.py <keluar.svg>"""
import math, random, sys
R = random.Random(11); out = []; TINTA = "#3a3346"
j = lambda p, k=1.2: (p[0] + R.uniform(-k, k), p[1] + R.uniform(-k, k))
def garis(ps, w=2.0, tutup=False, a=.9, k=1.2):
    ps = list(ps) + ([ps[0]] if tutup else [])
    for n in range(2):  # dua goresan, seperti pensil
        q = [j(p, k) for p in ps]; d = f"M{q[0][0]:.1f} {q[0][1]:.1f}"
        for u, v in zip(q, q[1:]): m = j(((u[0] + v[0]) / 2, (u[1] + v[1]) / 2), k * .8); d += f"Q{m[0]:.1f} {m[1]:.1f} {v[0]:.1f} {v[1]:.1f}"
        out.append(f'<path d="{d}" fill="none" stroke="{TINTA}" stroke-width="{w * (1 if n == 0 else .5):.1f}" stroke-linecap="round" stroke-linejoin="round" opacity="{a * (1 if n == 0 else .5):.2f}"/>')
def isi(ps, w, o=1): out.append('<polygon points="' + " ".join(f"{x:.1f},{y:.1f}" for x, y in ps) + f'" fill="{w}" opacity="{o}"/>')
def arsir(a, b, c, n=7, w=1):
    """n goresan sejajar a->b, bergeser ke arah c."""
    for i in range(n): t = i / n; garis([(a[0] + c[0] * t, a[1] + c[1] * t), (b[0] + c[0] * t, b[1] + c[1] * t)], w, a=.32, k=.8)
BIRU = ("#f4fbff", "#cfe6f6", "#9fc4e6", "#6f97cc"); ABU = ("#f1eef4", "#d3cedb", "#aea8ba", "#857e96"); EMAS = ("#fffbe2", "#ffe79a", "#ffcf57", "#e79a35"); BATU = ("#d9c1b2", "#b7998a", "#8e6f68")

def prisma(x, y, sudut, L, w, warna, miring=0):
    """Kristal bersegi enam: tiga sisi badan dan ujung runcing bersegi."""
    s = math.radians(sudut); u = (math.sin(s), -math.cos(s)); n = (math.cos(s), math.sin(s)); p = lambda a, b: (x + u[0] * a + n[0] * b, y + u[1] * a + n[1] * b)
    h = w / 2; bl, br, a1, a2 = p(0, -h * .86), p(0, h * .86), p(L * .74, -h), p(L * .8, h); m1, m2 = p(0, -h * .3), p(0, h * .42); c1, c2 = p(L * .68, -h * .34), p(L * .72, h * .46); t = p(L, h * (.1 + miring))
    isi([bl, m1, c1, a1], warna[1]); isi([m1, m2, c2, c1], warna[0]); isi([m2, br, a2, c2], warna[2]); isi([a1, c1, t], warna[0]); isi([c1, c2, t], warna[1]); isi([c2, a2, t], warna[3])
    arsir(p(L * .06, h * .5), p(L * .06, h * .84), (u[0] * L * .6, u[1] * L * .6), max(4, int(L / 11)))
    garis([bl, a1, t, a2, br], 2.6); garis([m1, c1, t], 1.5, a=.75); garis([m2, c2, t], 1.5, a=.75); garis([a1, c1, c2, a2], 1.4, a=.7)
    garis([p(L * .2, -h * .16), p(L * .5, -h * .2)], 1.1, a=.5); garis([p(L * .3, h * .1), p(L * .42, h * .26), p(L * .4, h * .4)], 1, a=.5)
def bongkah(x, y, w, h):
    ps = [(x - w * .5, y), (x - w * .44, y - h * .55), (x - w * .18, y - h), (x + w * .2, y - h * .92), (x + w * .46, y - h * .5), (x + w * .5, y)]; ps = [j(p, w * .035) for p in ps]; c = j((x - w * .04, y - h * .52), 2)
    isi(ps, BATU[1]); isi([ps[1], ps[2], ps[3], c], BATU[0]); isi([c, ps[3], ps[4], ps[5]], BATU[2]); garis(ps, 2.3, True); garis([ps[1], c, ps[3]], 1.2, a=.6); garis([c, ((ps[0][0] + ps[5][0]) / 2, y)], 1.2, a=.6); arsir((x + w * .3, y - h * .44), (x + w * .44, y - h * .1), (-w * .16, 0), 4)
def alas(x, y, w, n=5):
    out.append(f'<ellipse cx="{x}" cy="{y + 3}" rx="{w * .64}" ry="{w * .15}" fill="#b98c6a" opacity=".45"/>')
    for i in range(n): t = i / (n - 1) - .5; bongkah(x + t * w * .86, y + (6 if i % 2 else 0) - abs(t) * 10, w * R.uniform(.26, .34), w * R.uniform(.13, .2))
def pendar(x, y, r):
    for k in range(3): out.append(f'<circle cx="{x}" cy="{y}" r="{r * (1 - k * .25)}" fill="#ffd257" opacity=".14"/>')
    for i in range(12): a = i * math.pi / 6 + .2; garis([(x + math.cos(a) * r * .86, y + math.sin(a) * r * .86), (x + math.cos(a) * r * 1.06, y + math.sin(a) * r * 1.06)], 1.6, a=.5)

def gugus(x, y, w):      # A: semua ujungnya condong ke satu arah
    out.append(f'<ellipse cx="{x}" cy="{y + 4}" rx="105" ry="22" fill="#b98c6a" opacity=".45"/>')
    prisma(x - 46, y - 16, 62, 118, 26, w, .2); prisma(x - 78, y - 26, 30, 112, 26, w); prisma(x - 66, y - 12, 45, 236, 50, w, .1); prisma(x - 34, y - 6, 51, 150, 34, w, -.2); prisma(x - 86, y - 8, 38, 78, 20, w); prisma(x + 4, y, 58, 66, 20, w)
    for a, b, c, d in ((-82, 6, 46, 30), (-44, 12, 60, 34), (4, 13, 52, 28), (44, 9, 34, 20)): bongkah(x + a, y + b, c, d)
def lempeng(x, y, w):    # B: bidang pantul retak yang tertanam di batu
    p = [(-104, -10), (-92, -52), (-40, -118), (18, -186), (76, -214), (104, -196), (98, -140), (52, -78), (0, -26), (-46, 10)]; p = [(x + a, y + b) for a, b in p]; g = [(a * 1.0 + 15, b + 13) for a, b in p]
    out.append(f'<ellipse cx="{x}" cy="{y + 6}" rx="112" ry="24" fill="#b98c6a" opacity=".45"/>'); isi(g, w[3]); garis(g, 2.2, True); isi(p, w[1])
    c = [(x - 58, y - 44), (x - 12, y - 92), (x + 34, y - 140), (x + 74, y - 178)]
    isi([p[1], p[2], c[1], c[0]], w[0]); isi([p[2], p[3], c[2], c[1]], w[1]); isi([p[3], p[4], c[3], c[2]], w[0]); isi([c[0], c[1], p[8], p[9]], w[2]); isi([c[1], c[2], p[7], p[8]], w[1]); isi([c[2], c[3], p[6], p[7]], w[2]); isi([c[3], p[4], p[5], p[6]], w[0])
    garis(p, 2.8, True); garis([p[0]] + c + [p[5]], 1.6, a=.8)
    for a, b in ((p[2], c[1]), (c[1], p[8]), (p[3], c[2]), (c[2], p[7]), (p[1], c[0]), (c[0], p[9]), (p[4], c[3]), (c[3], p[6])): garis([a, b], 1.3, a=.65)
    garis([(x + 6, y - 120), (x + 18, y - 104), (x + 10, y - 86), (x + 26, y - 74)], 1.6, a=.7); garis([(x - 66, y - 70), (x - 30, y - 108)], 1.1, a=.5); garis([(x - 58, y - 68), (x - 40, y - 88)], 1.1, a=.5); arsir((x + 50, y - 128), (x + 80, y - 146), (-30, 34), 7)
    prisma(x + 42, y + 2, 20, 74, 24, w); prisma(x + 66, y + 4, 38, 50, 18, w); prisma(x - 104, y + 4, -14, 54, 20, w)
    for a, b, c1, d in ((-86, 12, 58, 38), (-34, 16, 64, 36), (24, 15, 56, 32), (72, 11, 46, 26)): bongkah(x + a, y + b, c1, d)
def oval(x, y, a, b, sudut, n=16, k=0):
    s = math.radians(sudut); q = []
    for i in range(n): t = i * 2 * math.pi / n; m = 1 + R.uniform(-k, k); q.append((x + math.cos(t) * a * m * math.cos(s) - math.sin(t) * b * m * math.sin(s), y + math.cos(t) * a * m * math.sin(s) + math.sin(t) * b * m * math.cos(s)))
    return q
def belah(x, y, a, b, sudut, w, n=20):
    """Batu geode terbelah: kulit batu, lapisan, dan gigi kristal di dalamnya."""
    l = oval(x, y, a, b, sudut, 14, .05); isi([(p + 12, q + 12) for p, q in l], BATU[2]); garis([(p + 12, q + 12) for p, q in l], 2, True); isi(l, BATU[1]); garis(l, 2.8, True)
    for f, c in ((.86, BATU[0]), (.78, w[2]), (.7, w[1])): o = oval(x, y, a * f, b * f, sudut, 18, .02); isi(o, c); garis(o, 1.3, True, .7)
    luar = oval(x, y, a * .68, b * .68, sudut, n); dalam = oval(x, y, a * .3, b * .26, sudut, n); isi(oval(x, y, a * .4, b * .36, sudut, 16), w[3])
    for i in range(n):
        A, B, T = luar[i], luar[(i + 1) % n], dalam[i]; M = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); isi([A, M, T], w[0]); isi([M, B, T], w[2]); garis([A, T, B], 1.5, a=.8); garis([M, T], .9, a=.5)
def geode(x, y, w):
    out.append(f'<ellipse cx="{x}" cy="{y + 6}" rx="108" ry="24" fill="#b98c6a" opacity=".45"/>'); belah(x + 4, y - 112, 134, 64, -45, w, 22); prisma(x + 34, y + 4, 24, 62, 22, w); prisma(x + 58, y + 6, 42, 44, 16, w)
    for a, b, c, d in ((-92, 12, 54, 38), (-44, 17, 66, 40), (14, 16, 56, 32), (66, 12, 44, 24)): bongkah(x + a, y + b, c, d)
def tunas(x, y, w):      # A: gugusan kecil tegak yang mekar
    for a, s, L, l in ((-20, -34, 70, 18), (20, 32, 66, 18), (-11, -15, 104, 22), (12, 14, 94, 22), (0, 0, 138, 30)): prisma(x + a, y - 6, s, L, l, w)
    alas(x, y + 4, 92)
def stalagmit(x, y, w):  # B: tiang batu alami berurat kristal
    p = [(-34, 0), (-25, -34), (-28, -52), (-16, -92), (16, -96), (24, -58), (20, -36), (34, 0)]; p = [(x + a, y + b) for a, b in p]; isi(p, BATU[1]); isi([p[3], p[4], p[5], p[6], p[7], (x + 8, y), (x + 4, y - 60)], BATU[2]); isi([p[1], p[2], p[3], (x - 6, y - 70), (x - 10, y - 30)], BATU[0]); garis(p, 2.6, True)
    u = [(x - 12, y - 4), (x - 4, y - 28), (x - 10, y - 50), (x + 2, y - 74), (x - 2, y - 96)]; out.append('<path d="M' + "L".join(f"{a:.1f} {b:.1f}" for a, b in u) + f'" fill="none" stroke="{w[1]}" stroke-width="8" stroke-linejoin="round"/>'); garis([(a - 4, b) for a, b in u], 1.2, a=.7); garis([(a + 4, b) for a, b in u], 1.2, a=.7); arsir((x + 14, y - 80), (x + 24, y - 8), (-10, 0), 4)
    prisma(x - 9, y - 90, -26, 40, 14, w); prisma(x + 10, y - 92, 24, 38, 14, w); prisma(x, y - 90, 0, 66, 22, w); alas(x, y + 4, 88)
def telur(x, y, w): belah(x - 4, y - 78, 74, 46, -90, w, 16); alas(x, y + 6, 96)

W, H = 1560, 1010; out.append(f'<rect width="{W}" height="{H}" fill="#f6efe2"/>')
teks = lambda x, y, s, b=26, w=700, c=TINTA: out.append(f'<text x="{x}" y="{y}" font-family="Segoe UI" font-size="{b}" font-weight="{w}" fill="{c}">{s}</text>')
for i, (nama, besar, kecil) in enumerate((("A  Gugusan condong", gugus, tunas), ("B  Lempeng retak", lempeng, stalagmit), ("C  Geode terbelah", geode, telur))):
    X = 20 + i * 512; out.append(f'<rect x="{X}" y="20" width="496" height="970" rx="18" fill="#efe2cc"/>'); teks(X + 24, 66, nama, 32)
    teks(X + 24, 104, "Batu yang diputar", 20, 600); 
    n = len(out); besar(0, 0, BIRU); isi2 = "".join(out[n:]); del out[n:]; out.append(f'<g transform="translate({X + 128} 380) scale(.92)">{isi2}</g><g transform="translate({X + 370} 380) scale(-.92 .92)">{isi2}</g>')
    teks(X + 112, 432, "arah 1", 18, 500); teks(X + 340, 432, "arah 2", 18, 500)
    teks(X + 24, 492, "Pengganti tiang", 20, 600); kecil(X + 130, 700, ABU); pendar(X + 366, 620, 96); kecil(X + 366, 700, EMAS); teks(X + 104, 752, "padam", 18, 500); teks(X + 336, 752, "menyala", 18, 500)
    teks(X + 24, 806, "Kira-kira sebesar ini di layar", 20, 600)
    for k, (f, w, s) in enumerate(((besar, BIRU, .36), (besar, EMAS, .36), (kecil, ABU, .44), (kecil, EMAS, .44))): n = len(out); f(0, 0, w); g = "".join(out[n:]); del out[n:]; out.append(f'<g transform="translate({X + 74 + k * 116} 930) scale({s})">{g}</g>')
open(sys.argv[1], "w", encoding="utf8").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">' + "".join(out) + "</svg>")
