"""Lengan terangkat yang pendek, dipakai Asep dan orang-orang Ba'ats supaya bentuknya sama. Selalu di sisi kanan gambar; balik gambarnya untuk sisi kiri."""
import numpy as np

# Baris -> kolom awal dan akhir.
LENGAN = {34: (26, 29), 33: (26, 31), 32: (26, 33), 31: (27, 34), 30: (29, 35), 29: (31, 35), 28: (32, 35), 27: (32, 35)}
TANGAN = {25: (32, 35), 24: (32, 36), 23: (32, 36), 22: (32, 35), 21: (33, 35)}


def tepi(d, garis, x0, x1, y0, y1):
    """Garis tepi di piksel kosong yang menempel pada gambar, hanya di dalam kotak."""
    isi = d[..., 3] > 0
    warna = isi & (d[..., :3].astype(int).sum(-1) >= 260)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if not isi[y, x] and any(0 <= y + b < 50 and 0 <= x + a < 40 and warna[y + b, x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                d[y, x] = (*garis, 255)


def angkat(d, kain, teduh, garis, kulit, kulit2):
    """Lengan kanan yang turun dilepas, lalu yang terangkat dipasang."""
    d = d.copy()
    d[29:44, 28:] = 0
    for y, (a, b) in LENGAN.items():
        d[y, a:b + 1] = (*kain, 255); d[y, b] = (*teduh, 255)
    d[34, 26:30] = (*teduh, 255)
    d[26, 32:36] = (*garis, 255)                       # ujung lengan baju
    for y, (a, b) in TANGAN.items():
        d[y, a:b + 1] = (*kulit, 255); d[y, b] = (*kulit2, 255)
    d[25, 32:36] = (*kulit2, 255)
    d[23, 32] = (*kulit2, 255)                         # ibu jari
    tepi(d, garis, 26, 38, 19, 44)
    return d
