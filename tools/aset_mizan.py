"""Alam Mizan: aula berpilar dilihat lurus dari atas, disusun dari potongan dua gambar (timbangan dari padang, pilar dari aula).
Lantai dan undakannya digambar kode supaya sudutnya sama dengan alam lain. python tools/aset_mizan.py"""
import random, sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from aset_hisab import lantai

AKAR = pathlib.Path(__file__).resolve().parent.parent
SUMBER, OUT = AKAR / "mockup/gt/sumber", AKAR / "public/assets/gt"
asli = lambda n: Image.open(SUMBER / f"mizan-{n}.jpeg").convert("RGB").resize((672, 378), Image.BOX)   # satu piksel gambar = 4 piksel berkas
P, A = asli("padang"), asli("aula")
HITAM = (22, 19, 18, 255); LEBAR, TINGGI, TENGAH, UNDAK, PILAR = 1280, 2882, 640, 380, 182
BARIS = range(150, TINGGI, 200)   # kaki tiap baris pilar
def sisi(y): return 150   # sama dengan PILLARS di src/scenes/mizan.ts


def lepas(kotak, benih, ambang=132):
    """Buang latar terang yang tersambung dari titik `benih`; garis tepi gelap jadi pagarnya."""
    g = P.crop(kotak); a = np.asarray(g).astype(int); terang = a.sum(2) / 3 > ambang; h, w = terang.shape
    buang = np.zeros((h, w), bool); antre = [(x - kotak[0], y - kotak[1]) for x, y in benih]
    while antre:
        x, y = antre.pop()
        if 0 <= x < w and 0 <= y < h and terang[y, x] and not buang[y, x]: buang[y, x] = True; antre += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    # Sisa latar di sela mata rantai: pucat dan hampir tanpa warna.
    pucat = (a.min(2) > 158) & (a.max(2) - a.min(2) < 36)
    o = np.dstack([a, np.where(buang | pucat, 0, 255)]).astype(np.uint8)
    return Image.fromarray(o, "RGBA")


def logam(g):
    """Perunggu yang lebih hangat dan lebih tua, supaya senada dengan aula."""
    a = np.asarray(g).astype(float); k = a[..., :3]; t = k.mean(2, keepdims=True)
    k = (k * .55 + t * .45 * np.array((1.12, .98, .72))) * np.array((1.1, .98, .84)); k = (k - 118) * 1.18 + 108
    return Image.fromarray(np.dstack([np.clip(k, 0, 255), a[..., 3:]]).astype(np.uint8), "RGBA")


def timbangan():
    piring = lepas((212, 59, 296, 175), [(212, 60), (295, 60), (212, 174), (295, 174), (246, 120), (262, 120), (240, 128), (268, 128)])
    q = np.asarray(piring).copy(); q[:15, :, 3][:, np.abs(np.arange(84) - 41) > 5] = 0; piring = Image.fromarray(q)   # sisa palang di atas rantai
    x = lepas((240, 44, 434, 72), [(240, 44), (433, 44), (240, 71), (433, 71), (300, 71), (370, 71), (250, 57), (420, 57), (290, 45), (380, 45)], 162)
    d = np.asarray(x).copy(); d[:, :, 3][:, 80:113] = np.where(True, d[:, :, 3][:, 80:113], 0)
    # Gantungan rantai ikut piringan, bukan palang.
    for a in (9, 173): d[15:, a:a + 7, 3] = np.where(np.arange(d.shape[0])[15:, None] > 22, 0, d[15:, a:a + 7, 3])
    palang = Image.fromarray(d)
    t = lepas((288, 24, 385, 219), [(288, 24), (384, 24), (288, 100), (384, 100), (288, 160), (384, 160), (318, 130), (350, 130), (288, 40), (384, 40)], 150)
    b = np.asarray(t).copy(); yy, xx = np.mgrid[0:b.shape[0], 0:b.shape[1]]; X, Y = xx + 288, yy + 24
    b[..., 3][(Y < 163) & ((X < 324 - 0) | (X > 348))] = 0
    b[..., 3][(Y < 72) & ((X < 327) | (X > 345))] = 0
    kiri = np.interp(Y, [163, 172, 172.1, 200, 217], [306, 306, 299, 294, 292]); b[..., 3][(Y >= 163) & ((X < kiri) | (X > 671 - kiri))] = 0
    b[..., 3][Y > 216] = 0
    for x0, x1 in ((298, 322), (349, 372)): b[(Y >= 209) & (X >= x0) & (X < x1)] = np.repeat(b[209 - 24:, 330 - 288][:, None], x1 - x0, 1).reshape(-1, 4)
    m = Image.new('L', (97, 195)); ImageDraw.Draw(m).polygon([(x - 288, y - 24) for x, y in ((336, 25), (339, 31), (342, 37), (341, 41), (341, 48), (330, 48), (331, 41), (329, 37), (332, 31))], fill=255); m = np.asarray(m) > 0
    b[m] = np.dstack([np.asarray(P.crop((288, 24, 385, 219))), np.full((195, 97), 255)])[m]
    return logam(palang), logam(piring), logam(Image.fromarray(b))


def pilar():
    f = lambda x, y: ((25 + x * .3125) * 4, (37.5 + y * .3125) * 4)
    m = Image.new("L", (672 * 4, 378 * 4)); d = ImageDraw.Draw(m); K = lambda *k: (*f(k[0], k[1]), *f(k[2], k[3]))
    d.ellipse(K(46, 57, 221, 138), fill=255); d.rectangle(K(46, 97, 221, 118), fill=255); d.ellipse(K(46, 80, 221, 158), fill=255)
    d.ellipse(K(62, 110, 206, 187), fill=255); d.ellipse(K(72, 150, 201, 228), fill=255); d.rectangle(K(81, 180, 196, 640), fill=255)
    d.ellipse(K(72, 585, 212, 675), fill=255); d.ellipse(K(62, 605, 220, 712), fill=255)
    m = m.resize((672, 378), Image.BOX).point(lambda v: 255 if v > 127 else 0)
    g = A.convert("RGBA"); g.putalpha(m); g = g.crop((36, 52, 98, 262))
    o = Image.new("RGBA", (84, 240)); e = ImageDraw.Draw(o)                                 # alas persegi tebal: muka atasnya mengelilingi kaki pilar
    e.rectangle([0, 174, 83, 239], fill=HITAM); e.rectangle([1, 175, 82, 221], fill=(128, 117, 97, 255)); e.rectangle([1, 222, 82, 238], fill=(74, 66, 55, 255))
    e.line([1, 221, 82, 221], fill=(160, 147, 121, 255)); e.line([1, 175, 1, 221], fill=(146, 134, 111, 255)); e.line([82, 175, 82, 221], fill=(104, 95, 79, 255))
    e.line([1, 238, 82, 238], fill=(48, 42, 35, 255)); e.line([36, 223, 36, 238], fill=(48, 42, 35, 255)); e.line([24, 215, 24, 221], fill=(94, 85, 70, 255))
    e.ellipse([6, 184, 76, 216], fill=(108, 98, 81, 255)); e.ellipse([10, 186, 72, 211], fill=(84, 75, 62, 255))    # bayangan sentuh di kaki pilar
    o.alpha_composite(g, (11, 0))
    p = Image.new("RGBA", (84, PILAR)); p.paste(o.crop((0, 0, 84, 92)), (0, 0)); p.paste(o.crop((0, 92 + 240 - PILAR, 84, 240)), (0, 92)); o = p   # badan pilar dipendekkan supaya tidak menutup pilar di belakangnya
    a = np.asarray(o).astype(float).copy(); a[..., :3] = a[..., :3] * np.array((1.06, 1.0, .88)); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def undakan(o):
    """Altar tiga undakan, dengan kaki timbangan tepat di tengah puncaknya, dari bahan aulanya sendiri: tepi batu penutup dan muka bata dari tembok labirin, puncaknya ubin yang segaris dengan lantai."""
    from aset_labirin import BANGUNAN, bidang, kotak
    x0, y0, x1, y1 = kotak(1, 1); y0 += round((y1 - y0) * .4); MUKA = 14
    bata = np.clip((np.asarray(BANGUNAN[0].crop((x0 + 5, y0 + 231, x1 - 5, y1 - 2)).resize((88, MUKA), Image.BOX)).astype(float) - 128) * 1.12 + 128, 0, 255) * .8
    puncak = np.asarray(ubin(LEBAR, UNDAK + 140, (134, 121, 97)).convert("RGB")).astype(float); b = Image.new("RGBA", o.size); d = ImageDraw.Draw(b)
    for k, alfa in ((7, 50), (3, 95)): d.rounded_rectangle([TENGAH - 172 - k, UNDAK - 38, TENGAH + 171 + k, UNDAK + 100 + k], 5, fill=(18, 12, 8, alfa))
    o.alpha_composite(b)
    for n, (l, a, z) in enumerate(((172, UNDAK - 62, UNDAK + 86), (158, UNDAK - 68, UNDAK + 60), (144, UNDAK - 74, UNDAK + 34))):    # setengah lebar, tepi belakang, tepi depan bidang atasnya
        w, h = l * 2, z - a; m = np.zeros((h + 2, w + 2), bool); m[1:-1, 1:-1] = True; g = np.asarray(bidang(m, 11 + n).convert("RGB")).astype(float)[1:-1, 1:-1] * np.array((.98, .93, .84))
        if n == 2: g[11:-11, 11:-11] = puncak[a + 11:z - 11, TENGAH - l + 11:TENGAH + l - 11]; g[11:13, 11:-11] *= .72; g[11:-11, 11:13] *= .8
        else: g[10:-10, 10:-10] = np.array((104, 86, 62))
        f = np.zeros((h + MUKA, w, 3)); f[:h] = g; f[h:] = np.tile(bata, (1, w // 88 + 2, 1))[:, n * 31:n * 31 + w]; f[h - 1] = (206, 170, 112); f[h] *= .45; f[-3:] *= .8
        f[0] = f[-1] = HITAM[:3]; f[:, 0] = f[:, -1] = HITAM[:3]
        if n: q = Image.new("RGBA", o.size); ImageDraw.Draw(q).rectangle([TENGAH - l - 3, a + 6, TENGAH + l + 2, z + MUKA + 4], fill=(18, 12, 8, 95)); o.alpha_composite(q)    # bayangan ke undakan di bawahnya
        # Pinggirnya gompal: gigitan kecil di sepanjang tepi dan sudut yang patah, bergaris gelap mengikuti bentuknya.
        T = h + MUKA; isi = np.ones((T, w), bool); rng = np.random.default_rng(21 + n); K = lambda q: isi.__setitem__(q, False)
        for u, v in ((0, 0), (0, 1), (1, 0), (1, 1)):
            for k in range(3): p = int(rng.integers(3 - k, 6 - k)); K((slice(k, k + 1) if not u else slice(T - k - 1, T - k), slice(0, p) if not v else slice(w - p, w)))
        for _ in range(w // 26): x, p = int(rng.integers(8, w - 14)), int(rng.integers(2, 6)); e = rng.random() < .5; K((slice(0, 1) if e else slice(T - 1, T), slice(x, x + p))); K((slice(1, 2) if e else slice(T - 2, T - 1), slice(x + 1, x + p - 1)))
        for _ in range(T // 16): y, p = int(rng.integers(8, T - 12)), int(rng.integers(2, 6)); e = rng.random() < .5; K((slice(y, y + p), slice(0, 1) if e else slice(w - 1, w))); K((slice(y + 1, y + p - 1), slice(1, 2) if e else slice(w - 2, w - 1)))
        t = np.pad(isi, 1); garis = isi & ~(t[:-2, 1:-1] & t[2:, 1:-1] & t[1:-1, :-2] & t[1:-1, 2:]); f[garis] = HITAM[:3]
        q = Image.new("RGBA", o.size); q.paste(Image.fromarray(np.dstack([np.clip(f, 0, 255), isi * 255]).astype(np.uint8), "RGBA"), (TENGAH - l, a)); o.alpha_composite(q)


def ubin(w, h, dasar=(122, 111, 91), S=44, KIRI=178, ATAS=1262):
    """Seluruh lantai aula: satu ubin = satu petak labirin = satu dorongan. Nada, noda, dan retaknya sama dengan `lantai` di aset_hisab; tidak selang-seling."""
    acak = random.Random(5); rng = np.random.default_rng(5); o = np.zeros((h, w, 3), float); dasar = np.array(dasar)
    for y in range(ATAS % S - S, h, S):
        for x in range(KIRI % S - S, w, S):
            a, b, p, q = max(0, x), min(w, x + S), max(0, y), min(h, y + S); c = dasar * acak.uniform(.94, 1.05); o[p:q, a:b] = c
            o[p:p + 1, a:b] = c * 1.13; o[p:q, a:a + 1] = c * 1.08; o[max(p, y + S - 2):q, a:b] = c * .7; o[p:q, max(a, x + S - 2):b] = c * .7
            if q - p < S or b - a < S: continue
            for _ in range(acak.randrange(2, 5)): u, v = acak.randrange(a, b - 2), acak.randrange(p, q - 2); o[v, u:min(u + acak.randrange(1, 5), b - 2)] *= acak.choice((.88, 1.09))
            if acak.random() < .2:                                                              # retak dari tepi ubin
                u, v = acak.randrange(a + 8, b - 8), p
                while v < q - 3 and a < u < b - 3 and acak.random() < .94: o[v, u] *= .55; v += 1; u += acak.choice((-1, 0, 0, 1))
    k = Image.fromarray((rng.random((h // 45 + 2, w // 45 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); o *= (.89 + .19 * np.round(np.asarray(k) / 255 * 5) / 5)[..., None]
    return Image.fromarray(np.dstack([np.clip(o, 0, 255), np.full((h, w), 255)]).astype(np.uint8), "RGBA")


def aula(ukuran=(LEBAR, TINGGI)):
    o = ubin(*ukuran); undakan(o); return o


def cahaya(o):
    """Tepi tenggelam dalam gelap, tengahnya disorot. Di permainan ini lapisan sendiri."""
    a = np.asarray(o.convert("RGB")).astype(float); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    r = np.hypot((x - TENGAH) / 580, (y - UNDAK - 40) / 400); t = np.clip(1.5 - r * .98, .16, 1.22)
    lorong = .8 - np.abs(x - TENGAH) / 1700; t = np.where(y > UNDAK, np.maximum(t, np.clip(lorong, .2, 1)), t)   # lorong panjang menuju timbangan tetap terbaca
    a *= t[..., None] * np.array((1.04, .99, .9)); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")


def susun(sudut=0, geser=0):
    """Contoh utuh: `sudut` = kemiringan palang dalam derajat (positif = kiri turun)."""
    palang, piring, tiang = timbangan(); o = aula()
    def bayang(x, y, w, h, k):
        g = Image.new("RGBA", o.size); ImageDraw.Draw(g).ellipse([x - w, y - h, x + w, y + h], fill=(20, 14, 8, k)); o.alpha_composite(g)
    turun = np.sin(np.radians(sudut)) * 82; dasar = UNDAK + 4
    for s in (-1, 1): bayang(TENGAH + s * 82, dasar - 6, 36 + int(-s * turun * .3), 10, 95)
    bayang(TENGAH, dasar - 1, 48, 7, 110)
    atas = dasar - 193; p = palang.rotate(sudut, Image.NEAREST, center=(96.5, 16))
    o.alpha_composite(p, (TENGAH - 97, atas + 20)); o.alpha_composite(tiang, (TENGAH - 48, atas))
    for s in (-1, 1): o.alpha_composite(piring, (int(TENGAH + s * 82.5 * np.cos(np.radians(sudut)) - 42), int(round(atas + 35 - s * turun))))
    k = pilar(); m = k.transpose(Image.FLIP_LEFT_RIGHT)
    for y in BARIS:
        for x, g in ((sisi(y), k), (TENGAH * 2 - sisi(y), m)):
            # Bayangan menempel di kaki alas dan jatuh ke arah luar, menjauhi sorot di tengah.
            c = Image.new("RGBA", o.size); q = ImageDraw.Draw(c); l = -1 if x < TENGAH else 1
            q.polygon([(x - l * 42, y - 1), (x + l * 42, y - 60), (x + l * 70, y - 44), (x + l * 70, y + 9), (x - l * 34, y + 9)], fill=(16, 12, 8, 135)); o.alpha_composite(c)
            a = max(0, PILAR - y); o.alpha_composite(g.crop((0, a, 84, PILAR)), (x - 42, y - PILAR + a))
    o = cahaya(o); g = Image.new("RGBA", o.size); d = ImageDraw.Draw(g)
    for i in range(4): c = Image.new("RGBA", o.size); ImageDraw.Draw(c).polygon([(TENGAH - 60 + i * 11, 0), (TENGAH + 60 - i * 11, 0), (TENGAH + 175 - i * 26, UNDAK + 20), (TENGAH - 175 + i * 26, UNDAK + 20)], fill=(255, 226, 160, 13)); o.alpha_composite(c)
    return o


def bola():
    """Amal yang bisa dibawa: tiga ukuran, terang lalu gelap. Yang kecil justru yang berat."""
    o = Image.new("RGBA", (28 * 6, 28))
    for k, (tepi, isi, kilap) in enumerate((((150, 98, 30), [(232, 178, 74), (255, 220, 128), (255, 244, 200)], (255, 255, 246)), ((16, 8, 26), [(46, 28, 66), (72, 44, 98), (98, 64, 128)], (186, 150, 214)))):
        for j, r in enumerate((5, 8, 11)):
            y, x = np.mgrid[0:28, 0:28]; d = np.hypot(x - 13.5, y - 13.5); e = np.hypot(x - 13.5 + r * .3, y - 13.5 + r * .35); a = np.zeros((28, 28, 4), np.uint8)
            a[d <= r + 1] = (*tepi, 255); a[d <= r] = (*isi[0], 255); a[(d <= r) & (e < r * .95)] = (*isi[1], 255); a[(d <= r) & (e < r * .55)] = (*isi[2], 255); a[(d <= r) & (e < r * .2 + .4)] = (*kilap, 255)
            o.paste(Image.fromarray(a), (28 * (k * 3 + j), 0))
    o.save(OUT / "bola.png", optimize=True)


def pasang():
    palang, piring, tiang = timbangan()
    for n, g in (("mizan-palang", palang), ("mizan-piring", piring), ("mizan-tiang", tiang), ("mizan-pilar", pilar())): g.save(OUT / f"{n}.png", optimize=True); print(n, g.size)
    o = aula()
    for y in [k for k in BARIS if k < 1262]:
        for x in (sisi(y), TENGAH * 2 - sisi(y)):
            c = Image.new("RGBA", o.size); l = -1 if x < TENGAH else 1
            ImageDraw.Draw(c).polygon([(x - l * 42, y - 1), (x + l * 42, y - 60), (x + l * 70, y - 44), (x + l * 70, y + 9), (x - l * 34, y + 9)], fill=(16, 12, 8, 135)); o.alpha_composite(c)
    c = Image.new("RGBA", o.size); ImageDraw.Draw(c).ellipse([TENGAH - 48, UNDAK - 4, TENGAH + 48, UNDAK + 10], fill=(20, 14, 8, 110)); o.alpha_composite(c)
    cahaya(o).convert("RGB").quantize(160, dither=0).save(OUT / "mizan.png", optimize=True)


if __name__ == "__main__":
    bola(); pasang()
    a = susun(); b = susun(7)
    asep = Image.open(OUT / "asep-putih.png").convert("RGBA").crop((0, 0, 40, 50))
    for o in (a, b): ImageDraw.Draw(o).ellipse([TENGAH - 13, UNDAK + 130, TENGAH + 13, UNDAK + 138], fill=(52, 43, 32, 255)); o.alpha_composite(asep, (TENGAH - 20, UNDAK + 86))
    a.save(AKAR / "mockup/gt/mizan-aula-peta.png")
    for n, o in (("lurus", a), ("miring", b)): o.crop((TENGAH - 277, 62, TENGAH + 278, 374)).save(AKAR / f"mockup/gt/mizan-aula-{n}.png")
