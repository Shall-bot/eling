"""Ayunan tangan Asep saat jalan ke samping. Tiga bingkainya: tangan dekat ke belakang, turun lurus, lalu ke depan; tangan jauh selalu berlawanan.
Dijalankan terakhir, setelah aset_klub.py, aset_baats.py, dan pose_asep.py; menulis ulang bingkai 7 dan 8 (biasa) serta 23-25 (takut)."""
from pathlib import Path
import numpy as np
from PIL import Image

GT = Path(__file__).parent.parent / "public/assets/gt"
KULIT, KULIT2 = (240, 172, 120), (196, 118, 84)


def tebal(titik, r, bentuk=(50, 40)):
    """Garis tebal lewat titik-titik, sebagai topeng piksel."""
    y, x = np.mgrid[:bentuk[0], :bentuk[1]]; m = np.zeros(bentuk, bool)
    for (x0, y0), (x1, y1) in zip(titik, titik[1:]):
        dx, dy = x1 - x0, y1 - y0; t = np.clip(((x - x0) * dx + (y - y0) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1); m |= np.hypot(x - x0 - t * dx, y - y0 - t * dy) <= r
    return m


def tepian(m): g = np.pad(m, 1); return (g[2:, 1:-1] | g[:-2, 1:-1] | g[1:-1, 2:] | g[1:-1, :-2]) & ~m


def lengan(d, bahu, siku, tangan, kain, teduh, garis, jauh=False):
    """Lengan baju sampai pergelangan, lalu tangan. Yang jauh lebih gelap."""
    s = tebal([bahu, siku], 1.9); h = tebal([tangan, tangan], 1.5) & ~s; m = s | h; t = tepian(m); isi = d[..., 3] > 0
    # Garis tepi gelap hanya di luar badan; di atas baju cukup bayangan lipatan.
    d[t & ~isi] = (*garis, 255); d[t & isi & (d[..., 0] > 120)] = (*(int(v * .74) for v in teduh), 255)
    c, k = (teduh, KULIT2) if jauh else (kain, KULIT); d[s] = (*c, 255); d[h] = (*k, 255)
    y, x = np.mgrid[:50, :40]; d[s & np.roll(~m, -1, 0)] = (*(tuple(int(v * .84) for v in teduh) if jauh else teduh), 255)                   # sisi bawah lebih gelap
    if not jauh: d[h & np.roll(~m, -1, 0)] = (*KULIT2, 255)


def badan(d, naik, kain, teduh, garis):
    """Badan samping tanpa lengan, dari leher sampai pinggang."""
    a, b = 29 - naik, 38
    d[a:b] = 0
    for y in range(a, b):
        k = min(2, y - a); x0, x1 = 15 - k, 22 + min(2, y - a)
        d[y, x0:x1] = (*kain, 255); d[y, x0:x0 + 2] = (*teduh, 255); d[y, x0 - 1] = d[y, x1] = (*garis, 255)
    d[b - 1, 13:24] = (*teduh, 255)


def bingkai(asal, kaki, naik, kain, teduh, garis, jauh, dekat):
    d = kaki.copy(); leher = d[:29 - naik].copy(); d[:38] = 0; d[:29 - naik] = leher
    d[38, :12] = 0; d[38, 26:] = 0                                              # sisa tangan lama
    # Lengan jauh di belakang badan, lengan dekat di depannya.
    badan(d, naik, kain, teduh, garis); depan = d.copy(); d[29 - naik:38] = 0
    if jauh: lengan(d, *jauh, kain, teduh, garis, True)
    m = depan[..., 3] > 0; d[m] = depan[m]; lengan(d, *dekat, kain, teduh, garis); return d


for nama, kain, teduh, garis in (("asep", (243, 222, 178), (222, 186, 146), (44, 28, 46)), ("asep-putih", (240, 233, 217), (212, 192, 170), (48, 42, 72))):
    p = GT / f"{nama}.png"; d = np.asarray(Image.open(p).convert("RGBA")).copy(); f = lambda k: d[:, k * 40:k * 40 + 40].copy()
    for biasa, takut in ((6, 23), (7, 24), (8, 25)):
        for k in (biasa, takut):
            if biasa == 6: b = bingkai(f(k), f(k), 0, kain, teduh, garis, ((20, 31), (26, 33.5), (28.6, 34.6)), ((17, 31.5), (11.5, 34), (9, 35.4)))
            elif biasa == 7: b = bingkai(f(k), f(k), 1, kain, teduh, garis, None, ((18, 30.5), (18, 35), (18.4, 37.8)))
            else: b = bingkai(f(k), f(k), 0, kain, teduh, garis, ((16, 31), (11, 33.8), (8.6, 35)), ((18.5, 31.5), (24, 34), (26.6, 35.2)))
            d[:, k * 40:k * 40 + 40] = b
    Image.fromarray(d).save(p, optimize=True)
