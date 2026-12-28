"""Aset Shirath dan rumah sakit dari gambar Gemini, disamakan gayanya dengan alam lain: satu piksel gambar = satu piksel dunia,
warna sedikit dan rata, garis tepi gelap. python tools/aset_shirath.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
# Kilat, angin, kuda, dan burung dibuat oleh contoh_gerak_shirath.py.
AKAR = Path(__file__).resolve().parent.parent; OUT = AKAR / "public/assets/gt"; SUMBER = AKAR / "mockup/gt/sumber"
TINGGI, LANGIT = 520, 262   # tinggi latar, dan baris tempat jembatan memisahkan langit dari jurang

def asli(n, w, h, kotak=None):
    """Warna tengah tiap kotak kisi, jadi pinggirannya tegas dan noise-nya hilang."""
    g = Image.open(SUMBER / f"{n}.jpeg").convert("RGB")
    if kotak: g = g.crop(kotak)
    a = np.asarray(g.resize((w * 3, h * 3), Image.BOX)); return np.median(a.reshape(h, 3, w, 3, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, 9, 3), axis=2).astype(np.uint8)
def gaya(a, warna, garis=.62, peka=13):
    """Ratakan gradasi, tebalkan garis gelapnya, lalu batasi warnanya."""
    g = Image.fromarray(a); r = np.asarray(g.filter(ImageFilter.MedianFilter(3))).astype(float); t = a.astype(float).mean(2); sekitar = np.asarray(Image.fromarray(t.astype(np.uint8)).filter(ImageFilter.BoxBlur(3))).astype(float)
    m = t < sekitar - peka; r[m] = a[m] * garis; return Image.fromarray(np.clip(r, 0, 255).astype(np.uint8)).quantize(warna, method=Image.MEDIANCUT, dither=0).convert("RGB")

KABUT, DASAR = np.array((104, 50, 66.)), np.array((116, 26, 32.))   # warna kabut di kaki langit, dan pijar di dasar jurang
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
def latar(y): return KABUT + (DASAR - KABUT) * np.clip((y - 300) / 200, 0, 1)[..., None]
def langit():
    """Satu langit dari atas sampai dasar jurang: awannya makin merah dan melebur ke kabut sebelum garis jembatan."""
    w = 1386; a = np.zeros((TINGGI, w, 3)); a[:LANGIT + 6] = np.asarray(gaya(asli("shirath-jembatan", w, LANGIT + 6, (0, 180, 2688, 748)), 40, .8, 9)); y, x = np.mgrid[0:TINGGI, 0:w]
    k = np.clip((y - 96) / 176, 0, 1) ** 1.15; k = np.clip(np.floor(k * 16 + BAYER[y % 4, x % 4] * .8) / 16, 0, 1)[..., None]
    Image.fromarray(np.clip(a * (1 - k) + latar(np.floor(y / 10) * 10) * k, 0, 255).astype(np.uint8)).quantize(72, method=Image.MEDIANCUT, dither=0).save(OUT / "s-langit.png", optimize=True)
def jurang():
    """Kedua tepi gambarnya sama-sama tebing, jadi bisa disambung langsung; sambungannya dibaurkan sedikit."""
    w, h, n = 924, TINGGI - LANGIT, 44; a = asli("shirath-jembatan", w, h, (0, 858, 2688, 1512)).astype(float); k = np.linspace(1, 0, n)[None, :, None]
    a[:, :n] = a[:, :n] * (1 - k) + a[:, -n:] * k; a = a[:, :-n]
    x = np.arange(a.shape[1]); a *= (1 - .3 * np.clip((x - 560) / 300, 0, 1))[None, :, None]   # cahaya di sisi kanan diredam, supaya tidak berulang
    a = np.asarray(gaya(np.clip(a, 0, 255).astype(np.uint8), 36, .6, 8)).astype(float); h, w = a.shape[:2]; np.save(AKAR / "mockup/kuda/jurang.npy", a)
    # Kabut di belakang tebing dibuang supaya langitnya terlihat menerus; dicari dari atas ke bawah lewat warna yang terang dan merata.
    halus = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(5))).astype(float); kabut = (halus[..., 0] - halus[..., 1] > 34) & (halus[..., 2] > 47) & (np.arange(h)[:, None] < 118)
    kabut |= (halus.mean(2) > 50) & (np.arange(h)[:, None] < 40) & (np.abs(np.arange(w) - 330) < 290)[None]
    kabut |= (halus.mean(2) > 60) & (np.arange(h)[:, None] < 34) & (np.arange(w) < 840)[None]
    benih = np.zeros((h, w), bool); benih[0] = kabut[0]
    for _ in range(900):
        b = benih.copy(); b[1:] |= benih[:-1]; b[:-1] |= benih[1:]; b |= np.roll(benih, 1, 1) | np.roll(benih, -1, 1); b &= kabut
        if (b == benih).all(): break
        benih = b
    # Tebing yang tadinya terpotong rata di garis jembatan diberi puncak bergerigi.
    g = np.random.default_rng(8); kasar = np.repeat(g.integers(0, 15, w // 22 + 2), 22)[:w] + np.repeat(g.integers(0, 6, w // 5 + 2), 5)[:w]; y = np.arange(h)[:, None]; padat = halus[:16].mean((0, 2)) < 47; benih |= padat[None] & (y < kasar[None])
    # Hanya tebing yang tersambung sampai ke bawah yang dipertahankan; serpihan yang mengambang dibuang.
    sambung = np.zeros((h, w), bool); sambung[118:] = True
    for _ in range(500):
        b = sambung.copy(); b[:-1] |= sambung[1:]; b |= np.roll(sambung, 1, 1) | np.roll(sambung, -1, 1); b &= ~benih
        if (b == sambung).all(): break
        sambung = b
    benih = ~sambung; benih[:, :2] = benih[:, 2:3]; benih[:, -2:] = benih[:, -3:-2]
    rim = padat[None] & (y >= kasar[None]) & (y < kasar[None] + 2); a[rim] = (116, 62, 72)
    # Makin ke bawah tebingnya melebur ke pijar yang sama dengan langitnya.
    k = np.clip((y - 130) / 122, 0, 1)[..., None] ** 1.3; a = a * (1 - k) + latar(y + 218.) * k
    Image.fromarray(np.dstack([np.clip(a, 0, 255).astype(np.uint8), np.where(benih, 0, 255).astype(np.uint8)])).save(OUT / "s-jurang.png", optimize=True)
def bilah():
    """Ubin jembatan setipis bilah, bergaris tepi seperti benda lain."""
    o = Image.new("RGBA", (96, 8)); d = ImageDraw.Draw(o); d.rectangle([0, 0, 95, 0], fill=(244, 228, 190)); d.rectangle([0, 1, 95, 3], fill=(186, 164, 134)); d.rectangle([0, 4, 95, 5], fill=(122, 102, 98)); d.rectangle([0, 6, 95, 6], fill=(34, 20, 26)); d.rectangle([0, 7, 95, 7], fill=(16, 8, 14, 150))
    for x in (0, 26, 47, 71): d.line([(x, 1), (x, 5)], fill=(74, 56, 60))
    for x in (12, 58, 84): d.point((x, 2), fill=(214, 196, 164))
    o.save(OUT / "s-bilah.png", optimize=True)
def ujung():
    """Cahaya di ujung, bertingkat seperti cahaya di alam lain."""
    # Lingkaran yang memancar dari ujung jembatan; peralihannya ditaburi titik (dither) supaya tidak bergaris.
    w, h = 760, TINGGI; y, x = np.mgrid[0:h, 0:w]; v = np.clip(1 - np.hypot((x - w) / 740, (y - LANGIT) / 620), 0, 1) ** 1.25 * 1.25
    b = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16; v = np.clip(np.floor(v * 18 + b[y % 4, x % 4]) / 18, 0, 1)
    a = np.zeros((h, w, 4), np.uint8); a[..., :3] = (255, 244, 212); a[..., 3] = (v * 255).astype(np.uint8); Image.fromarray(a).save(OUT / "s-ujung.png", optimize=True)
def api(): gaya(asli("shirath-api", 1080, 608), 64, .6, 14).quantize(64, dither=0).save(OUT / "s-api.png", optimize=True)

def kamar():
    a = asli("rumah-sakit", 555, 312); t = a.astype(float); y, x = np.mgrid[0:312, 0:555]
    lantai = (y > 129) & (y < 280) & (x > 27) & (x < 527) & (t.mean(2) > 176) & (np.abs(t[..., 0] - t[..., 2]) < 74) & ~((x > 243) & (x < 309) & (y < 203)) & ~((x > 178) & (x < 243) & (y < 160)) & ~((x > 312) & (x < 384) & (y < 150))
    lantai |= (y >= 270) & (x > 249) & (x < 304) & (t.mean(2) > 176)
    abu = t.mean(2, keepdims=True); warna = np.clip(abu + (t - abu) * 1.45, 0, 255) * np.where(abu > 215, .97, 1); g = gaya(np.clip(warna, 0, 255).astype(np.uint8), 200, .62, 11); q = np.asarray(g).copy()
    # Lantainya digambar ulang: ubin polos dengan sorot jendela, seperti lantai di alam lain.
    sorot = (np.abs(x - 277) < 62 + (y - 120) * .42) & (y < 262); q[lantai] = (228, 214, 188); q[lantai & sorot] = (243, 230, 202)
    garis = ((x - 28) % 31 == 0) | ((y - 130) % 31 == 0); q[lantai & garis] = (203, 186, 158); q[lantai & garis & sorot] = (221, 204, 172)
    tepi = ((x - 28) % 31 == 1) | ((y - 130) % 31 == 1); q[lantai & tepi & ~garis] = (237, 224, 199); q[lantai & tepi & ~garis & sorot] = (251, 240, 214)
    o = Image.new("RGB", (760, 420), tuple(int(v) for v in np.median(q[1:6].reshape(-1, 3), 0))); o.paste(Image.fromarray(q).crop((10, 9, 545, 291)), (112, 63)); penuh(np.asarray(o)).quantize(160, method=Image.MAXCOVERAGE, dither=0).save(OUT / "rumahsakit.png", optimize=True)

# Ruangannya diteruskan ke segala arah supaya memenuhi layar: titik (0, 0) kamar lama ada di KIRI, ATAS.
KIRI, ATAS = 140, 60
def penuh(k):
    W, H = 1040, 640; y, x = np.mgrid[0:H, 0:W]; y -= ATAS; x -= KIRI
    p = np.empty((H, W, 3), np.uint8); p[:] = (62, 42, 38) # di atas balok langit-langit
    p[(x % 31 >= 0) & (y >= 184)] = (228, 214, 188)
    for d, w in ((1, (237, 224, 199)), (0, (203, 186, 158))): p[(y >= 184) & (((x - 130) % 31 == d) | ((y - 184) % 31 == d))] = w
    balok = (y >= 65) & (y < 79); p[balok] = k[y[balok], 200]
    panel = (y >= 79) & (y < 184); p[panel] = k[y[panel], 135 + (x[panel] - 135) % 16]
    rata = (y >= 79) & (y < 147); p[rata] = np.median(k[:, 135:151], 1).astype(np.uint8)[y[rata]] # bagian polosnya jangan bergaris
    isi = (x >= 131) & (x < 628) & (y >= 79) & (y < 333); p[isi] = k[y[isi], x[isi]]
    tiang = k[75:191, 254:282]
    for kiri in (-47, 103, 629, 779): p[75 + ATAS:191 + ATAS, kiri + KIRI:kiri + KIRI + 28] = tiang
    for kiri in (254, 477): p[75 + ATAS:79 + ATAS, kiri + KIRI:kiri + KIRI + 28] = k[75:79, kiri:kiri + 28]
    return Image.fromarray(p)

BINGKAI = (74, 52, 84)
def kacamata(a, depan):
    """Kacamata bulat dan papan nama, supaya suster tidak kembar dengan Ibu. Letaknya mengikuti putih mata tiap bingkai."""
    for f in range(a.shape[1] // 40):
        k = a[:, f * 40:f * 40 + 40]; y, x = np.nonzero((k[..., :3].min(2) > 236) & (k[..., 3] > 0) & (np.mgrid[0:50, 0:40][0] > (18 if depan else 12)) & (np.mgrid[0:50, 0:40][0] < (24 if depan else 20)) & (np.mgrid[0:50, 0:40][1] > (12 if depan else 23)) & (np.mgrid[0:50, 0:40][1] < 28))
        if not len(y): continue
        t = y.min()
        def lensa(x0, x1, y0, y1): k[y0, x0 + 1:x1, :3] = k[y1, x0 + 1:x1, :3] = k[y0 + 1:y1, x0, :3] = k[y0 + 1:y1, x1, :3] = BINGKAI
        if depan:
            lensa(11, 17, t - 2, t + 4); lensa(22, 28, t - 2, t + 4); k[t, 18:22, :3] = BINGKAI
            k[t + 16:t + 18, 22:25, :3] = (250, 250, 252); k[t + 18, 22:25, :3] = (92, 150, 160)
        else: lensa(23, 28, t - 2, t + 4); k[t, 20:23, :3] = BINGKAI
    return a

def suster():
    a = np.asarray(Image.open(OUT / "umat.png").convert("RGBA").crop((0, 150, 280, 200))).astype(float).copy(); t = a[..., :3].mean(2); r, b = a[..., 0], a[..., 2]; y = np.mgrid[0:50, 0:280][0]
    kain = (a[..., 3] > 0) & (t > 95) & (r - b < np.where(y < 32, 72, 50))
    for m, w, n in ((kain & (y < 32), (250, 252, 255), 190), (kain & (y >= 32), (150, 214, 208), 225)): a[m, :3] = np.clip(np.array(w) * np.clip(t[m] / n, .5, 1.02)[:, None], 0, 255)
    Image.fromarray(kacamata(a, True).astype(np.uint8)).save(OUT / "suster.png", optimize=True)

def samping():
    """Ibu dan suster berjalan ke samping (3 bingkai, menghadap kanan), dari jemaah berhijab yang diwarnai ulang."""
    y, x = np.mgrid[0:50, 0:120]
    for n, hijab, baju, rona, baris in (("ibu", (86, 167, 161), (238, 214, 172), (1.03, .99, .92), 14), ("suster", (232, 234, 238), (151, 216, 210), (1, 1, 1), 15)):
        d = np.asarray(Image.open(OUT / "umat.png").convert("RGBA").crop((0, baris * 50, 120, baris * 50 + 50))).astype(float)
        r, b = d[..., 0], d[..., 2]; t = d[..., :3].mean(2); kulit = (r - b > 75) & (t > 95); mata = (y > 9) & (y < 20) & (x % 40 > 22)
        kain = (d[..., 3] > 0) & (t > 88) & (r - b < 72) & ~kulit & ~mata; bawah = kain & ((t > 196) | (y > 34)); atas = kain & ~bawah
        a = d.copy(); a[kulit, :3] *= rona
        for m, w, n0 in ((atas, hijab, 170), (bawah, baju, 222)): a[m, :3] = np.array(w) * np.clip(t[m] / n0, .5, 1.04)[:, None]
        if n == "ibu": a[bawah & (y > 33) & ((x % 40 + 2 * (y // 2)) % 5 == 0) & (y % 3 != 0), :3] = (176, 116, 76)
        else: a = kacamata(a, False)
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT / f"{n}-samping.png", optimize=True)

def tepi():
    """Tebing tempat orang mengantre, dari tekstur jurang yang sama, bergaris tepi dan berujung bergerigi."""
    w, h = 400, 256; g = np.roll(np.load(AKAR / "mockup/kuda/jurang.npy"), -604, 1)[34:, :w]; batu = np.concatenate([g, g[::-1]], 0)[:h] * 1.25
    k = np.clip((np.arange(h) - 110) / 136, 0, 1)[:, None, None] ** 1.3; batu = batu * (1 - k) + latar(np.arange(h)[:, None] + 262.) * k
    r = np.random.default_rng(4); batas = np.repeat(388 - np.cumsum(r.integers(0, 5, h // 6 + 1)), 6)[:h] + np.repeat(r.integers(-3, 4, h // 3 + 1), 3)[:h]
    y, x = np.mgrid[0:h, 0:w]; isi = x < batas[:, None]; o = np.zeros((h, w, 4), np.uint8); o[..., :3] = np.clip(batu, 0, 255)
    o[..., :3][y < 7] = (134, 104, 100); o[..., :3][y < 2] = (196, 160, 140); o[..., :3][(y == 7) | ((y < 7) & (y > 1) & ((x * 7 + y * 13) % 41 == 0))] = (52, 30, 38)
    o[..., :3][isi & ~(x < batas[:, None] - 2) & (y < 170)] = (30, 16, 24); o[..., 3] = isi * 255; Image.fromarray(o).save(OUT / "s-tepi.png", optimize=True)
if __name__ == "__main__":
    langit(); jurang(); tepi(); bilah(); ujung(); api(); kamar(); suster(); samping()
    I = lambda n: Image.open(OUT / f"{n}.png").convert("RGBA"); W = 936
    o = Image.new("RGBA", (W, TINGGI)); o.paste(I("s-langit").crop((300, 0, 300 + W, TINGGI)), (0, 0)); g = I("s-jurang"); o.alpha_composite(g, (0, 218)); o.alpha_composite(g.crop((0, 0, W - g.width, g.height)), (g.width, 218)); o.alpha_composite(I("s-tepi"), (0, LANGIT))
    for x in range(0, W, 96): o.alpha_composite(I("s-bilah"), (x, LANGIT))
    s = I("asep-putih").crop((240, 0, 280, 50)); o.alpha_composite(s, (400, LANGIT - 47))
    b = Image.new("RGBA", (W, TINGGI)); b.paste(I("s-api").crop((72, 40, 72 + W, 560)), (0, 0)); k = I("rumahsakit").crop((KIRI, ATAS, KIRI + 760, ATAS + 420)); k.alpha_composite(I("asep").crop((0, 0, 40, 29)), (360, 160)); k.alpha_composite(I("suster").crop((0, 0, 40, 50)), (250, 218)); k.alpha_composite(I("ibu").crop((0, 0, 40, 50)), (420, 212))
    p = Image.new("RGB", (W * 2 + 10, TINGGI * 2 + 10)); p.paste(o.convert("RGB"), (0, 0)); p.paste(b.convert("RGB"), (W + 10, 0)); p.paste(k.convert("RGB").resize((940, 520), 0), (0, TINGGI + 10)); p.paste(k.convert("RGB").crop((230, 120, 530, 290)).resize((900, 510), 0), (W + 10, TINGGI + 10)); p.save(AKAR / "mockup/gt/shirath-aset.png")
