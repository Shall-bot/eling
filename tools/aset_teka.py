"""Perabot puzzle: obor, tungku, rak, dan sekat berpintu di Hisab. python tools/aset_teka.py"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from aset_hisab import lantai, dinding, OUT
HITAM = (8, 12, 22, 255); EMAS = (214, 170, 84)
e = lambda k: tuple(min(255, int(c * k)) for c in EMAS) + (255,)
simpan = lambda g, n: g.save(OUT / f"{n}.png", optimize=True)


def benda():
    """Tungku dari satu lembar Gemini berlatar magenta, dikecilkan ke piksel game."""
    a = Image.open(OUT.parents[2] / "mockup/gt/sumber/teka-benda.jpeg").convert("RGB"); W, H = a.size; b = np.asarray(a).astype(int)
    latar = (b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70)   # magenta beserta tepi campurannya
    def ambil(r, c, w, warna=28, h=None):
        x0, y0 = c * W // 3, r * H // 2; k = latar[y0:y0 + H // 2, x0:x0 + W // 3]; m = ~k
        ys, xs = np.where(m.sum(1) > 6)[0], np.where(m.sum(0) > 6)[0]; kotak = (x0 + xs[0], y0 + ys[0], x0 + xs[-1] + 1, y0 + ys[-1] + 1)
        lebar, tinggi = kotak[2] - kotak[0], kotak[3] - kotak[1]; h = h or round(tinggi * w / lebar)
        t = Image.fromarray((~latar * 255).astype(np.uint8)).crop(kotak); g = np.asarray(a.crop(kotak)).astype(float) * (np.asarray(t)[..., None] / 255)
        p = np.asarray(t.resize((w, h), Image.BOX)).astype(float) / 255
        o = np.dstack([np.asarray(Image.fromarray(g[..., q].astype(np.float32)).resize((w, h), Image.BOX)) for q in range(3)]) / np.maximum(p, .01)[..., None]
        o = Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).quantize(warna, dither=0).convert("RGB")
        o = np.asarray(o).astype(int).copy(); isi = p > .5; pad = np.pad(isi, 1)
        tepi = isi & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]); o[tepi] = o[tepi] * .38   # garis tepi gelap seperti aset lain
        return Image.fromarray(np.dstack([o, isi * 255]).astype(np.uint8), "RGBA")
    simpan(ambil(1, 2, 50), "tungku")


ATAS = 30   # tebal bidang atas rak dan sekat


def muka(w):
    """Rak dua arah: muka selatannya setinggi dinding (92). Di bidang atas setebal ATAS, tepi utaranya memakai lis dan kepala tiang yang sama dengan tepi selatan, dicerminkan, dengan punggung batu di tengahnya."""
    g = Image.new("RGBA", (w, 92 + ATAS)); dinding(g, 0, w, ATAS); f = lambda q: Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(g)
    lis = np.asarray(g.crop((0, ATAS, w, ATAS + 14)).transpose(Image.FLIP_TOP_BOTTOM).convert("RGB")).astype(float) * .94
    batu = np.asarray(lantai(w, 40, (84, 110, 146)).crop((0, 4, w, 4 + ATAS)).convert("RGB")).astype(float); batu[-3:] *= 1.2; batu[-1] *= .55; batu[15:18] *= 1.12
    g.paste(f(batu), (0, 0)); g.paste(f(lis), (0, 1)); d.line([0, 15, w, 15], fill=tuple(int(c) for c in np.clip(batu[-1].mean(0), 0, 255)) + (255,))
    d.rectangle([0, 0, w - 1, 91 + ATAS], outline=HITAM); d.line([0, 90 + ATAS, w, 90 + ATAS], fill=HITAM); return g


def rak(w): simpan(muka(w), f"rak{w}")


LEMBAR = OUT.parents[2] / "mockup/gt/sumber/hisab-benda.jpeg"


def potong(k, w, h, warna=36, tepi=True, a=None, biru=True):
    """Satu benda dari lembar Gemini, dikecilkan ke piksel game dan batunya dibirukan seperti ruangannya."""
    a = (a or Image.open(LEMBAR).convert("RGB")).crop(k); b = np.asarray(a).astype(float); isi = ~((b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70))
    if biru: batu = b[..., 2] >= b[..., 0] - 4; b = np.where(batu[..., None], b * np.array((.76, .95, 1.02)), b)
    kecil = lambda q: np.asarray(Image.fromarray(q.astype(np.float32)).resize((w, h), Image.BOX))
    p = kecil(isi.astype(float)); o = np.dstack([kecil(b[..., c] * isi) for c in range(3)]) / np.maximum(p, .01)[..., None]
    o = np.asarray(Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).quantize(warna, dither=0).convert("RGB")).astype(float).copy(); m = p > .5
    if tepi: q = np.pad(m, 1); garis = m & ~(q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:]); o[garis] *= .4
    return Image.fromarray(np.dstack([np.clip(o, 0, 255), m * 255]).astype(np.uint8), "RGBA")


def sekat():
    """Dinding rak selebar ruangan dengan sela pintu, dan dua daun pintu yang bergeser ke balik dinding itu."""
    g = muka(1280); d = ImageDraw.Draw(g); T = 91 + ATAS; d.rectangle([600, 0, 679, T], fill=(0, 0, 0, 0))
    for x in (588, 680):
        d.rectangle([x, 0, x + 11, T], fill=(92, 116, 150, 255), outline=HITAM); d.line([x + 1, ATAS - 1, x + 10, ATAS - 1], fill=HITAM); d.line([x + 2, 1, x + 9, 1], fill=(140, 164, 194, 255)); d.line([x + 2, ATAS, x + 9, ATAS], fill=(140, 164, 194, 255))
    simpan(g, "sekat")
    g = Image.new("RGBA", (84, 92 + ATAS))
    for i, k in enumerate(((1670, 484, 1878, 1030), (1879, 484, 2088, 1030))):
        q = potong(k, 42, 92); g.paste((8, 12, 22, 255), (i * 42, ATAS, i * 42 + 42, 92 + ATAS)); g.alpha_composite(q, (i * 42, ATAS))
        o = np.asarray(lantai(42, 40, (62, 82, 110)).crop((0, 6, 42, 6 + ATAS)).convert("RGB")).astype(float); o[-3:] *= 1.15; g.paste(Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)), (i * 42, 0)); ImageDraw.Draw(g).rectangle([i * 42, 0, i * 42 + 41, ATAS], outline=HITAM)
    simpan(g, "pintu")


def angin():
    """Panel kipas perunggu yang mengisi satu petak rak (47x59, 4 bingkai putaran), jadi menyatu dengan tiang dan lis raknya, dan gulungan angin yang keluar darinya."""
    a = Image.open(OUT.parents[2] / "mockup/gt/sumber/panel-kipas.jpeg").convert("RGB"); b = np.asarray(a).astype(int); m = ~((b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70)); y, x = np.where(m.sum(1) > 40)[0], np.where(m.sum(0) > 40)[0]
    W, H = x[-1] - x[0], y[-1] - y[0]; C = (round(x[0] + W * .5), round(y[0] + H * .502)); q = round(W * .413); t = round(q * 59 / 47); J = round(W * .235); print("panel", W, H, C)
    g = Image.new("RGBA", (47 * 4, 59)); topeng = Image.new("L", a.size); ImageDraw.Draw(topeng).ellipse([C[0] - J, C[1] - J, C[0] + J, C[1] + J], fill=255)
    for i in range(4): b = a.copy(); b.paste(a.rotate(-i * 11.25, center=C, resample=Image.BICUBIC), (0, 0), topeng); g.alpha_composite(potong((C[0] - q, C[1] - t, C[0] + q, C[1] + t), 47, 59, 40, a=b), (i * 47, 0))
    simpan(g, "kipas"); simpan(potong((2231, 545, 2588, 1009), 34, 44, 10, False, biru=False).transpose(Image.FLIP_TOP_BOTTOM), "hembus")


def obor_tangan():
    """Obor yang bisa diangkat: bingkai 0 tergeletak miring di lantai (kepalanya di kanan), bingkai 1 di tangan Asep."""
    a = Image.open(LEMBAR).convert("RGB").crop((150, 470, 404, 1094)); a = a.rotate(-76, resample=Image.BICUBIC, expand=True, fillcolor=(255, 0, 255)); b = np.asarray(a).astype(int); m = ~((b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70))
    y, x = np.where(m.sum(1) > 4)[0], np.where(m.sum(0) > 4)[0]; k = (int(x[0]), int(y[0]), int(x[-1]) + 1, int(y[-1]) + 1); w = 30; h = round(w * (k[3] - k[1]) / (k[2] - k[0]))
    g = Image.new("RGBA", (72, 40)); ImageDraw.Draw(g).ellipse([4, 33, 32, 39], fill=(5, 9, 20, 110)); g.alpha_composite(potong(k, w, h, 20, a=a), (3, 38 - h)); g.alpha_composite(potong((208, 533, 347, 1031), 9, 28, 20), (36 + 13, 12)); simpan(g, "obor-tangan")


def tiang_api():
    """Tiang api: umpak batu dari Mizan yang dibirukan, dengan mangkuk tembaga di atasnya. Bingkai 1 = mangkuknya retak dan sompal, tidak menyala lama."""
    u = np.asarray(Image.open(OUT / "tiang-api.png").convert("RGBA")).astype(float); lum = u[..., :3].mean(2, keepdims=True)
    biru = np.clip(lum * np.array((.47, .67, .86)), 0, 255); u[..., :3] = biru; umpak = Image.fromarray(u.astype(np.uint8), "RGBA")
    atas = Image.new("RGBA", (40, 48)); atas.paste(umpak.crop((0, 9, 40, 48)), (0, 9)); ImageDraw.Draw(atas).ellipse([8, 5, 31, 17], fill=(38, 54, 76, 255), outline=(20, 30, 46, 255))
    mangkuk = potong_mangkuk(36); o = Image.new("RGBA", (88, 64))
    for i in range(2):
        t = Image.new("RGBA", (44, 64)); t.alpha_composite(atas, (2, 16)); t.alpha_composite(retak(mangkuk) if i else mangkuk, (22 - mangkuk.width // 2, 32 - mangkuk.height)); o.alpha_composite(t, (44 * i, 0))
    simpan(o, "tiang-hisab")


def altar_kitab():
    """Altar bertingkat Hisab: bingkai 0 kitabnya tertutup, bingkai 1 terbuka. Kaki dan tengah altarnya sama persis di keduanya."""
    a = Image.open(OUT.parents[2] / "mockup/gt/sumber/altar-buka.jpeg").convert("RGB"); W, H = a.size; o = Image.new("RGBA", (424, 130)); s = None
    for i in range(2):
        b = np.asarray(a.crop((i * W // 2, 0, (i + 1) * W // 2, H))).astype(int); m = ~((b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70))
        y, x = np.where(m.sum(1) > 8)[0], np.where(m.sum(0) > 8)[0]; k = (int(i * W // 2 + x[0]), int(y[0]), int(i * W // 2 + x[-1] + 1), int(y[-1] + 1)); s = s or 208 / (k[2] - k[0])
        g = potong(k, 208, round((k[3] - k[1]) * s), 44, a=a); print("altar", k, g.size); o.alpha_composite(g, (212 * i + 2, 130 - g.height))
    # Sisa latar merah muda di kaki altar jadi batu gelap; birunya diredam supaya senada dengan rak.
    u = np.asarray(o).astype(float).copy(); r, g, b = u[..., 0], u[..., 1], u[..., 2]; lum = u[..., :3].mean(2); yy = np.arange(130)[:, None]
    ungu = (g < r * .92) & (b > r * .8) & (yy > 108) & (lum > 30); u[ungu, :3] = np.clip(lum[ungu][:, None] * np.array((.5, .74, .96)), 0, 255)
    batu = (b > r * 1.12) & ~ungu; u[batu, :3] *= np.array((.86, .8, .84)); o = Image.fromarray(u.astype(np.uint8), "RGBA")
    o.paste(o.crop((0, 60, 212, 130)), (212, 60))      # dari meja ke bawah memakai gambar yang sama, jadi altarnya tidak bergeser saat kitab dibuka
    simpan(o, "altar-kitab")


def retak(m):
    """Mangkuk yang sama, tapi bibirnya sompal dan badannya retak sampai ke bawah."""
    g = m.copy(); W, H = g.size; d = ImageDraw.Draw(g); G = (30, 12, 12, 255); T = (214, 142, 88, 255)
    d.polygon([(W - 11, 0), (W, 0), (W, 13), (W - 4, 12), (W - 6, 8), (W - 9, 7)], fill=(0, 0, 0, 0)); d.line([(W - 11, 1), (W - 9, 7), (W - 6, 8), (W - 4, 12), (W - 2, 13)], fill=G)      # bibir kanan pecah
    for garis in ([(W - 6, 9), (W - 9, 13), (W - 7, 16), (W - 11, 20), (W - 10, H - 2)], [(W - 9, 13), (W - 14, 16)], [(9, 10), (12, 14), (10, 17), (14, 21), (13, H - 3)], [(12, 14), (17, 16)], [(10, 17), (7, 19)]):
        d.line([(x + 1, y) for x, y in garis], fill=T); d.line(garis, fill=G)
    a = np.asarray(g).copy(); a[np.asarray(m)[..., 3] == 0] = 0; return Image.fromarray(a, "RGBA")


def potong_mangkuk(w):
    """Mangkuk obor saja, dari lembar perabot yang lama."""
    P = OUT.parents[2] / "mockup/gt/sumber/teka-benda.jpeg"; a = Image.open(P).convert("RGB"); W, H = a.size; a = a.crop((0, H // 2, W // 3, H)); b = np.asarray(a).astype(int); m = ~((b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70))
    y, x = np.where(m.sum(1) > 6)[0], np.where(m.sum(0) > 6)[0]; t = y[0] + round((y[-1] - y[0]) * .385); return potong((int(x[0]), int(y[0]), int(x[-1]) + 1, int(t)), w, round(w * (t - y[0]) / (x[-1] - x[0])), 24, a=a, biru=False)


def cahaya():
    """Cahaya api di lantai: lingkaran bertingkat yang memudar, dipakai dengan campuran tambah."""
    g = Image.new("RGBA", (128, 128))
    for r in range(63, 3, -4): k = 4 + (63 - r) * .72; ImageDraw.Draw(g).ellipse([64 - r, 64 - r, 63 + r, 63 + r], fill=(int(k * 2), int(k * 1.2), int(k * .3), 255))
    simpan(g, "cahaya-api")


if __name__ == "__main__":
    benda(); sekat(); cahaya(); angin(); obor_tangan(); tiang_api(); altar_kitab()
    for w in (660, 420, 360, 320, 300, 210): rak(w)
