"""Aset alam kubur, seluruhnya dipotong dan ditata dari mockup/gt (tanpa gambar baru).
Pakai: python tools/aset_kubur.py  -> public/assets/gt/{makam,terang,api,liang,tanah,malaikat}.png"""
from pathlib import Path
import numpy as np
from PIL import Image

AKAR = Path(__file__).resolve().parent.parent
GT, OUT = AKAR / "mockup/gt", AKAR / "public/assets/gt"
MALAM = np.array((.71, .78, .92))      # warna malam yang sama dengan contoh Stage 1
GELAP = np.array((5, 14, 17))          # di luar makam


def simpan(a, nama): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT / f"{nama}.png")


def api(a):
    """Ambil api obor dari gambarnya, tambal bekasnya, lalu goyangkan jadi 8 bingkai. Mengembalikan makam tanpa api."""
    o, h, w = a.copy(), *a.shape[:2]; y, x = np.mgrid[:h, :w]
    kotak = (y >= 75) & (y <= 92) & (((x >= 197) & (x <= 209)) | ((x >= 270) & (x <= 283)))
    nyala = kotak & (a[..., 0] - a[..., 2] > 60)
    lubang = nyala.copy()
    for ax in (0, 1):
        for g in (1, -1): lubang |= np.roll(nyala, g, ax) & kotak & (y < 92)
    isi = ~lubang
    while not isi.all():                                          # tambal dari tepi ke dalam dengan warna cahaya di sekitarnya
        n, s = np.zeros((h, w)), np.zeros_like(o)
        for ax in (0, 1):
            for g in (1, -1):
                k = np.roll(isi, g, ax) & (np.roll(y, g, ax) < 92); n += k; s += np.roll(o, g, ax) * k[..., None]
        baru = ~isi & (n > 0); o[baru] = s[baru] / n[baru][:, None]; isi |= baru
    L, T, B = 14, 22, 8; lembar = np.zeros((T, L * B, 4))
    badan = a[84:93, 196:210]; ada = nyala[84:93, 196:210]        # api obor kiri
    for i in range(B):
        tinggi = (9, 10, 11, 10, 9, 11, 12, 10)[i]; f = i / B * 2 * np.pi
        for j in range(tinggi):                                   # j = baris dari bawah
            b = 8 - round(j * 8 / (tinggi - 1)); geser = round(np.sin(f + j * .55) * 1.7 * (j / tinggi) ** 1.3)
            for c in np.flatnonzero(ada[b]):
                if 0 <= c + geser < L: lembar[T - 1 - j, i * L + c + geser] = (*badan[b, c], 255)
        for e, kol in ((0, 5), (4, 9), (2, 8)):                   # bara yang naik lalu pudar
            u = (i + e) % B; yy = 11 - u; xx = kol + round(np.sin(u * 1.1 + e))
            if yy >= 0 and lembar[yy, i * L + xx, 3] == 0: lembar[yy, i * L + xx] = (255, 170 - u * 8, 60, 255 - u * 26)
    simpan(lembar, "api")
    return o


def makam(a):
    """Makam tanpa liang (digambar terpisah supaya bisa melebar), satu nisan dekat liang dihapus, tepinya melebur ke gelap."""
    o = a.copy()
    rumput = a[196:222, 196:222]                                  # rumput polos
    def tutup(x0, y0, x1, y1):
        for y in range(y0, y1):
            for x in range(x0, x1): o[y, x] = rumput[(y - y0) % 26, (x - x0) % 26]
    tutup(159, 140, 184, 170); simpan(o, "terang")              # untuk pembuka alam: liangnya masih ada
    tutup(193, 118, 287, 165)
    h, w = o.shape[:2]; y, x = np.mgrid[:h, :w]
    d = (1.13 - (np.abs(x / (w - 1) * 2 - 1) ** 3.4 + np.abs(y / (h - 1) * 2 - 1) ** 3.4) ** (1 / 3.4)) / .3
    BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
    k = np.clip((np.floor(np.clip(d - .43, 0, 1) * 1.75 * 6 + BAYER[y % 4, x % 4])) / 6, 0, 1)[..., None]   # pudar berbutir, khas pixel art
    simpan(o * MALAM * k + GELAP * (1 - k), "makam")


def liang(a):
    """Bibir batu dan isi liang. src/scenes/grave.ts memotongnya jadi sudut dan ubin."""
    simpan(a[119:162, 195:285] * MALAM, "liang")
    p = a[130:139, 206:275].mean(-1); p = p - p.mean(0) - p.mean(1)[:, None] + p.mean() + 24      # hanya butirannya, tanpa garis
    acak = np.random.default_rng(4); pita = np.concatenate([np.roll(p, acak.integers(69), 1)[::acak.choice([1, -1])] for _ in range(6)])
    k = np.clip((pita - 14) / 46, 0, 1); k = np.floor(k * 5)[..., None] / 5
    simpan(np.array((38, 62, 74)) * (1 - k) + np.array((60, 92, 98)) * k, "tanah")


def malaikat():
    """Siluet hitam bertepi biru tanpa wajah: hanya bentuk tudung dan jubah."""
    # Setengah lebar tiap baris: tudung, leher, bahu, lalu jubah yang melebar ke bawah.
    titik = [(0, 2), (1, 5), (3, 8), (7, 10.5), (13, 11), (19, 11), (23, 10), (25, 11.5), (28, 15), (32, 16.5), (44, 15.5), (72, 18.5)]
    lebar = np.interp(np.arange(73), *zip(*titik)); W = 41; c = W // 2
    m = np.pad(np.abs(np.arange(W) - c)[None] <= np.round(lebar)[:, None], 2); h, w = m.shape
    dalam = m.copy()
    for ax in (0, 1):
        for g in (1, -1): dalam &= np.roll(m, g, ax)
    dalam2 = dalam.copy()
    for ax in (0, 1):
        for g in (1, -1): dalam2 &= np.roll(dalam, g, ax)
    o = np.zeros((h, w, 4)); y, x = np.mgrid[:h, :w]
    o[m] = (*(92, 170, 255), 255); o[dalam] = (*(28, 62, 118), 255); o[dalam2] = (*(7, 10, 20), 255)
    lipat = dalam2 & (y > 36) & (np.abs(np.abs(x - w // 2) - (4 + (y - 36) / 9)).round() < 1); o[lipat, :3] = (15, 26, 50)
    bahu = dalam2 & (np.abs(y - 27 - ((x - w // 2) / 5) ** 2 / 3).round() < 1) & (np.abs(x - w // 2) < 11); o[bahu, :3] = (15, 26, 50)
    pudar = h - 3 - y                                             # ujung jubah larut jadi butiran
    acak = ((x * 7 + y * 13) % 11) / 11
    o[(pudar < 12) & (acak > pudar / 12), 3] = 0
    simpan(o, "malaikat"); print("malaikat", w, h)


if __name__ == "__main__":
    a = np.asarray(Image.open(GT / "makam.png").convert("RGB")).astype(float)
    makam(api(a)); liang(a); malaikat()
