"""Tempat dan barang untuk empat kenangan, seluruhnya dipotong dan ditata dari mockup/gt (tanpa gambar baru).
Pakai: python tools/aset_kenangan.py  -> public/assets/gt/"""
from pathlib import Path
import numpy as np
from PIL import Image
from aset_klub import orang

AKAR = Path(__file__).resolve().parent.parent
GT, OUT = AKAR / "mockup/gt", AKAR / "public/assets/gt"
W, H = 720, 420
buka = lambda n: Image.open(GT / f"{n}.png").convert("RGBA")
TEPI = (62, 36, 40, 255)


def cabut(im, kotak, latar):
    """Potong satu benda dan buang latarnya: semua piksel yang `latar(r, g, b)` dan tersambung ke tepi kotak."""
    a = np.asarray(im.crop(kotak)).copy(); r, g, b = (a[..., i].astype(int) for i in range(3))
    boleh = latar(r, g, b); luar = np.zeros(boleh.shape, bool)
    luar[[0, -1]] = boleh[[0, -1]]; luar[:, [0, -1]] = boleh[:, [0, -1]]
    while True:
        baru = luar.copy()
        for ax in (0, 1):
            for k in (1, -1):
                q = np.roll(luar, k, ax)
                if ax == 0: q[0 if k == 1 else -1] = False
                else: q[:, 0 if k == 1 else -1] = False
                baru |= q & boleh
        if (baru == luar).all(): break
        luar = baru
    a[luar] = 0
    for _ in range(3):                                            # sisa garis ubin setebal satu piksel
        p = np.pad(a[..., 3] > 0, 1); a[~((p[:-2, 1:-1] | p[2:, 1:-1]) & (p[1:-1, :-2] | p[1:-1, 2:]))] = 0
    ys, xs = np.where(a[..., 3] > 0)
    return Image.fromarray(a).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


rumput = lambda r, g, b: (g > r - 6) & (g - b > 38) & (g > 110) & (r > 105)      # rumput kampung beserta bayangannya


def bahan():
    k = buka("kampung"); b = {}
    t = k.crop((0, 201, 46, 254)); t.paste(t.getpixel((44, 2)), (32, 36, 46, 53)); b["pohon"] = cabut(t, (0, 0, 46, 53), rumput); b["kendi"] = cabut(k, (226, 112, 246, 135), rumput)
    b["bangku"] = cabut(k, (169, 129, 211, 148), lambda r, g, b: rumput(r, g, b) | ((abs(r - g) < 26) & (abs(g - b) < 40)))
    p = k.crop((62, 214, 77, 236)); b["satu"] = p
    # Tumpukan peti selebar satu petak: dua susun berdampingan, dengan peti ketiga di atas belakang.
    o = Image.new("RGBA", (30, 30)); q = k.crop((148, 221, 163, 241))
    o.paste(p, (0, 8)); o.paste(p, (15, 8)); o.paste(p.crop((0, 0, 15, 9)), (8, 0)); b["peti"] = o
    # Tumpukan genteng: penghalang yang tidak bisa didorong.
    g = Image.new("RGBA", (30, 30), TEPI); g.paste(k.crop((61, 21, 89, 43)), (1, 1)); g.paste(k.crop((61, 70, 89, 76)), (1, 23)); b["genteng"] = g
    b["pagar"] = cabut(k, (0, 130, 101, 149), rumput)
    return b


POHON = ((-8, 4), (30, 20), (72, 2), (6, 66), (62, 58), (604, 6), (648, 30), (684, 4), (612, 76), (668, 84), (20, 330), (84, 356), (170, 340), (236, 366), (392, 362), (4, 384), (128, 392))


def kampung(hujan=False):
    """Jalan kampung dilebarkan jadi halaman lima petak (y 156-306). Warung dan petinya dilepas dari latar."""
    k = buka("kampung"); b = bahan(); o = Image.new("RGBA", (W, H)); X = 120
    bersih = k.copy()
    for x in (60, 110): bersih.paste(k.crop((165, 178, 215, 262)), (x, 178))
    petak = bersih.crop((165, 232, 195, 262))
    for y in range(0, H, 30):
        for x in range(0, W, 30): o.paste(petak, (x, y))
    if hujan: o.paste(k.crop((45, 0, 245, 156)), (445, 0))                                # rumah warga di kanan, tanpa musala
    else: o.paste(bersih.crop((0, 0, 480, 156)), (X, 0))
    for x in ((0, 60, 120, 180, 240, 300, 360, 390, 645, 660) if hujan else (0, 60, 600, 660)): o.paste(bersih.crop((174, 150, 234, 158)), (x, 150))
    for y in range(156, 306, 30):
        for x, sx in ((0, 180), (120, 180), (240, 240), (360, 300), (480, 360), (600, 180)): o.paste(bersih.crop((sx, 159, sx + 120, 178)), (x, y)); o.paste(bersih.crop((sx, 160, sx + 120, 171)), (x, y + 19))
    for x in range(0, W, 60): o.paste(bersih.crop((165, 190, 225, 204)), (x, 304))
    sawah = k.crop((216, 203, 480, 270)); o.paste(sawah, (456, 320))
    for y in (387, 402, 417): o.paste(k.crop((216, 240, 480, 255)), (456, y))
    pohon = [p for p in POHON if not (hujan and p[0] in (604, 612, 236))] + ([(130, 14), (190, 40), (248, 8), (150, 84), (232, 78), (396, 20), (404, 88)] if hujan else [(104, 48), (580, 22), (592, 58), (330, 338), (290, 398)])
    if hujan: selokan(o)
    for x, y in pohon: o.paste(b["pohon"], (x, y), b["pohon"])
    if hujan: a = np.asarray(o).astype(float); a[..., :3] *= (.47, .56, .74); o = Image.fromarray(a.astype(np.uint8))
    return o, b


def selokan(o, x0=330, lebar=60):
    """Selokan dua petak dari atas ke bawah peta. Tepinya dari pematang sawah, airnya butiran bertingkat dengan warna yang sama."""
    k = buka("kampung"); rng = np.random.default_rng(7); tepi = k.crop((217, 214, 225, 270))
    air = np.zeros((H, lebar, 4), np.uint8); air[:] = (104, 134, 142, 255)
    for _ in range(420):
        x, y, n = rng.integers(0, lebar - 9), rng.integers(0, H), rng.integers(3, 9); air[y, x:x + n, :3] = ((128, 162, 168), (90, 116, 126), (150, 184, 186))[rng.integers(3)]
    o.paste(Image.fromarray(air), (x0, 0))
    for y in range(0, H, 56): o.paste(tepi, (x0, y)); o.paste(tepi.transpose(0), (x0 + lebar - 8, y))


def hangat(im, gelap=1.0):
    """Biru ruang Hisab jadi kayu hangat; gulungan kertas yang memang hangat dibiarkan."""
    a = np.asarray(im.convert("RGBA")).astype(float).copy(); t = a[..., :3].mean(-1); m = a[..., 2] > a[..., 0] + 4
    for i, titik in enumerate(((40, 92, 158, 214), (28, 62, 114, 176), (34, 52, 84, 134))): a[..., i] = np.where(m, np.interp(t, (20, 60, 110, 190), titik) * gelap, a[..., i])
    return Image.fromarray(a.astype(np.uint8))


biru = lambda r, g, b: (b > r + 2) | ((r > 150) & (b < 175) & (r - b < 70) & (g < 190))          # lantai Hisab dan pendar kertasnya
ungu = lambda r, g, b: (b > r + 8) & (r < 75)                                                    # lantai dan dinding klub


def isi_rak(im):
    """Rak klub untuk rumah Ibu: botol minuman dibuang, diganti kotak obat, toples, dan mangkuk."""
    a = np.asarray(im).copy(); h, w = a.shape[:2]; atas = next(y for y in range(h) if (a[y, :, 3] > 0).sum() > w * .8)
    a[:atas] = 0; kayu = np.array((168, 106, 72, 255)); a[atas:atas + 5, 3:w - 3] = kayu; a[atas, 2:w - 2] = TEPI
    y0, y1 = atas + 12, atas + 23; a[y0:y1, 4:w - 4] = (74, 44, 44, 255)
    for i, warna in enumerate(((236, 236, 228), (196, 92, 74), (108, 158, 164), (236, 206, 128), (236, 236, 228), (150, 178, 110), (196, 92, 74), (108, 158, 164))):
        x, t = 7 + i * 7, (8, 6, 9, 7)[i % 4]
        if x + 5 > w - 4: break
        a[y1 - t:y1, x:x + 5] = (*warna, 255); a[y1 - t, x:x + 5] = TEPI; a[y1 - t:y1, x + 5] = TEPI
    return Image.fromarray(a)


def obat():
    """Botol obat kecil bertutup putih."""
    p = ["..####..", ".#wwww#.", ".#wwww#.", "..####..", ".#oooo#.", "#ollllo#", "#ol++lo#", "#ollllo#", "#oooooo#", "#oooooo#", ".######."]
    w = {"#": TEPI, "w": (246, 246, 240, 255), "o": (214, 128, 52, 255), "l": (250, 240, 214, 255), "+": (206, 70, 66, 255), ".": (0, 0, 0, 0)}
    o = Image.new("RGBA", (8, 11))
    for y, b in enumerate(p):
        for x, c in enumerate(b): o.putpixel((x, y), w[c])
    return o


def perabot():
    c, h, b = buka("klub"), buka("hisab"), {}
    b["sofa"] = cabut(c, (381, 45, 453, 90), lambda r, g, b: b > r + 4); b["meja"] = cabut(c, (352, 60, 382, 90), ungu); b["rak"] = cabut(c, (29, 28, 99, 74), ungu)
    b["kertas"] = cabut(h, (90, 172, 119, 200), biru); b["buku"] = h.crop((217, 139, 263, 169))
    b["rak"] = isi_rak(b["rak"])
    n = Image.new("RGBA", (122, 29)); g = c.crop((58, 88, 119, 116)); n.paste(g.transpose(0), (0, 0)); n.paste(g, (61, 0)); b["konter"] = n
    return b


def papan(o, kotak, terang=1.0):
    """Dinding atau lantai papan kayu dari dinding rumah kampung."""
    g = buka("kampung").crop((157, 93, 169, 127)); a = np.asarray(g).astype(float); a[..., :3] = np.clip(a[..., :3] * terang, 0, 255); g = Image.fromarray(a.astype(np.uint8))
    x0, y0, x1, y1 = kotak; t = Image.new("RGBA", (x1 - x0, y1 - y0))
    for y in range(0, y1 - y0, 34):
        for i, x in enumerate(range(0, x1 - x0, 12)): t.paste(g if (i // 5 + y // 34) % 2 else g.transpose(0), (x, y))
    o.paste(t, (x0, y0))


def kantor():
    h, k, b, o = buka("hisab"), buka("kampung"), {**bahan(), **perabot()}, Image.new("RGBA", (W, H))
    lantai = hangat(h.crop((270, 150, 330, 210)), 1.05); rak = hangat(h.crop((280, 0, 346, 93)))
    for y in range(90, H, 60):
        for x in range(0, W, 60): o.paste(lantai, (x, y))
    for x in range(0, W, 66): o.paste(rak, (x, 0))
    papan(o, (264, 0, 462, 88), .8); o.paste((70, 44, 40, 255), (264, 86, 462, 93))
    for x in (290, 396): o.paste(k.crop((69, 90, 108, 118)), (x, 32))
    def taruh(n, x, y): o.paste(b[n], (x, y), b[n])
    taruh("konter", 452, 168); taruh("sofa", 40, 100); taruh("meja", 116, 118)
    taruh("konter", 170, 214); taruh("buku", 208, 206)                        # meja Asep dengan buku kas
    return o


def rumah():
    """Rumah Ibu: satu ruangan di tengah gelap."""
    k, b, o = buka("kampung"), {**bahan(), **perabot()}, Image.new("RGBA", (W, H), (14, 10, 16, 255))
    papan(o, (120, 122, 600, 360), .84); papan(o, (120, 60, 600, 124), 1.05); o.paste((58, 36, 36, 255), (120, 120, 600, 125)); o.paste((40, 26, 30, 255), (120, 54, 600, 61))
    for x in (190, 470): o.paste(k.crop((69, 90, 108, 118)), (x, 72))
    for x in (114, 600): o.paste((40, 26, 30, 255), (x, 54, x + 6, 366))
    o.paste((40, 26, 30, 255), (114, 360, 606, 366)); papan(o, (336, 360, 384, 420), .8)      # ambang pintu keluar
    def taruh(n, x, y): o.paste(b[n], (x, y), b[n])
    taruh("rak", 262, 92); taruh("meja", 190, 128); taruh("meja", 548, 262); taruh("konter", 372, 118); taruh("kendi", 344, 122); taruh("bangku", 140, 330); taruh("peti", 562, 126)
    taruh("sofa", 150, 212)
    return o


def sosok():
    """Amal yang datang sebagai bayangan: siluet orang yang belum jelas, larut jadi butiran ke arah kaki."""
    a = np.asarray(buka("umat2-2")).copy(); h, w = a.shape[:2]; m = a[..., 3] > 0; y, x = np.mgrid[:h, :w]
    dalam = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    o = np.zeros_like(a); o[m] = (214, 232, 240, 255); o[dalam] = (120, 146, 164, 255)
    o[((x * 7 + y * 13) % 11 / 11 > (h - y) / 16) | (dalam & ((x + y * 2) % 5 == 0))] = 0
    return Image.fromarray(o)


def rapi():
    """Wujud amal baik: orang dari umat Mahsyar dengan jubah putih bersih berhias emas dan tepi yang bercahaya."""
    a = np.asarray(buka("umat-3")).copy(); r, g, b = (a[..., i].astype(int) for i in range(3)); y = np.mgrid[:a.shape[0], :a.shape[1]][0]
    kain = (a[..., 3] > 0) & (y >= 28) & (y < 45) & (abs(r - g) < 34) & (r > 150) & (r - b < 70) & (g > 130)
    t = a[..., :3].mean(-1)
    for i, titik in enumerate(((206, 255), (212, 255), (226, 250))): a[..., i] = np.where(kain, np.interp(t, (165, 226), titik), a[..., i])
    emas = np.array((232, 184, 84)); ys = np.where(kain.any(1))[0]
    a[(y == ys.max()) & kain, :3] = emas; a[(y == ys.min()) & kain, :3] = emas
    tengah = a.shape[1] // 2
    for yy in range(ys.min(), ys.min() + 8): a[yy, tengah - 1:tengah + 1][kain[yy, tengah - 1:tengah + 1], :3] = emas
    a[23, [10, 15]] = a[24, 14]                                                                   # senyum tipis
    return Image.fromarray(a)


def kumal():
    """Wujud amal buruk: orang yang sama, tetapi rambutnya kusut, mukanya pucat dan muram, bajunya robek serta bernoda."""
    a = np.asarray(buka("umat-3")).copy(); h, w = a.shape[:2]; r, g, b = (a[..., i].astype(int) for i in range(3)); y, x = np.mgrid[:h, :w]
    ada = a[..., 3] > 0; kain = ada & (y >= 28) & (y < 45) & (abs(r - g) < 34) & (r > 150) & (r - b < 70) & (g > 130); kulit = ada & ~kain & (r > 140) & (r - b > 35)
    t = a[..., :3].mean(-1); tinta = (44, 32, 40, 255)
    for i, titik in enumerate(((92, 142), (78, 122), (70, 104))): a[..., i] = np.where(kain, np.interp(t, (165, 226), titik), a[..., i])
    for i, titik in enumerate(((172, 226), (126, 178), (104, 148))): a[..., i] = np.where(kulit, np.interp(t, (120, 210), titik), a[..., i])
    for cx, cy, rx, ry in ((9, 36, 2.6, 1.6), (15, 41, 3.2, 1.8), (17, 32, 1.6, 1.4)):          # noda di baju
        a[kain & (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1), :3] = (88, 72, 66)
    for yy, xx in ((22, 8), (22, 9), (23, 8), (20, 18), (21, 18), (21, 17)): a[yy, xx, :3] = (164, 122, 100) # kotoran di pipi
    a[25, [10, 15]] = a[24, 14]                                                                   # mulut murung
    for xx, yy in ((6, 17), (17, 17)): a[yy, xx:xx + 3] = a[16, 9]
    for xx, yy in ((5, 17), (6, 16), (7, 16), (8, 15), (16, 15), (17, 16), (18, 16), (19, 17)): a[yy, xx] = tinta  # alis turun ke luar
    bawah = np.where(kain.any(1))[0].max()
    for i, xx in enumerate(np.where(kain[bawah - 1])[0]):                                       # ujung baju compang-camping
        n = (0, 0, 2, 3, 1, 0, 0, 1, 3, 2, 0)[i % 11]
        for yy in range(bawah + 1 - n, bawah + 1): a[yy, xx] = tinta
    o = np.zeros((h + 2, w + 6, 4), np.uint8); o[2:, 3:-3] = a; rambut = (58, 44, 50, 255)
    # Jambul kusut: tiap gumpal lebar di pangkal dan meruncing, bergaris tepi seperti rambut Asep.
    for xx, n, miring in ((8, 3, -1), (13, 3, 1), (19, 3, -1), (24, 3, 1)):
        dasar = 2 + int(np.where(ada[:, min(w - 1, max(0, xx - 3))])[0].min())
        for k in range(n):
            cx, lebar = xx + (k * miring) // 2, max(0, 2 - k * 2 // n)
            for dx in range(-lebar - 1, lebar + 2):
                yy = dasar - k
                if 0 <= yy < h and 0 <= cx + dx < w + 6: o[yy, cx + dx] = tinta if (abs(dx) == lebar + 1 and k) or k == n - 1 else rambut
    for sisi, d in ((3, -1), (w + 2, 1)):                                                       # helai yang mencuat di samping
        for yy in (12, 16):
            for k in range(3): o[yy + 3 - k // 2, sisi + d * (k - 1)] = tinta
    return Image.fromarray(o)


def wujud(im, nama):
    """Lembar 8 gambar: 2 diam, lalu 6 langkah bayangan samar terisi menjadi wujudnya, butir demi butir dari kaki ke kepala."""
    orang(im, nama); orang(sosok(), "_samar"); jadi = np.asarray(Image.open(OUT / f"{nama}.png"))[:, :40]; samar = np.asarray(Image.open(OUT / "_samar.png"))[:, :40]; (OUT / "_samar.png").unlink()
    bayer = np.tile(np.array(((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))), (13, 10))[:50] / 16; y = np.mgrid[:50, :40][0]
    o = Image.new("RGBA", (320, 50)); o.paste(Image.open(OUT / f"{nama}.png"), (0, 0))
    for k in range(6):
        v = (k + 1) / 7 * 1.9 - (49 - y) / 49 * .9; f = np.where((bayer < v)[..., None], jadi, samar); o.paste(Image.fromarray(f), (80 + k * 40, 0))
    o.save(OUT / f"{nama}.png", optimize=True)


def simpan(im, nama): im.save(OUT / f"{nama}.png", optimize=True)


if __name__ == "__main__":
    o, b = kampung(); simpan(o.convert("RGB"), "k-kampung")
    simpan(kampung(True)[0].convert("RGB"), "k-hujan"); simpan(kantor().convert("RGB"), "k-kantor"); simpan(rumah().convert("RGB"), "k-rumah")
    b |= perabot()
    for n in ("peti", "genteng", "kertas"): simpan(b[n], n)
    simpan(obat(), "obat")
    for n in ("kakek", "anak", "bos", "ibu"): orang(buka(n), n)
    orang(sosok(), "sosok"); wujud(rapi(), "amal-rapi"); wujud(kumal(), "amal-kumal")
