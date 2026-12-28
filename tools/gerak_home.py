"""Rangkaian gambar (image sequence) tumbuhan di home, dibuat dari gambar sumber beresolusi besar: tumbuhan dipisah dari latarnya,
dilengkungkan dari pangkalnya, lalu tiap gambar disampel ulang ke piksel asli. Bunga yang melayang diam dihapus dari latar.
Keluaran: menu.png (latar tanpa bunga melayang), menu-angin.webp (petak 480x270, hanya piksel yang berubah), menu-kembang.png.
python tools/gerak_home.py"""
from pathlib import Path
import cv2
import numpy as np
from multiprocessing import Pool
from scipy.ndimage import distance_transform_edt
from PIL import Image, ImageFilter
R = Path(__file__).parents[1]; G = R / "public/assets/gt"; W, H, K, N, KOL = 480, 270, 4, 24, 4
src = np.asarray(Image.open(R / "mockup/gt/sumber/menu.jpeg").convert("RGB").resize((W * K, H * K), Image.LANCZOS)).astype(np.float32)
Y, X = np.mgrid[:H * K, :W * K].astype(np.float32); X = (X + .5) / K; Y = (Y + .5) / K      # koordinat piksel asli
def lebar(m, n): return cv2.dilate(m.astype(np.uint8), np.ones((n * 2 + 1, n * 2 + 1), np.uint8)) > 0
def susut(m, n): return cv2.erode(m.astype(np.uint8), np.ones((n * 2 + 1, n * 2 + 1), np.uint8)) > 0
def tambal(a, m, haluskan=True):
    """Isi lubang dengan warna tepi terdekat, lalu haluskan; yang terlihat hanya beberapa piksel di balik daun."""
    j, i = distance_transform_edt(m, return_distances=False, return_indices=True); o = a[j, i].astype(np.float32)
    if haluskan: h = cv2.blur(o, (13, 13)); o[m] = h[m]
    return o
def sampel(a, x, y): return cv2.remap(a, (x * K - .5).astype(np.float32), (y * K - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def asli(a):
    t = a.reshape(H, K, W, K, 3)[:, 1:3, :, 1:3].transpose(0, 2, 1, 3, 4).reshape(H, W, 4, 3); return np.median(t, axis=2)
def sulur(a, b, v): return np.clip((v - a) / (b - a), 0, 1)
r, g, b = src[..., 0], src[..., 1], src[..., 2]; terang = src.mean(-1)
# 1. Bunga yang melayang diam dilepas dari langit.
lepas = np.zeros(X.shape, bool)
for cx, cy, w in ((267.5, 129.5, 5), (254.5, 138.5, 5), (284.5, 138.5, 5), (273.5, 146.5, 4), (302, 143.5, 4.5), (290.5, 157, 5)): lepas |= (np.abs(X - cx) < w) & (np.abs(Y - cy) < w)
latar = tambal(src, lepas); dasar = np.asarray(Image.open(R / "mockup/gt/lama/menu-berbunga.png").convert("RGB")).copy(); kecil = lepas[2::K, 2::K]; dasar[kecil] = asli(latar)[kecil]
# 2. Pisahkan tumbuhan dari yang di belakangnya.
langit = (b - g > 15) & (b - r > 24) & (terang > 52); bulan = ((X - 306) ** 2 + (Y - 57.5) ** 2 < 29.5 ** 2) & (terang > 105) & (g < b + 8) & ~((r > 215) & (b < r - 14))
pohon = (X > 277) & (X < 472) & (Y > 29) & (Y < 172) & ~langit & ~bulan & ~((X < 392) & (Y > 157)) & ~((X > 424) & (Y > 148)) & ~((Y > 146) & (X > 345) & (X < 382)); pohon = susut(lebar(pohon, 2), 2)
pohon &= ~((X > 430) & (Y > 143)); _, nomor, isi, _ = cv2.connectedComponentsWithStats(pohon.astype(np.uint8)); pohon = nomor == 1 + isi[1:, cv2.CC_STAT_AREA].argmax()   # serpihan tepi bulan dan awan dibuang
pakis = (terang < 50) & (((X < 146) & (Y > 188) & (Y > 170 + X * .2)) | ((X > 356) & (Y > 197) & (Y > 262 - (X - 356) * .62))); pakis = susut(lebar(pakis, 1), 1)
PALEM = ((51, 143, 184, 20, 66), (89, 155, 182, 16, 62), (158, 170, 186, 11, 64), (217, 178, 189, 9, 64), (239, 184, 192, 8, 60), (255, 181, 191, 8, 62))
palem = np.zeros(X.shape, bool)
for cx, cy, y1, w, batas in PALEM: palem |= (np.abs(X - cx) < w) & (Y > cy - 15) & (Y < y1) & (terang < batas) & ~((Y > cy + 11) & (np.abs(X - cx) > 7))
semak = (((X > 443) & (Y > 143) & (Y < 184)) | ((X < 40) & (Y > 136) & (Y < 174))) & (b - r < 60) & (terang < 74) & ~pohon
# 3. Gerak. Semua kembali ke awal setelah N gambar.
RUMPUN = ((301, 107), (326, 68), (370, 48), (394, 70), (427, 65), (353, 88), (406, 98), (449, 89), (447, 118), (332, 138), (410, 48))
S = np.sin; TAU = 2 * np.pi
def gerak_pohon(t):
    tinggi = sulur(150, 32, Y); jauh = np.clip(np.abs(X - 405) / 120, 0, 1); dx = 2.3 * tinggi ** 1.2 * (S(t - .3 * tinggi) + .28 * S(2 * t + .8)); dy = (1.1 * jauh * sulur(158, 128, Y)) * S(t - .9 - (X - 405) * .012)
    for i, (cx, cy) in enumerate(RUMPUN):
        ux, uy = X - cx, Y - cy; d = np.hypot(ux, uy); w = np.exp(-(d / 19) ** 4); th = np.arctan2(uy, ux); f = i * 1.7
        putar = np.radians(4.6 * S(t - f * .35 - .5) + 1.6 * S(2 * t + f) + 4.2 * np.clip(d / 9 - .6, 0, 1) * S(2 * t + 5 * th + f)); lipat = .055 * np.clip(d / 9 - .6, 0, 1) * S(t + 4 * th + f)
        dx += w * (-uy * putar + ux * lipat); dy += w * (ux * putar + uy * lipat)
    return dx, dy
def gerak_pakis(t):
    kiri = X < 240; h = np.where(kiri, sulur(262, 196, Y), sulur(262, 202, Y)); f = np.where(kiri, X * .035, (480 - X) * .035)
    ayun = S(t - f) + .3 * S(2 * t - f * 2 + 1); dx = 6.2 * h ** 1.35 * ayun + 1.0 * np.sqrt(h) * S(2 * t + Y * .42 + X * .16); dy = 1.5 * h * S(t - f - .7) + .9 * np.sqrt(h) * S(2 * t + X * .4); return dx, dy
def gerak_palem(t):
    dx = np.zeros_like(X); dy = np.zeros_like(X)
    for i, (cx, cy, y1, w, _) in enumerate(PALEM):
        m = np.abs(X - cx) < w; ux, uy = X - cx, Y - cy; k = w / 20; q = S(t - i * .8); th = np.arctan2(uy, ux); d = np.hypot(ux, uy); p = np.radians(5) * q + np.radians(8) * np.clip(d / w, 0, 1) * S(2 * t + 3 * th + i)
        batang = 1.8 * k * sulur(y1, cy, Y) ** 1.6 * q; daun = np.clip((cy + 13 * k - Y) / 6, 0, 1); dx[m] = (batang - uy * p * daun)[m]; dy[m] = (ux * p * daun)[m]
    return dx, dy
def gerak_semak(t): h = sulur(184, 146, Y); return 1.5 * h * S(t - X * .05) + .5 * h * S(2 * t + X * .5 + Y * .3), .5 * h * S(2 * t + X * .3)
RUMPUT = ((236, 211, 11, 9), (252, 208, 9, 8), (384, 190, 10, 11), (433, 193, 12, 10), (456, 187, 11, 7), (474, 186, 9, 7), (178, 214, 14, 7), (202, 214, 12, 7), (112, 236, 10, 8), (130, 234, 11, 8), (150, 228, 12, 8), (166, 252, 17, 13), (196, 250, 15, 13), (226, 242, 14, 10), (145, 252, 12, 14), (270, 249, 15, 10), (310, 250, 14, 10), (332, 262, 14, 11), (374, 264, 15, 14), (392, 246, 12, 10), (425, 222, 12, 8), (222, 262, 13, 11), (258, 224, 12, 8))
def gerak_rumput(t):
    dx = np.zeros_like(X)
    for i, (cx, y1, w, h) in enumerate(RUMPUT):
        u = (y1 - Y) / h; q = np.clip(1 - np.abs(X - cx) / w, 0, 1); q = np.minimum(1, q * 2.4) * np.clip(u, 0, 1) ** 1.3 * np.clip((1.45 - u) / .45, 0, 1); dx += q * (2.5 * S(t - cx * .035) + .8 * S(2 * t + X * .5))
    return dx
LAPIS = []
bawah = tambal(latar, lebar(semak | palem, 2)); bawah = tambal(bawah, lebar(pohon & (Y < 158), 2)); lantai = tambal(latar, lebar(pakis, 1))
bawah[(Y > 186)] = lantai[(Y > 186)]
def tempel(o, m, gerak, t):
    dx, dy = gerak(t); x, y = X - dx, Y - dy; a = sampel(m.astype(np.float32), x, y); w = sampel(tepi[id(m)], x, y); p = a > .5; o[p] = w[p]
tepi = {id(m): tambal(latar, ~m, False) for m in (semak, palem, pohon, pakis)}
def bingkai(n):
    cv2.setNumThreads(1); t = TAU * n / N; o = sampel(bawah, X - gerak_rumput(t), Y)
    for m, f in ((semak, gerak_semak), (palem, gerak_palem), (pohon, gerak_pohon), (pakis, gerak_pakis)): tempel(o, m, f, t)
    return asli(o)
# Hanya daerah tumbuhan yang diganti; selebihnya memakai latar diam.
def tutup(m, n): return lebar(m, n * K)[2::K, 2::K]
boleh = tutup(pohon, 5) | tutup(pakis, 8) | tutup(palem, 4) | tutup(semak, 3)
for cx, y1, w, h in RUMPUT: yy, xx = np.mgrid[:H, :W]; boleh |= (np.abs(xx - cx) < w) & (yy < y1) & (yy > y1 - h * 1.5)
if __name__ == "__main__":
    with Pool(4) as kerja: gambar = kerja.map(bingkai, range(N), 1)
    petak = np.zeros((H * (N // KOL), W * KOL, 4), np.uint8)
    for n, q in enumerate(gambar):
        q = np.clip(np.round(q), 0, 255).astype(np.uint8); beda = boleh & (np.abs(q.astype(int) - dasar).max(-1) > 5); e = petak[n // KOL * H:(n // KOL + 1) * H, n % KOL * W:(n % KOL + 1) * W]; e[beda, :3] = q[beda]; e[beda, 3] = 255
    warna = Image.fromarray(petak[..., :3]).quantize(255, method=Image.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB"); lembar = np.dstack([np.asarray(warna), petak[..., 3]]); lembar[petak[..., 3] == 0] = 0
    Image.fromarray(dasar).save(G / "menu.png", optimize=True); Image.fromarray(lembar).save(G / "menu-angin.webp", lossless=True, quality=60, method=4)
    # Bunga dan kelopak yang jatuh: berputar sambil terbalik-balik, 8 gambar.
    z = 16; q = Image.new("RGBA", (9 * 8, 9 * 2))
    for n in range(8):
        a = TAU * n / 8; yy, xx = (np.mgrid[:9 * z, :9 * z] + .5) / z - 4.5
        for baris in (0, 1):
            pipih = .42 + .58 * abs(np.cos(a / 2 + .3)) if baris == 0 else .34 + .66 * abs(np.cos(a)); c, s = np.cos(a * (1 if baris else .25) + .4), np.sin(a * (1 if baris else .25) + .4); u = xx * c + yy * s; v = (-xx * s + yy * c) / pipih; d = np.hypot(u, v); th = np.arctan2(v, u); w = np.zeros((9 * z, 9 * z, 4))
            if baris == 0: m = d < 3.7 * (.5 + .5 * np.abs(np.cos(th * 2.5)) ** .7); w[m] = (250, 246, 232, 255); w[m & (v > .9) & (d > 1.5)] = (206, 208, 214, 255); w[m & (d < 1.2)] = (236, 178, 74, 255)
            else: m = (u / 2.5) ** 2 + (v / 1.55) ** 2 < 1; w[m] = (250, 246, 232, 255); w[m & (v > .35)] = (208, 210, 216, 255); w[m & (u < -1.3)] = (240, 204, 120, 255)
            t = w.reshape(9, z, 9, z, 4).transpose(0, 2, 1, 3, 4).reshape(9, 9, z * z, 4); ada = t[..., 3].mean(-1) > 118; e = np.zeros((9, 9, 4), np.uint8)
            for j, i in zip(*np.nonzero(ada)): p = t[j, i][t[j, i, :, 3] > 0]; k, n2 = np.unique(p, axis=0, return_counts=True); e[j, i] = k[n2.argmax()]
            q.paste(Image.fromarray(e), (n * 9, baris * 9))
    q.save(G / "menu-kembang.png", optimize=True); print({k: int(v.sum() / K / K) for k, v in dict(pohon=pohon, pakis=pakis, palem=palem, semak=semak).items()})
