"""Aset alam Mahsyar, dipotong dan ditata dari mockup/gt (tanpa gambar baru).
Pakai: python tools/aset_mahsyar.py  -> public/assets/gt/   (jalankan setelah aset_baats.py)"""
import random
import numpy as np
from PIL import Image, ImageDraw
from aset_klub import GT, OUT, G, bingkai, buka, langkah
from aset_keadaan import KAIN, KAIN2, badan_samping, kepala_samping

W, H = 1536, 1152
PETA = buka("mahsyar").convert("RGB")
POTONG = {"batu": [(120, 36, 145, 54), (128, 225, 145, 236), (341, 236, 358, 248)],
          "retak": [(145, 65, 203, 118), (265, 68, 357, 108), (0, 117, 72, 146), (140, 168, 194, 196), (145, 218, 210, 268), (280, 163, 350, 232), (412, 117, 466, 148)],
          "noda": [(121, 176, 178, 208), (255, 224, 302, 242)]}


def tanah():
    """Padang luas dari potongan peta contoh, tanpa cahaya; cahayanya ditambah game."""
    pasir = np.array(PETA.getpixel((240, 160)), float); o = np.ones((H, W, 3)) * pasir; r = random.Random(3); taruh = []
    yy, xx = np.mgrid[:H, :W]
    bukit = np.sin(xx / 211 + np.sin(yy / 160) * 1.6) + np.sin(yy / 143 + xx / 390)               # lekuk pasir yang samar, bertingkat seperti piksel
    o *= 1 - (np.floor(np.clip(bukit - .5, 0, 1.5) * 3) / 3 * .035)[..., None] * np.array((1, 1.35, 1.9))
    for jenis, n, jarak in (("noda", 120, 46), ("retak", 210, 44), ("batu", 190, 30)):
        for _ in range(n * 30):
            if n == 0: break
            x, y = r.randrange(0, W - 60), r.randrange(0, H - 60)
            if any(abs(x - p) < jarak * 1.3 and abs(y - q) < jarak * .7 for p, q in taruh): continue
            g = np.asarray(PETA.crop(r.choice(POTONG[jenis]))).astype(float)
            if r.random() < .5: g = g[:, ::-1]
            alas = np.median(g.reshape(-1, 3), 0); d = np.clip(g / alas, 0, 1)
            d[(alas - g).sum(2) < (26 if jenis != "noda" else 16)] = 1; d[g[..., 1] > g[..., 0] - 6] = 1
            if jenis == "noda": d[:, :3] = d[:, -3:] = 1
            h, w = d.shape[0] // 2 * 2, d.shape[1] // 2 * 2; k = d[:h, :w].reshape(h // 2, 2, w // 2, 2, 3); d = k.min((1, 3)) * .55 + k.mean((1, 3)) * .45
            o[y:y + d.shape[0], x:x + d.shape[1]] *= d; taruh.append((x, y)); n -= 1
    Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).quantize(160, dither=0).save(OUT / "padang.png", optimize=True)


def batu():
    """Batu bulat dari batu di tepi peta (dicerminkan supaya utuh). 6 bingkai 34x32: bulat, bulat berputar, terendam, cokelat tua, cokelat tua kedua, pijakan kecil."""
    a = np.asarray(PETA.crop((467, 145, 480, 166))).astype(int); h, w = a.shape[:2]; ada = np.zeros((h, w), bool)
    for y in range(h):
        gelap = np.where(a[y].sum(1) < 520)[0]
        if len(gelap): ada[y, gelap[0]:] = True
    p = np.concatenate([a, a[:, ::-1]], 1); m = np.concatenate([ada, ada[:, ::-1]], 1); W2 = p.shape[1]
    yy, xx = np.mgrid[:h, :W2]; sinar = 1.1 - .28 * np.clip((xx / W2 - .45) * 1.2 + (yy / h - .4) * .6, 0, 1)      # terang dari kiri atas
    d = np.zeros((h, W2, 4), np.uint8); d[..., :3] = np.clip(p * sinar[..., None], 0, 255); d[..., 3] = m * 255
    garis = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)); d[garis, :3] = (122, 70, 60)
    b = Image.fromarray(d).resize((28, 26), 0); o = Image.new("RGBA", (34 * 6, 32))
    def taruh(im, i, y=0): o.paste(im, (34 * i + (34 - im.width) // 2, 32 - im.height + y), im)
    taruh(b, 0, -1); taruh(b.transpose(Image.ROTATE_180), 1, -1)
    c = np.asarray(b).astype(float).copy(); c[..., :3] = np.clip(c[..., :3] * (.93, .97, 1.05), 0, 255); c[15:] = 0; c[13:15][c[13:15, :, 3] > 0] = (250, 252, 246, 255); c[14][c[13, :, 3] == 0] = 0; taruh(Image.fromarray(c.astype(np.uint8)).crop((0, 0, 28, 15)), 2, -7)
    t = np.asarray(b).astype(float).copy(); t[..., :3] *= (.56, .5, .52); t = Image.fromarray(t.astype(np.uint8)); taruh(t.resize((30, 29), 0), 3)
    k = Image.new("RGBA", (34, 32)); s = t.transpose(0); k.paste(s.resize((20, 21), 0), (0, 11), s.resize((20, 21), 0)); s2 = t.resize((18, 15), 0); k.paste(s2, (15, 17), s2); taruh(k, 4)
    o.save(OUT / "batu.png", optimize=True)


def samping():
    """Umat berjalan ke samping, 10 orang x 3 bingkai: kaki rapat, melangkah, dan melangkah sebaliknya."""
    contoh = [None, None, None, None]; L = []
    for nama in ("umat-5", "umat-5c", "umat-6b", "umat-6"):
        g = bingkai(buka(nama)); L.append(g if nama[5] == "5" else g.transpose(0))                 # semua menghadap kanan
    for sumber, rambut, janggut in (("umat2-2", (52, 38, 36), False), ("umat2-4", (44, 42, 52), True), ("umat-3b", (78, 54, 50), False), ("umat2-6", (150, 76, 40), True), ("umat-3", (78, 54, 50), False), ("umat-3c", (62, 44, 44), False)):
        kulit = np.asarray(bingkai(buka(sumber)))[18, 20]; d = badan_samping(); k = kepala_samping(kulit, rambut, janggut, False)
        kul = (*[int(c) for c in kulit[:3]], 255); k[13:18, 21:28] = kul; k[14, 22:28] = (*[int(c * .55) for c in rambut], 255); k[24, 26:30] = (*[int(c * .6) for c in kulit[:3]], 255); k[24, 25] = k[24, 24]
        m = k[..., 3] > 0; d[m] = k[m]; im = Image.fromarray(d); dr = ImageDraw.Draw(im)
        dr.line([(19, 32), (19, 38)], fill=(*KAIN2, 255), width=4); dr.rectangle([18, 39, 21, 41], fill=kul); dr.line([(17, 31), (17, 41)], fill=(*G, 255)); dr.line([(22, 33), (22, 41)], fill=(*G, 255)); dr.line([(18, 42), (21, 42)], fill=(*G, 255))
        d = np.asarray(im).copy(); kaki = d[46:49]; q = (kaki[..., 3] > 0) & (kaki[..., :3].astype(int).sum(-1) > 300); kaki[q] = kul; L.append(Image.fromarray(d))
    for i, g in enumerate(L, 1):
        a = np.asarray(g).copy(); o = Image.new("RGBA", (120, 50)); o.paste(g, (0, 0)); P = 45; kaki = a[P:].copy(); isi = np.where(kaki[..., 3].any(0))[0]; m = (isi[0] + isi[-1] + 1) // 2
        for k, (kiri, kanan, naik) in enumerate(((-3, 2, 0), (1, -1, 1)), 1):
            b = np.zeros_like(a); b[:P - (k == 1)] = a[(k == 1):P]                                        # badan naik saat melangkah lebar
            if k == 1: b[P - 1] = a[P - 1]
            for s, g2 in ((slice(isi[0], m), kiri), (slice(m, isi[-1] + 1), kanan)):
                q = kaki[:, s]; x = s.start + g2; t = b[P:, x:x + q.shape[1]]; t[q[..., 3] > 0] = q[q[..., 3] > 0]
            o.paste(Image.fromarray(b), (40 * k, 0))
        o.save(OUT / f"samping{i}.png", optimize=True)


def maju():
    """Lembar umat Ba'ats ditambah dua langkah tampak depan (bingkai 5 dan 6)."""
    for i in range(1, 13):
        s = Image.open(OUT / f"bangkit{i}.png").convert("RGBA"); f = s.crop((0, 0, 40, 50)); o = Image.new("RGBA", (280, 50)); o.paste(s.crop((0, 0, 200, 50)), (0, 0))
        o.paste(langkah(f, True), (200, 0)); o.paste(langkah(f, False), (240, 0)); o.save(OUT / f"bangkit{i}.png", optimize=True)


def umat():
    """Satu lembar untuk seluruh kerumunan supaya ringan digambar: 22 orang x 7 bingkai 40x50 dengan bayangannya. Baris 0-11 depan/belakang, 12-21 samping."""
    o = Image.new("RGBA", (280, 1100)); y, x = np.mgrid[:50, :40]; b = np.zeros((50, 40, 4), np.uint8); b[((x - 19.5) / 14) ** 2 + ((y - 47) / 3) ** 2 < 1] = (92, 62, 58, 88); b = Image.fromarray(b)
    for i in range(22):
        g = Image.open(OUT / (f"bangkit{i + 1}.png" if i < 12 else f"samping{i - 11}.png")).convert("RGBA")
        for k in range(g.width // 40): f = b.copy(); f.alpha_composite(g.crop((40 * k, 0, 40 * k + 40, 50))); o.paste(f, (40 * k, 50 * i))
    o.save(OUT / "umat.png", optimize=True)


def sungai():
    """Genangan yang melintang di seluruh padang: satu petak dan dua petak."""
    for n in (1, 2):
        h = 30 * n + 8; y, x = np.mgrid[:h, :W]; tepi = 3 + 2 * np.sin(x / 13) + 1.5 * np.sin(x / 31 + 2); d = np.zeros((h, W, 4), np.uint8)
        a, b = y - tepi, (h - 1 - y) - (3 + 2 * np.sin(x / 17 + 1)); q = np.minimum(a, b); d[q > 0] = (124, 170, 184, 255); d[(q > 0) & (q < 2.2)] = (86, 130, 150, 255); d[q > 9] = (108, 156, 174, 255)
        r = random.Random(n)
        for _ in range(130 * n): i, j = r.randrange(W - 14), r.randrange(8, h - 8); d[j, i:i + r.randrange(4, 13)] = (176, 214, 220, 255)
        Image.fromarray(d).save(OUT / f"sungai{n}.png", optimize=True)


INTI = (100, 64)         # setengah lebar dan setengah tinggi inti matahari di matahari.png
API = ((62, 30), (82, 41), (102, 52))      # ukuran inti di tiap tahap; pinggiran apinya digambar pas untuk itu supaya pikselnya tajam


def matahari():
    """Cahaya matahari dari atas layar, bertingkat seperti di peta contoh, dengan pinggiran lidah api seperti matahari di game awal.
    matahari.png = inti putih dan cahayanya; api1..3.png = pinggirannya, 4 bingkai per tahap."""
    w, h = 900, 420; y, x = np.mgrid[:h, :w]; r = np.hypot((x - w / 2) / 1.35, y * 1.15); d = np.zeros((h, w, 4), np.uint8); d[..., :3] = (255, 248, 214)
    t = np.floor(np.clip(1 - r / 330, 0, 1) * 9) / 9; t = np.where(r < 74, 1.25, t * .74); d[r < 74, :3] = (255, 255, 246); d[..., 3] = np.clip(t * 215, 0, 255)
    for arah, lebar in ((-.95, .05), (-.52, .09), (.38, .06), (.8, .1)):                                        # berkas
        s = np.abs(np.arctan2(x - w / 2, y + 1) - arah) < lebar; k = np.floor(np.clip(1 - r / 460, 0, 1) * 7) / 7; d[..., 3] = np.where(s & (r > 74), np.clip(d[..., 3] + k * 52, 0, 255), d[..., 3])
    Image.fromarray(d).save(OUT / "matahari.png", optimize=True)
    for n, (A, B) in enumerate(API, 1):
        T = 15 + n * 4; W2, H2 = A + T + 4, B + T + 4; o = Image.new("RGBA", (W2 * 8, H2)); y, x = np.mgrid[:H2, :W2 * 2]; x = x - W2 + .5
        R = np.sqrt(A * B); u, v = x / A, y / B; e = np.hypot(u, v); a = np.arctan2(v, u); jarak = (e - 1) / np.maximum(np.hypot(u / A, v / B) / np.maximum(e, 1e-6), 1e-6)      # kira-kira piksel dari tepi inti
        for f in range(4):
            isi = np.abs(jarak) < 4; lidah = 14
            for k in range(-2, lidah * 2 + 3):
                besar = k % 2 == 0; panjang = T * ((1 if besar else .56) + .12 * np.sin(k * 2.4 + f * np.pi / 2)); lebar = .15 if besar else .1
                q = np.clip(jarak / panjang, 0, 1); pusat = np.pi * 2 * (k / 2 + f / 4) / lidah + q ** 1.9 * (.2 if besar else .11)
                isi |= (jarak > -1) & (jarak < panjang) & (np.abs(np.angle(np.exp(1j * (a - pusat)))) < lebar * (1 - q) ** .7)
            isi &= e > .9; penuh = isi | (e < 1); penuh = np.vstack([penuh[:1]] * 12 + [penuh]); q = penuh.copy(); lapis = np.zeros(q.shape, int)
            for _ in range(12): lapis += q; g = np.pad(q, 1, mode="edge"); q = q & g[2:, 1:-1] & g[:-2, 1:-1] & g[1:-1, 2:] & g[1:-1, :-2]
            g = np.pad(penuh, 1); garis = ((g[2:, 1:-1] | g[:-2, 1:-1] | g[1:-1, 2:] | g[1:-1, :-2]) & ~penuh)[12:]; lapis = lapis[12:]
            d = np.zeros((H2, W2 * 2, 4), np.uint8); d[garis] = (92, 44, 26, 255)
            for batas, c in ((1, (232, 112, 32)), (2, (244, 150, 38)), (4, (252, 190, 48)), (7, (255, 220, 78)), (10, (255, 238, 140))): d[penuh[12:] & (lapis >= batas)] = (*c, 255)
            # Badannya: cincin oranye seperti di game awal, makin ke tengah makin terang; batas tiap lapis bergerigi halus seperti permukaan yang mendidih.
            z = f * np.pi / 2; didih = .022 * np.sin(a * 13 + z) + .016 * np.sin(a * 29 - z * 2 + 1) + .012 * np.sin(a * 47 + z)
            c = e + didih * np.clip(e * 1.6, 0, 1)
            for luar, w in ((1.2, (255, 214, 72)), (.93, (244, 146, 36)), (.89, (226, 88, 28)), (.81, (240, 132, 36)), (.76, (250, 178, 46)), (.68, (255, 212, 66)), (.5, (255, 230, 104)), (.3, (255, 244, 164))): d[(e < 1) & (c < luar)] = (*w, 255)
            r = random.Random(40 + n)                                          # bercak dan lengkung nyala di permukaannya
            for i in range(26 + 10 * n):
                q0, s0 = r.uniform(.12, .7), r.uniform(.06, .98) * np.pi; pj, tb = r.uniform(.05, .13), r.uniform(.016, .03); gelap = i % 3 != 0; w = ((246, 178, 48) if q0 > .5 else (255, 208, 70) if q0 > .3 else (255, 228, 112)) if gelap else (255, 250, 206)
                m = (np.abs(e - q0 - .05 * np.sin((a - s0) * 9 + z)) < tb) & (np.abs(a - s0) < pj / max(q0, .25) * (1 + .25 * np.sin(z + i))); d[m & (e < .72)] = (*w, 255)
            o.paste(Image.fromarray(d), (W2 * 2 * f, 0))
        o.save(OUT / f"api{n}.png", optimize=True)


def keringat():
    """Genangan kecil di kaki, 4 bingkai 40x14: riak berganti."""
    o = Image.new("RGBA", (160, 14)); y, x = np.mgrid[:14, :40]
    for i in range(4):
        d = np.zeros((14, 40, 4), np.uint8); r = np.hypot((x - 19.5) / 18, (y - 6.5) / 6); d[r < 1] = (134, 178, 190, 205); d[(r < 1) & (r > .8)] = (92, 138, 156, 225)
        q = .34 + i * .13; d[(np.abs(r - q) < .07) & (y > 3)] = (206, 232, 232, 230); d[(np.abs(x - 13) < 3) & (y == 3)] = (236, 250, 248, 240); o.paste(Image.fromarray(d), (40 * i, 0))
    o.save(OUT / "keringat.png", optimize=True)


def cermin():
    """Cermin melengkung berbingkai emas di atas alas batu bundar, 4 bingkai 40x44: miring /, miring \\\\, lalu keduanya saat kena cahaya. Lalu pelita padam dan menyala, 2 bingkai 24x40."""
    o = Image.new("RGBA", (160, 44)); y, x = np.mgrid[:44, :40]
    for nyala in (0, 1):
        d = np.zeros((44, 40, 4), np.uint8); el = lambda cy, rx, ry: ((x - 19.5) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
        # Alas: dua undakan batu pasir.
        for cy, rx, ry, tinggi, atas, sisi in ((36, 16.5, 5.6, 3, (214, 170, 128), (150, 104, 84)), (33.5, 13, 4.2, 2, (234, 196, 150), (174, 124, 96))):
            badan = np.zeros(x.shape, bool)
            for t in range(tinggi + 1): badan |= el(cy + t, rx, ry)
            g = np.pad(badan, 1); d[(g[2:, 1:-1] | g[:-2, 1:-1] | g[1:-1, 2:] | g[1:-1, :-2]) & ~badan & ((cy == 36) | el(36, 16.5, 5.6))] = (*G, 255) if cy == 36 else (112, 74, 66, 255); d[badan] = (*sisi, 255); d[el(cy, rx, ry)] = (*atas, 255)
        # Cermin: alasnya melintang miring di atas batu, puncaknya melengkung.
        k = (x - 7) / 25; bawah = 35 - k * 9; puncak = bawah - 17 - 7.5 * np.sqrt(np.clip(1 - (2 * k - 1) ** 2, 0, 1)); rangka = (x >= 7) & (x <= 32) & (y <= bawah) & (y >= puncak)
        tebal = np.zeros(x.shape, bool)
        for t in (1, 2): tebal |= np.roll(np.roll(rangka, t, 1), t // 2, 0)
        penuh = rangka | tebal; g = np.pad(penuh, 1); d[(g[2:, 1:-1] | g[:-2, 1:-1] | g[1:-1, 2:] | g[1:-1, :-2]) & ~penuh] = (*G, 255); d[tebal] = (150, 88, 40, 255); d[rangka] = (226, 162, 58, 255)
        g = np.pad(rangka, 1); d[rangka & ~(g[:-2, 1:-1] & g[1:-1, :-2])] = (255, 226, 128, 255)                                      # sisi bingkai yang terang
        q = rangka
        for _ in range(3): g = np.pad(q, 1); q = q & g[2:, 1:-1] & g[:-2, 1:-1] & g[1:-1, 2:] & g[1:-1, :-2]
        g = np.pad(q, 1); d[(g[2:, 1:-1] | g[:-2, 1:-1] | g[1:-1, 2:] | g[1:-1, :-2]) & ~q] = (132, 76, 40, 255)
        naik = (bawah - y) / 24; W3 = ((255, 206, 92), (255, 228, 138), (255, 246, 196)) if nyala else ((74, 134, 168), (112, 178, 200), (160, 214, 224))
        d[q] = (*W3[0], 255); d[q & (naik > .38)] = (*W3[1], 255); d[q & (naik > .7)] = (*W3[2], 255)
        kilau = (x + y * .55); d[q & (np.abs(kilau - 32) < 2.1)] = (255, 255, 250, 255); d[q & (np.abs(kilau - 37.4) < .9)] = (255, 255, 250, 255) if nyala else (214, 240, 244, 255)
        a = Image.fromarray(d); o.paste(a, (80 * nyala, 0)); o.paste(a.transpose(0), (80 * nyala + 40, 0))
    o.save(OUT / "cermin.png", optimize=True)
    p = Image.new("RGBA", (48, 40)); b = Image.open(OUT / "batu.png").convert("RGBA").crop((34 * 3, 0, 34 * 4, 32))
    for i in (0, 1):
        g = Image.new("RGBA", (24, 40)); a = b.resize((22, 12), 0); g.paste(a, (1, 28), a); dr = ImageDraw.Draw(g); dr.rectangle([7, 14, 16, 31], fill=(126, 88, 78, 255), outline=(*G, 255)); dr.line([(9, 16), (9, 30)], fill=(168, 122, 104, 255)); dr.rectangle([4, 10, 19, 14], fill=(150, 106, 92, 255), outline=(*G, 255))
        dr.ellipse([7, 1, 16, 10], fill=(255, 214, 64, 255) if i else (92, 88, 100, 255), outline=(*G, 255)); dr.point([(10, 4), (11, 4), (10, 5)], fill=(255, 255, 246, 255) if i else (150, 146, 156, 255)); p.paste(g, (24 * i, 0))
    p.save(OUT / "pelita.png", optimize=True)
    # Kristal tempat sinar matahari jatuh; bentuknya beda dari batu bening yang bisa diputar.
    g = Image.new("RGBA", (38, 48)); g.paste(b, (2, 16), b); dr = ImageDraw.Draw(g)
    for x, y, w, h in ((9, 34, 4, 15), (28, 35, 4, 13), (18, 37, 7, 34)):
        dr.polygon([(x - w, y), (x - w, y - h * .68), (x, y - h), (x + w, y - h * .68), (x + w, y)], fill=(255, 214, 92, 255), outline=(*G, 255)); dr.polygon([(x - w + 1, y - 1), (x - w + 1, y - h * .66), (x - 1, y - h + 2), (x - 1, y - 1)], fill=(255, 246, 196, 255)); dr.line([(x + w - 1, y - 1), (x + w - 1, y - h * .64)], fill=(236, 158, 52, 255))
    g.save(OUT / "kristal.png", optimize=True)


def kitab():
    for w in ("hijau", "biru", "ungu", "emas"): buka(f"kitab-{w}-besar").save(OUT / f"kitab-{w}.png", optimize=True)


if __name__ == "__main__":
    tanah(); batu(); samping(); maju(); umat(); sungai(); matahari(); keringat(); cermin(); kitab()
    # Geode dari aset_geode.py, permata sumber sinar dan permata kecil dari pilihan_kristal.py.
    import subprocess, sys, pathlib
    for berkas, *arg in (("aset_geode.py",), ("pilihan_kristal.py", "pasang")): subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name(berkas)), *arg], check=True)
