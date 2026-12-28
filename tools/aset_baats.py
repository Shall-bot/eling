"""Aset alam Ba'ats, seluruhnya dipotong dan ditata dari mockup/gt (tanpa gambar baru).
Pakai: python tools/aset_baats.py  -> public/assets/gt/"""
import json
import numpy as np
from PIL import Image
from aset_klub import AKAR, GT, OUT, G, KULIT, KULIT2, bingkai, buka, langkah, lengan, tangan
from aset_kenangan import cabut

W, H, KISI = 1200, 916, 144            # KISI = tiga baris kubur
LUBANG = [59, 189, 319, 479, 721, 881, 1011, 1141]      # tengah tiap kolom kubur; urutannya dipakai src/scenes/baats.ts


def kosong():
    """Kubur yang tidak digambar supaya padangnya tidak seperti kisi, sebagai (kolom, baris). Kolom dekat jalan tetap penuh."""
    rng = np.random.default_rng(21); L = {(int(k), int(b)) for b in range(18) for k in rng.choice((0, 1, 2, 5, 6, 7), 2, replace=False)}
    return L | {(4, 3), (3, 6), (4, 9), (3, 12), (4, 14)}


def utama(im):
    """Hanya benda terbesarnya; potongan benda lain di atasnya dibuang."""
    a = np.asarray(im).copy(); ada = a[..., 3] > 0; h, w = ada.shape; m = np.zeros_like(ada); m[h // 2 + 2, w // 2] = True
    while True:
        p = np.pad(m, 1); b = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:] | m) & ada
        if (b == m).all(): break
        m = b
    a[~m] = 0; o = Image.fromarray(a); return o.crop(o.getbbox())


def batu(): return [utama(cabut(buka("baats"), k, lambda r, g, b: (r > 160) & (r - g > 22) & (r - g < 48) & (b > 120))) for k in ((449, 88, 480, 118), (449, 137, 480, 167), (419, 44, 448, 67))]


def peta():
    """Deretan kubur 16:9 dilebarkan jadi padang luas: separuh kanan gambar asli diulang, separuh kiri cerminannya."""
    a = np.asarray(buka("baats").convert("RGB")).copy(); kanan = Image.new("RGB", (W // 2, H))
    bersih = a[100:118, 402:450].copy(); a2 = a.copy(); a2[52:70, 402:450] = bersih      # batu yang terpotong di tepi ulangan
    q = a2[52:100, 262:330].astype(float); q += (a[120:190, 330 + 70:450].mean((0, 1)) - np.median(q, 1)[:, None]) * np.linspace(1, 0, 48)[:, None, None]; a2[52:100, 262:330] = np.clip(q, 0, 255)   # cahaya ujung jalan
    a, a2 = Image.fromarray(a), Image.fromarray(a2)
    for y0, y1, y, g in ((0, 52, 0, a), *((52, 52 + KISI, 52 + KISI * k, a if k == 0 else a2) for k in range(6))):
        q = 0 if y < 100 else 44                                                         # bagian jalan yang tidak kena cahaya ujung
        kanan.paste(g.crop((240, y0 + q, 262, y1 + q)), (0, y)); kanan.paste(g.crop((262, y0, 450, y1)), (22, y))
        for x in (210, 340, 470): kanan.paste(g.crop((290, y0, 420, y1)), (x, y))
    o = Image.new("RGB", (W, H)); o.paste(kanan, (W // 2, 0)); o.paste(kanan.transpose(0), (0, 0))
    lapang = a2.crop((400, 52, 450, 196)); B = batu(); rng = np.random.default_rng(8); taruh = []
    for k, b in sorted(kosong()):
        cx, y = LUBANG[k], 58 + 48 * b; s = 1 if k > 3 else -1; x0 = min(cx - 41, cx - 56 * s - 18); lebar = 116; y0 = (y - 52) % KISI
        tanah = Image.new("RGB", (lebar, 48)); baris = lapang.crop((0, y0, 50, y0 + 48)) if y0 + 48 <= KISI else lapang.crop((0, KISI - 48, 50, KISI))
        for n, x in enumerate(range(0, lebar, 50)): tanah.paste(baris if n % 2 else baris.transpose(0), (x, 0))
        o.paste(tanah.crop((0, 0, lebar, min(48, H - y))), (x0, y))
        if k not in (3, 4) and rng.random() < .55: taruh.append((cx + int(rng.integers(-24, 24)), y + 34, int(rng.integers(3))))
    for x, y, n in taruh: o.paste(B[n], (x - B[n].width // 2, y - B[n].height), B[n])
    o.save(OUT / "baats.png", optimize=True)
    (AKAR / "src/content/baats-peta.json").write_text(json.dumps({"kolom": LUBANG, "kosong": [[int(c) for c in q] for q in sorted(kosong())], "batu": [[int(x), int(y)] for x, y, _ in taruh]}))


def timbun():
    """Tanah yang menutup liang, 5 gambar: utuh, retak, pecah, tinggal sisa, dan kosong."""
    a = np.asarray(buka("baats")); isi = a[76:90, 168:182, :3]; rng = np.random.default_rng(4); h, w = 21, 64
    y, x = np.mgrid[:h, :w]; dasar = np.tile(np.median(isi.reshape(-1, 3), 0) * 1.0, (h, w, 1)); terang = isi.reshape(-1, 3).sum(1).argsort()
    for q, n in ((.12, 95), (.9, 80)):                                                          # butir tanah gelap dan terang
        c = isi.reshape(-1, 3)[terang[int(len(terang) * q)]]
        for _ in range(n): yy, xx = rng.integers(h), rng.integers(w); dasar[yy, xx:xx + int(rng.integers(1, 4))] = c
    dasar[:3] = dasar[:3] * 1.1; dasar[-2:] = dasar[-2:] * .82
    f = Image.new("RGBA", (w * 5, h)); jarak = np.abs((y - h / 2) + 3.2 * np.sin(x / 4.1) + 2 * np.sin(x / 1.7)); butir = rng.random((h, w))
    for k, lebar in enumerate((0, 1.1, 3.6, 7.5)):
        d = np.zeros((h, w, 4), np.uint8); d[..., :3] = np.clip(dasar, 0, 255); d[..., 3] = 255
        d[(jarak < lebar + 1.4 * (butir - .3)) & (lebar > 0)] = 0; tepi = (jarak < lebar + 1.6) & (lebar > 0) & (d[..., 3] > 0); d[tepi, :3] = (92, 52, 66)
        f.paste(Image.fromarray(d), (k * w, 0))
    f.save(OUT / "timbun.png", optimize=True)


def tunas():
    """Rumput muda dari gambar aslinya, 3 gambar: baru muncul, setengah, dan penuh."""
    d = np.asarray(buka("baats").crop((421, 81, 437, 92))).copy(); v = d[..., :3].astype(int); d[~(v[..., 1] > v[..., 0] - 14)] = 0; t = Image.fromarray(d); t = t.crop(t.getbbox()); w, h = t.size
    o = Image.new("RGBA", (16 * 3, 14))
    for k, n in enumerate((3, 6, h)): g = t.crop((0, 0, w, min(n, h))); o.paste(g, (k * 16 + 8 - w // 2, 14 - g.height), g)
    o.save(OUT / "tunas.png", optimize=True)


def lembar(depan, belakang, nama, *lain):
    """Bingkai 0-1 depan (bernapas), 2 belakang, 3-4 langkah belakang, lalu pose lain."""
    a = np.asarray(bingkai(depan)); b = a.copy(); b[:34] = a[1:35]; b[34] = a[34]; k = bingkai(belakang)
    L = [bingkai(depan), Image.fromarray(b), k, langkah(k, True), langkah(k, False), *lain]
    o = Image.new("RGBA", (40 * len(L), 50))
    for i, g in enumerate(L): o.paste(g, (40 * i, 0))
    o.save(OUT / f"{nama}.png", optimize=True)


def kepala(atas, badan, y=29):
    """Kepala satu tokoh di atas badan berkain putih."""
    a, b = np.asarray(bingkai(atas)), np.asarray(bingkai(badan)).copy(); b[:y] = 0; m = (a[..., 3] > 0) & (np.arange(50)[:, None] < y); b[m] = a[m]; return Image.fromarray(b)


def putihkan(im):
    """Asep samping dan pose lain: sweter, celana, dan sepatu jadi kain putih dan kaki telanjang."""
    d = np.asarray(im).copy(); r, g, b = (d[..., i].astype(int) for i in range(3)); y = np.arange(50)[:, None]; ada = (d[..., 3] > 0) & (y > 28)
    krem = ada & (r > 180) & (r - b < 84) & (g > 140) & ~((r - g > 50)); celana = ada & (r > 60) & (r < 150) & (r - b > 14) & (y > 36) & (y < 47); sepatu = ada & (y >= 46) & (r > 90) & (r - g > 40)
    for m, lo, hi in ((krem, 165, 226), (celana, 40, 110)):
        t = d[..., :3].mean(-1)
        for i, q in enumerate(((206, 242), (190, 234), (170, 216))): d[..., i] = np.where(m, np.interp(t, (lo, hi), q), d[..., i])
    d[sepatu, :3] = KULIT; return Image.fromarray(d)


def asep():
    s = Image.open(OUT / "asep.png").convert("RGBA"); f = lambda i: s.crop((40 * i, 0, 40 * i + 40, 50)); n = s.width // 40
    depan, belakang = bingkai(buka("umat-3")), bingkai(buka("umat-1")); badan = {}
    for i0, b in ((0, depan), (3, belakang), (14, depan), (20, depan)):
        for k, g in enumerate((b, langkah(b, True), langkah(b, False))): badan[i0 + k] = g
    o = Image.new("RGBA", s.size)
    for i in range(n):
        if i in badan:
            g = kepala(f(i), badan[i], 29 if i % 1 == 0 and i in (0, 3, 14, 20) else 28)
            if 14 <= i <= 16:                                                     # tangan memegang dada
                q = 0 if i == 14 else -1; d = np.asarray(g).copy(); lengan(d, (25, 33 + q), (28, 37 + q), (22, 36 + q)); tangan(d, 19, 34 + q); g = putihkan(Image.fromarray(d))
        else: g = putihkan(f(i))
        o.paste(g, (40 * i, 0))
    o.save(OUT / "asep-putih.png", optimize=True)


def warna_rambut(im, warna):
    d = np.asarray(im).copy(); t = d[..., :3].mean(-1); m = (d[..., 3] > 0) & (np.arange(d.shape[0])[:, None] < 27) & (t < 92) & (t > 30)
    d[m, :3] = np.clip(np.array(warna) * (t[m] / 62)[:, None], 0, 255); return Image.fromarray(d)


def tudung(im, kuat=.5):
    """Kerudung Ibu: hijau tosnya tersisa samar supaya masih dikenali."""
    d = np.asarray(im).astype(float).copy(); r, g, b = d[..., 0], d[..., 1], d[..., 2]; t = d[..., :3].mean(-1)
    m = (d[..., 3] > 0) & (np.arange(d.shape[0])[:, None] < 33) & (t > 70) & ((g > r + 12) | ((r - b < 62) & (r - g < 24) & (t < 185)))
    q = np.interp(t, (80, 170), (.62, 1.0)); 
    for i, w in enumerate((176, 214, 206)): d[..., i] = np.where(m, w * q, d[..., i])
    return Image.fromarray(d.astype(np.uint8))


def ihram(im):
    """Dua lembar kain ihram: bahu kanan terbuka."""
    d = np.asarray(bingkai(im)).copy(); kain = (d[..., 3] > 0) & (d[..., 0] > 200) & (d[..., 2] > 170); y, x = np.mgrid[:50, :40]
    buka_ = kain & (y >= 29) & (y < 36) & (x < 21 - (y - 29) * 1.2 ); kulit = d[24, 15].copy() if d[24, 15, 3] else (*KULIT, 255); d[buka_] = (206, 140, 98, 255)
    lipat = kain & ~buka_ & ((np.abs((x - 12) + (y - 36) * 1.1) < .6) | (y == 39)); d[lipat] = (196, 186, 170, 255); return Image.fromarray(d)


if __name__ == "__main__":
    peta(); timbun(); tunas(); asep(); u = lambda n: buka(f"umat-{n}")
    for i, (a, b) in enumerate((("3", "1"), ("3b", "1b"), ("3c", "1c"), ("4", "2"), ("4b", "2b"), ("4c", "2c")), 1): lembar(u(a), u(b), f"bangkit{i}")
    for i in range(1, 7): lembar(buka(f"umat2-{i}"), buka(f"umat2-{i}k"), f"bangkit{i + 6}")
    lembar(ihram(u("3b")), u("1b"), "ihram"); lembar(u("3c"), u("1c"), "sujud");
    lembar(kepala(buka("teman"), u("3b")), warna_rambut(u("1b"), (46, 40, 46)), "teman-putih"); lembar(tudung(kepala(buka("ibu"), u("4b"), 31)), tudung(u("2b")), "ibu-putih")
