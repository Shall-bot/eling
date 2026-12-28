"""Pilihan bentuk kristal kecil (1-4) dan kristal sumber sinar (P-R), langsung dalam piksel. -> mockup/gt/pilihan-kristal.png; tambah kata 'pasang' untuk memasang yang dipilih"""
import math, random
from PIL import Image, ImageDraw, ImageFont
from aset_geode import Kertas, KULIT, ABU, EMAS, BIRU, G, OUT

def prisma(K, x, y, s, L, l, w, tipis=False):
    """Kristal bersegi: tiga sisi badan, ujung bersegi yang tidak simetris, dan garis tepi gelap."""
    r = math.radians(s); u = (math.sin(r), -math.cos(r)); n = (math.cos(r), math.sin(r)); p = lambda q, v: (x + u[0] * q + n[0] * v, y + u[1] * q + n[1] * v); k = .8 if tipis else 1
    K.isi([p(-.5, -l - k), p(L - l * 1.5, -l - k), p(L + k * 1.3, -l * .15), p(L - l * 1.1, l + k), p(-.5, l + k)], w[4])
    a, b, t = p(L - l * 1.5, -l), p(L - l * 1.1, l), p(L, -l * .15); c, d = p(L - l * 1.9, -l * .35), p(L - l * 1.7, l * .4)
    K.isi([p(0, -l), a, c, p(0, -l * .35)], w[1]); K.isi([p(0, -l * .35), c, d, p(0, l * .4)], w[0]); K.isi([p(0, l * .4), d, b, p(0, l)], w[2]); K.isi([a, c, t], w[0]); K.isi([c, d, t], w[1]); K.isi([d, b, t], w[3])
def bongkah(K, x, y, w, h, i=1):
    K.isi([(x - w / 2, y), (x - w * .42, y - h * .6), (x - w * .12, y - h), (x + w * .3, y - h * .85), (x + w / 2, y - h * .35), (x + w / 2, y)], KULIT[i]); K.isi([(x - w * .42, y - h * .6), (x - w * .12, y - h), (x + w * .3, y - h * .85), (x - w * .02, y - h * .55)], KULIT[i - 1]); K.isi([(x - w * .02, y - h * .55), (x + w * .3, y - h * .85), (x + w / 2, y - h * .35), (x + w / 2, y), (x + w * .1, y)], KULIT[i + 2]); K.garis([(x - w / 2, y), (x - w * .42, y - h * .6), (x - w * .12, y - h), (x + w * .3, y - h * .85), (x + w / 2, y - h * .35), (x + w / 2, y)], G, .8)
def lonjong(x, y, a, b, n, g=0): return [(x + a * math.cos(i * 2 * math.pi / n + g), y + b * math.sin(i * 2 * math.pi / n + g)) for i in range(n)]
def rongga(K, x, y, a, b, w, n):
    K.isi(lonjong(x, y, a + 2.6, b + 2.6, 26), G); K.isi(lonjong(x, y, a + 1.8, b + 1.8, 26), KULIT[0]); K.isi(lonjong(x, y, a + .3, b + .3, 26), KULIT[3]); K.isi(lonjong(x, y, a - .4, b - .4, 26), w[2]); K.isi(lonjong(x, y, a * .62, b * .62, 22), w[3]); K.isi(lonjong(x, y, a * .34, b * .34, 18), w[4] if w is not EMAS else w[0])
    L = lonjong(x, y, a * .97, b * .97, n * 2)
    for i in range(n): f = .42 if i % 2 else .6; T = (x + (L[2 * i][0] - x) * f, y + (L[2 * i][1] - y) * f); K.isi([L[2 * i - 1], L[2 * i], T], w[0]); K.isi([L[2 * i], L[(2 * i + 1) % (2 * n)], T], w[1 + i % 2])
def permata(K, x, y, a, b, w):
    """Batu berpotongan: meja di tengah, dikelilingi bidang terang di kiri atas dan gelap di kanan bawah."""
    l, m, t = lonjong(x, y, a, b, 8, math.pi / 8), lonjong(x, y, a * .74, b * .74, 8, 0), lonjong(x, y - b * .05, a * .42, b * .42, 8, math.pi / 8); K.isi(lonjong(x, y, a + 1.1, b + 1.1, 8, math.pi / 8), w[4]); warna = (3, 3, 2, 1, 0, 0, 1, 2)
    for i in range(8): K.isi([l[i], l[i - 1], m[i]], w[warna[i]]); K.isi([m[i], m[(i + 1) % 8], l[i]], w[min(3, warna[i] + 1) if i % 2 else warna[i]]); K.isi([m[i], m[(i + 1) % 8], t[i]], w[(2, 3, 2, 1, 1, 0, 0, 1)[i]]); K.isi([t[i], t[i - 1], m[i]], w[(2, 2, 1, 1, 0, 1, 1, 2)[i]])
    K.isi(t, w[1]); K.isi([t[3], t[4], t[5], t[6]], w[0])

def k1(w): K = Kertas(36, 38); K.isi([(4, 34), (2, 24), (5, 13), (12, 6), (23, 5), (31, 12), (34, 24), (32, 34), (24, 36), (12, 36)], KULIT[2]); K.isi([(4, 34), (2, 24), (5, 13), (12, 6), (9, 20)], KULIT[1]); K.isi([(5, 13), (12, 6), (23, 5), (18, 10)], KULIT[0]); K.isi([(31, 12), (34, 24), (32, 34), (24, 36), (28, 24)], KULIT[3]); rongga(K, 17, 21, 10.5, 11.5, w, 12); bongkah(K, 6, 36.5, 9, 6); bongkah(K, 30, 36.5, 8, 5); return K.jadi()
def k2(w):
    K = Kertas(36, 38)
    for x, s, L, l in ((10, -32, 18, 2), (26, 32, 17, 2), (12.5, -19, 25, 2.3), (23.5, 19, 24, 2.3), (15, -9, 30, 2.6), (22, 11, 29, 2.4), (18, 0, 33, 3)): prisma(K, x, 34, s, L, l, w, True)
    for x, a, b in ((6, 11, 6), (30, 11, 6), (13, 11, 7), (23, 11, 6)): bongkah(K, x, 36.5, a, b)
    return K.jadi()
def k3(w): K = Kertas(36, 38); bongkah(K, 8, 33, 13, 12, 1); bongkah(K, 28, 33, 13, 12, 1); permata(K, 18, 17.5, 12, 13.5, w); bongkah(K, 11, 36.5, 14, 8); bongkah(K, 25, 36.5, 14, 7); bongkah(K, 18, 37, 9, 5); return K.jadi()
def k4(w): K = Kertas(36, 38); prisma(K, 23, 34, -24, 28, 3.4, w); prisma(K, 13, 34, 20, 34, 4.4, w); prisma(K, 25, 35, 32, 13, 2.4, w); prisma(K, 9.5, 35, -26, 12, 2.2, w); bongkah(K, 7, 36.5, 12, 6); bongkah(K, 28, 36.5, 13, 6); bongkah(K, 18, 37, 15, 8); return K.jadi()
def s1(w):
    K = Kertas(52, 58)
    for x, y, s, L, l in ((15, 50, -26, 22, 3.2), (37, 50, 26, 21, 3.2), (18.5, 50, -14, 36, 4.2), (34, 50, 15, 33, 4), (26, 51, 0, 48, 6.2)): prisma(K, x, y, s, L, l, w)
    for x, a, b in ((9, 15, 9), (43, 15, 9), (20, 17, 11), (34, 17, 10)): bongkah(K, x, 55, a, b)
    return K.jadi()
def s2(w): K = Kertas(52, 58); bongkah(K, 11, 50, 18, 17); bongkah(K, 41, 50, 18, 17); permata(K, 26, 26, 19, 22, w); bongkah(K, 15, 55, 21, 12); bongkah(K, 37, 55, 21, 11); bongkah(K, 26, 56, 13, 8); return K.jadi()
def s3(w): K = Kertas(52, 58); K.isi([(6, 53), (3, 36), (6, 18), (15, 6), (32, 3), (44, 13), (49, 32), (47, 52), (36, 56), (16, 56)], KULIT[2]); K.isi([(6, 53), (3, 36), (6, 18), (15, 6), (12, 28)], KULIT[1]); K.isi([(6, 18), (15, 6), (32, 3), (26, 10)], KULIT[0]); K.isi([(44, 13), (49, 32), (47, 52), (36, 56), (41, 34)], KULIT[3]); rongga(K, 24, 31, 15.5, 19, w, 14); bongkah(K, 8, 56, 13, 9); bongkah(K, 43, 56, 12, 7); return K.jadi()

if __name__ == "__main__":
    import sys
    if "pasang" in sys.argv:  # pilihan user: permata besar (Q) untuk semuanya
        s2(EMAS).save(OUT / "kristal.png", optimize=True); o = Image.new("RGBA", (104, 58)); o.paste(s2(ABU), (0, 0)); o.paste(s2(EMAS), (52, 0)); o.save(OUT / "pelita.png", optimize=True); sys.exit()
    F = lambda n: ImageFont.truetype("arialbd.ttf", n); W, H = 1500, 920; o = Image.new("RGB", (W, H), (226, 160, 106)); t = ImageDraw.Draw(o); D = (60, 30, 40); P = (216, 146, 94)
    def tempel(g, x, y, z): g = g.resize((g.width * z, g.height * z), 0); o.paste(g, (int(x - g.width / 2), int(y - g.height)), g)
    t.text((30, 18), "KRISTAL KECIL (padam dan menyala)", font=F(32), fill=D)
    for i, (f, n) in enumerate(((k1, "1  Geode kecil"), (k2, "2  Gugusan jarum"), (k3, "3  Permata bersegi"), (k4, "4  Kristal silang"))):
        X = 30 + i * 364; t.rounded_rectangle([X, 66, X + 348, 420], 16, fill=P); tempel(f(ABU), X + 90, 270, 4); tempel(f(EMAS), X + 256, 270, 4); tempel(f(ABU), X + 90, 365, 2); tempel(f(EMAS), X + 256, 365, 2); t.text((X + 18, 380), n, font=F(25), fill=D)
    t.text((30, 446), "KRISTAL SUMBER SINAR (yang di gambar kirimanmu)", font=F(32), fill=D); lama = Image.open(OUT / "kristal.png").convert("RGBA")
    for i, (g, n) in enumerate(((lama, "Sekarang"), (s1(EMAS), "P  Gugusan besar"), (s2(EMAS), "Q  Permata besar"), (s3(EMAS), "R  Geode emas"))):
        X = 30 + i * 364; t.rounded_rectangle([X, 494, X + 348, 890], 16, fill=P); tempel(g, X + 122, 800, 4); tempel(g, X + 288, 800, 2); t.text((X + 18, 850), n, font=F(25), fill=D)
    o.save(OUT.parents[2] / "mockup/gt/pilihan-kristal.png")
