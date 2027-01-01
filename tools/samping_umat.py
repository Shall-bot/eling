"""Empat orang yang belum punya gambar tampak samping, ditambah ke umat: baris 22 = kerudung (baris 5), 23 = rambut panjang (6), 24 = sanggul pirang (8), 25 = rambut kribo (10).
Dibuat dari orang samping yang sudah ada di mockup/muka-asli/umat.png. Jalankan sebelum ekspresi.py; aman diulang. python tools/samping_umat.py"""
from pathlib import Path
import numpy as np
from PIL import Image
A = Path(__file__).resolve().parent.parent / "mockup/muka-asli/umat.png"; Y, X = np.mgrid[:50, :40]
u = np.asarray(Image.open(A).convert("RGBA"))[:22 * 50]
ambil = lambda r, i: u[r * 50:r * 50 + 50, i * 40:i * 40 + 40].copy()

def warna_kulit(d, r):
    """Kulitnya disamakan dengan orang yang sama tampak depan (baris r)."""
    f = ambil(r, 0); kulit = lambda a: (a[..., 3] > 200) & (a[..., 0] * .68 > a[..., 2]) & (a[..., 0].astype(int) > a[..., 2].astype(int) + 42) & (a[..., :3].astype(int).sum(-1) > 190)
    dari, ke = np.median(d[14:28, 20:30][kulit(d)[14:28, 20:30]][:, :3], 0), np.median(f[14:26, 12:28][kulit(f)[14:26, 12:28]][:, :3], 0)
    if r == 8: ke = np.array((252, 206, 180))                                      # kulitnya merah muda; tertukar dengan rambut pirang kalau diukur
    q = kulit(d); d[q, :3] = np.clip(d[q, :3] * (ke / dari), 0, 255); return d

def rambut(d): c = d[..., :3].astype(int); return (d[..., 3] > 200) & (Y < 28) & (((c.sum(-1) < 270) & ((X < 20) | (Y < 10))) | ((c.sum(-1) < 340) & (Y < 8)) | ((c.sum(-1) < 220) & (X < 22) & (Y < 14)))

def cat(d, m, terang, tengah, gelap, garis):
    """Mengisi bentuk rambut: terang di atas, gelap di bawah, dengan garis tepi."""
    dalam = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1); y0 = np.nonzero(m.any(1))[0][0]; h = np.nonzero(m.any(1))[0][-1] - y0 + 1; v = (Y - y0) / h
    for s, w in ((dalam & (v < .22) & ((X * 3 + Y) % 5 < 3), terang), (dalam & (v >= .7), gelap)): pass
    d[m] = (*garis, 255); d[dalam] = (*tengah, 255); d[dalam & (v >= .68)] = (*gelap, 255); d[dalam & (v > .1) & (v < .3) & ((X * 3 + Y * 2) % 7 < 2)] = (*terang, 255); return d

def orang(k, i):
    if k == 0: return warna_kulit(ambil(14, i), 5)
    d = warna_kulit(ambil((20, 20, 21)[k - 1], i), (6, 8, 10)[k - 1]); r = rambut(d); y0 = int(np.nonzero(r.any(1))[0][0])
    if k == 1:                                                                     # jatuh sampai punggung, menutup telinga
        tirai = (Y >= y0 + 9) & (Y <= y0 + 31) & (X >= 9 - (Y > y0 + 14)) & (X <= 18 - (Y - y0 - 9) // 8) & ~((Y > y0 + 28) & ((X < 10) | (X % 3 == 0) & (Y > y0 + 30))); return cat(d, r | tirai, (74, 74, 92), (44, 42, 56), (32, 28, 42), (22, 18, 30))
    if k == 2:
        sanggul = ((X - 11) / 4.9) ** 2 + ((Y - y0 - 2) / 4.6) ** 2 < 1; d = cat(d, r, (252, 222, 130), (238, 194, 96), (204, 148, 74), (146, 92, 50))
        return cat(d, sanggul, (252, 222, 130), (242, 200, 104), (212, 160, 80), (146, 92, 50))
    kribo = (((X - 15.5) / 12.8) ** 2 + ((Y - y0 - 10) / 12.2) ** 2 < 1) & ((X < 19) | (Y < y0 + 9)) & (Y > 0)
    return cat(d, r | kribo, (84, 60, 54), (62, 42, 40), (48, 32, 34), (34, 20, 26))

if __name__ == "__main__":
    baru = np.zeros((200, u.shape[1], 4), np.uint8)
    for k in range(4):
        for i in range(3): baru[k * 50:k * 50 + 50, i * 40:i * 40 + 40] = orang(k, i)
    Image.fromarray(np.concatenate([u, baru])).save(A, optimize=True)
