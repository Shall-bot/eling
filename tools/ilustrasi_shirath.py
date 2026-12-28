"""Ilustrasi Shirath untuk disetujui (belum dipakai game): menyeberang, jatuh, sampai. python tools/ilustrasi_shirath.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
AKAR = Path(__file__).resolve().parent.parent; GT = AKAR / "public/assets/gt"; W, H = 555, 312; YJ = 176
rng = np.random.default_rng(6)

def derau(w, h, sel, benih):
    r = np.random.default_rng(benih); o = np.zeros((h, w)); k = 1.0
    for s in (sel, sel // 2, sel // 4):
        a = Image.fromarray((r.random((h // s + 3, w // s + 3)) * 255).astype(np.uint8)); a = a.resize(((w // s + 3) * s, (h // s + 3) * s), Image.BICUBIC).crop((0, 0, w, h)); o += np.asarray(a) / 255 * k; k *= .5
    return o / 1.75
def tangga(v, warna):
    i = np.clip((v * len(warna)).astype(int), 0, len(warna) - 1); return np.array(warna, np.uint8)[i]
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .5
def dither(v, warna): return tangga(v + np.tile(BAYER, (v.shape[0] // 4 + 1, v.shape[1] // 4 + 1))[:v.shape[0], :v.shape[1]] / len(warna) * .9, warna)
def rgba(a): return Image.fromarray(a).convert("RGBA")
def orang(n, f, baris=0): return Image.open(GT / f"{n}.png").convert("RGBA").crop((f * 40, baris * 50, f * 40 + 40, baris * 50 + 50))
def terang(o, x, y, r, warna, k):
    yy, xx = np.mgrid[0:o.height, 0:o.width]; d = np.clip(1 - np.hypot((xx - x) / r, (yy - y) / r), 0, 1) ** 1.6 * k
    a = np.asarray(o.convert("RGB")).astype(float); a += d[..., None] * np.array(warna); return rgba(np.clip(a, 0, 255).astype(np.uint8))

def jurang(cahaya=0):
    y, x = np.mgrid[0:H, 0:W]; v = np.clip((y - 84) / 200, 0, 1) ** 1.25 + (derau(W, H, 48, 3) - .5) * .22 * np.clip((y - 90) / 120, 0, 1)
    o = rgba(dither(np.clip(v, 0, .999), [(10, 7, 14), (16, 9, 17), (28, 11, 18), (46, 14, 18), (76, 20, 18), (112, 30, 18), (156, 48, 20), (204, 82, 26)]))
    d = ImageDraw.Draw(o)
    for dasar, tinggi, warna, benih in ((262, 52, (58, 16, 18), 1), (292, 56, (34, 10, 14), 2), (314, 44, (14, 6, 10), 3)):   # taring batu dari dasar
        r = np.random.default_rng(benih); px = -20
        while px < W + 20: w = int(r.integers(16, 40)); t = int(r.integers(tinggi // 3, tinggi)); d.polygon([(px, H), (px + 3, dasar), (px + w // 2 + int(r.integers(-4, 5)), dasar - t), (px + w, dasar + 4), (px + w + 4, H)], fill=warna); px += int(w * .8)
    r = np.random.default_rng(9)
    for _ in range(46): a, b = int(r.integers(0, W)), int(H - r.random() ** 1.7 * 190); d.point((a, b), fill=(255, 186, 84, 255)); d.point((a, b + 1), fill=(170, 60, 24, 255))
    return o

def jembatan(o, x0=0, x1=W):
    """Tipis seperti bilah: satu garis terang, badan gelap, lalu kosong."""
    d = ImageDraw.Draw(o); d.rectangle([x0, YJ, x1, YJ], fill=(236, 226, 204)); d.rectangle([x0, YJ + 1, x1, YJ + 3], fill=(150, 142, 134)); d.rectangle([x0, YJ + 4, x1, YJ + 4], fill=(78, 70, 74)); d.rectangle([x0, YJ + 5, x1, YJ + 5], fill=(26, 18, 24))
    for x in range(x0 + 17, x1, 46): d.line([(x, YJ + 1), (x - 2, YJ + 4)], fill=(96, 88, 88))

def kait(o, x, ujung, balik=False):
    """Rantai naik dari bawah, ujungnya kait berduri seperti duri sa'dan."""
    g = Image.new("RGBA", (60, H)); d = ImageDraw.Draw(g); G, M, T = (20, 14, 20, 255), (92, 78, 84, 255), (206, 176, 150, 255)
    for y in range(ujung + 34, H, 9): d.ellipse([24, y, 30, y + 8], outline=G, width=2); d.arc([25, y + 1, 29, y + 7], 150, 300, fill=M); d.line([(27, y + 7), (27, y + 10)], fill=M, width=2)
    d.arc([17, ujung, 49, ujung + 34], 170, 400, fill=G, width=7); d.arc([18, ujung + 1, 48, ujung + 33], 172, 396, fill=M, width=5); d.arc([19, ujung + 2, 47, ujung + 32], 185, 320, fill=T, width=1)
    d.rectangle([24, ujung + 26, 30, ujung + 37], fill=G); d.rectangle([25, ujung + 26, 29, ujung + 36], fill=M)
    d.line([(20, ujung + 16), (27, ujung + 28)], fill=G, width=7); d.line([(20, ujung + 16), (27, ujung + 28)], fill=M, width=4)
    for a, b, c, e in ((21, 8, 13, 3), (33, 2, 33, -7), (45, 9, 53, 4), (18, 20, 10, 22)): d.polygon([(a - 2, ujung + b - 2), (c, ujung + e), (a + 3, ujung + b + 2)], fill=T, outline=G)
    d.polygon([(43, ujung + 25), (36, ujung + 33), (48, ujung + 21)], fill=T, outline=G)
    if balik: g = g.transpose(Image.FLIP_LEFT_RIGHT)
    o.alpha_composite(g.crop((0, 0, 60, H)), (x - 30, 0))

def sosok(g, warna, k):
    """Orang lain: wajah dan bajunya masih terbaca, tapi larut ke satu warna. `k` = seberapa larut."""
    a = np.asarray(g).astype(float).copy(); m = a[..., 3] > 0; t = a[m, :3].mean(1, keepdims=True) / 255
    a[m, :3] = a[m, :3] * (1 - k) + (t * .75 + .25) * np.array(warna) * k; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def berdiri(o, g, x, dy=0): o.alpha_composite(g, (x - 20, YJ - 47 + dy))

def seberang():
    o = jurang(); kait(o, 118, 205); kait(o, 440, 216, True); jembatan(o)
    o = terang(o, W + 30, YJ - 40, 190, (255, 232, 180), .8)
    k = Image.new("RGBA", o.size); d = ImageDraw.Draw(k)                                   # yang secepat kilat: tinggal cahaya
    for i in range(130): d.line([(352 + i, YJ - 22 - 7 * (i / 130)), (352 + i, YJ - 22 + 7 * (i / 130))], fill=(255, 244, 205, int(215 * (i / 130) ** 1.6)))
    o.alpha_composite(k); g = sosok(orang("samping4", 1), (255, 250, 228), .85); o = terang(o, 482, YJ - 24, 44, (255, 230, 160), .8); berdiri(o, g, 482)
    for n, x, w, a in (("samping1", 36, (96, 78, 88), .62), ("samping3", 76, (96, 78, 88), .62), ("samping7", 392, (190, 164, 140), .5)): berdiri(o, sosok(orang(n, 0), w, a), x)
    kait(o, 300, 112); d = ImageDraw.Draw(o); berdiri(o, orang("asep-putih", 6), 216)
    return o

def neraka():
    y, x = np.mgrid[0:H, 0:W]; r = 1 - np.abs(derau(W, H, 56, 21) * 2 - 1); s = 1 - np.abs(derau(W, H, 28, 22) * 2 - 1); v = np.clip((np.maximum(r, s * .96) - .80) / .2, 0, 1) ** 1.5
    v = v * .62 + derau(W, H, 40, 5) * .2 + np.clip((y - 200) / 260, 0, .3); lubang = np.zeros((H, W), bool)
    for cx, cy, rx, ry, b in ((92, 128, 36, 92, 1), (300, 120, 62, 104, 2), (486, 134, 32, 80, 3)):
        t = np.random.default_rng(b); g = np.interp(np.arange(H), np.arange(30) * 12, t.normal(0, 5, 30)); lubang |= ((x - cx - g[:, None]) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
    a = dither(np.clip(v, 0, .999), [(24, 7, 9), (46, 11, 11), (74, 17, 13), (92, 22, 14), (138, 36, 16), (196, 64, 20), (246, 122, 34)])
    f = np.clip(.35 + derau(W, H, 36, 8)[:, :] * .5 + (y - 60) / 420, 0, .999); api = dither(f, [(150, 40, 16), (206, 70, 18), (242, 108, 24), (252, 154, 40), (255, 202, 84)]); a[lubang] = api[lubang]
    o = rgba(a); m = Image.fromarray((lubang * 255).astype(np.uint8)); tepi = np.asarray(m.filter(ImageFilter.MaxFilter(5))) > np.asarray(m); q = np.asarray(o).copy(); q[tepi] = (28, 7, 9, 255); o = Image.fromarray(q); d = ImageDraw.Draw(o)
    r = np.random.default_rng(4); px = -10
    while px < W: w = int(r.integers(22, 50)); d.polygon([(px, 0), (px + w // 2, int(r.integers(12, 46))), (px + w, 0)], fill=(10, 4, 7)); px += int(w * .75)
    lava = np.clip(.45 + (derau(W, 50, 16, 31) - .5) * 1.5, 0, .999); o.paste(rgba(dither(lava, [(120, 28, 14), (178, 52, 16), (232, 98, 24), (252, 160, 44), (255, 216, 104)])), (0, H - 50)); d.rectangle([0, H - 52, W, H - 50], fill=(255, 226, 130))
    r = np.random.default_rng(12); px = -14
    while px < W: w = int(r.integers(30, 66)); t = int(r.integers(12, 56)); d.polygon([(px, H), (px + w // 2, H - t), (px + w, H)], fill=(12, 5, 8)); px += int(w * .9)
    q = np.asarray(Image.open(GT / "api.png").convert("RGBA")).copy(); q[..., 1] = np.minimum(q[..., 1], q[..., 0] * .84); q[..., 3] = np.where(q[..., 3] > 110, 255, 0); api8 = Image.fromarray(q)
    for i, fx in enumerate(range(8, W, 38)): g = api8.crop(((i % 8) * 14, 0, (i % 8) * 14 + 14, 22)).resize((28, 44), 0) if i % 3 else api8.crop(((i % 8) * 14, 0, (i % 8) * 14 + 14, 22)).resize((42, 66), 0); o.alpha_composite(g, (fx, H - 48 - g.height + 4 + (i * 7) % 11))
    for k in range(5): c = Image.new("RGBA", o.size); ImageDraw.Draw(c).line([(286 + k * 7, 0), (286 + k * 7, 52 + (k * 23) % 30)], fill=(255, 230, 170, 120)); o.alpha_composite(c)
    g = orang("asep-putih", 9).rotate(-152, Image.NEAREST, expand=True); o = terang(o, 300, 124, 70, (110, 60, 10), .5); o.alpha_composite(g, (300 - g.width // 2, 124 - g.height // 2)); return o

def sampai():
    o = jurang(); kait(o, 70, 214); jembatan(o, 0, 372); y, x = np.mgrid[0:H, 0:W]
    v = np.clip((x - 210 - np.abs(y - YJ + 34) * .35) / 210, 0, 1); a = np.asarray(o.convert("RGB")).astype(float); c = dither(np.clip(v * .999, 0, .999), [(40, 30, 40), (104, 80, 66), (176, 142, 96), (228, 200, 136), (250, 232, 180), (255, 248, 222), (255, 255, 244)]).astype(float)
    k = np.clip(v * 1.7, 0, 1)[..., None]; o = rgba((a * (1 - k) + c * k).astype(np.uint8)); d = ImageDraw.Draw(o); d.rectangle([0, YJ, 380, YJ], fill=(255, 246, 220))
    g = orang("asep-putih", 6); berdiri(o, g, 286); return o

if __name__ == "__main__":
    F = lambda n: ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", n); L = ((seberang(), "1. Menyeberang: hindari kait yang naik dari bawah"), (neraka(), "2. Kalau jatuh: api, seperti game awal"), (sampai(), "3. Kalau sampai: hanya cahaya"))
    o = Image.new("RGB", (W * 2 + 40, 3 * (H * 2 + 62) + 10), (30, 26, 32)); d = ImageDraw.Draw(o)
    for i, (g, t) in enumerate(L): y = 10 + i * (H * 2 + 62); d.text((22, y + 4), t, font=F(28), fill=(250, 236, 206)); o.paste(g.convert("RGB").resize((W * 2, H * 2), 0), (20, y + 46))
    o.save(AKAR / "mockup/gt/ilustrasi-shirath.png"); print(o.size)
