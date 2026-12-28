"""Bunyi alam Mahsyar, disusun sendiri tanpa sampel: musik terik, matahari mendekat, batu bening diputar, dan cahaya sampai.
Pakai: python tools/suara_mahsyar.py <folder>  -> mahsyar.wav, terik.wav, bening.wav, nyala.wav"""
import numpy as np
import suara_baats as B      # menulis ulang bunyi Ba'ats ke folder yang sama; alat bantunya dipakai di sini
from suara_baats import SR, derau, gema, hz, pan, tulis

rng = np.random.default_rng(29)
# Matahari mendekat: gemuruh rendah yang membesar bersama desis panas, lalu menggantung.
D = 4.6; t = np.arange(int(SR * D)) / SR; e = np.clip(t / 2.6, 0, 1) ** 2 * np.exp(-np.maximum(0, t - 2.7) * 1.5)
x = sum(np.sin(2 * np.pi * np.cumsum(hz(m + 5 * np.clip(t / 2.6, 0, 1))) / SR + i) * k for i, (m, k) in enumerate(((33, 1), (40, .7), (45.1, .5), (52, .35), (57.1, .25)))) * e + .5 * derau(len(t), 900, 5200) * e ** 1.5 + .8 * derau(len(t), 40, 140) * e
tulis(np.tanh(gema(x, 2, .4) * 1.1) * np.clip((D - t) / .8, 0, 1), "terik")
# Cermin diputar: denting kaca saja, tanpa gesekan.
def denting(m, lama, k=1):
    u = np.arange(int(lama * SR)) / SR; return k * sum(np.sin(2 * np.pi * hz(m) * r * u) * np.exp(-u * (3 + 2.6 * i)) / (i + 1) ** 1.2 for i, r in enumerate((1, 2.756, 5.404, 8.93)))
x = np.zeros(int(SR * 1.3)); d = denting(81, 1.1); x[:len(d)] += d; tulis(gema(x, 1, .3), "bening", .8)
# Cahaya sampai ke seberang: denting naik yang mekar jadi akor.
x = np.zeros(int(SR * 4.2))
for i, m in enumerate((69, 74, 76, 81, 86, 88)): d = denting(m, 2.6, .5 + .08 * i); a = int((.02 + .13 * i) * SR); x[a:a + len(d)] += d[:len(x) - a]
u = np.arange(len(x)) / SR
for m in (50, 57, 62, 66, 69): x += .22 * np.sin(2 * np.pi * hz(m) * u + m) * np.clip((u - .5) / .7, 0, 1) * np.exp(-np.maximum(0, u - 1.6) * 1.4)
tulis(gema(x, 2.4, .5) * np.clip((4.2 - u) / .7, 0, 1), "nyala", .85)

# Musik: panas dan luas. Dengung yang bergetar, petikan rendah yang berjalan pelan, nada tiup jarang, desis udara, dan langkah ribuan orang. Menyambung di ujungnya.
D = 64; T = SR * D; t = np.arange(T) / SR; W = t / D * 2 * np.pi; o = np.zeros((T, 2))
for m, k, p in ((38, .5, 0), (45, .32, -.4), (50, .2, .4), (51, .06, .7), (57, .08, -.7)):
    f = round(hz(m) * D) / D; o += pan(sum(np.sin(2 * np.pi * f * q * t + rng.uniform(0, 6)) / q ** 1.5 for q in range(1, 7)) * k * (.72 + .28 * np.sin(rng.integers(2, 6) * W + rng.uniform(0, 6))), p)
def taruh(n, mulai, p): o[(int(mulai * SR) + np.arange(len(n))) % T] += pan(n, p)
def petik(m, k): u = np.arange(int(2.4 * SR)) / SR; return k * sum(np.sin(2 * np.pi * hz(m) * q * np.sqrt(1 + 4e-4 * q * q) * u) * np.exp(-u * (1.5 + .8 * q)) / q for q in range(1, 9))
for bar in range(8):                                                                                            # pola delapan detik: re, la, mi-mol, re
    for i, (m, at) in enumerate(((50, 0), (57, 1.5), (62, 2), (63, 3), (62, 4), (57, 5.5), (55, 6), (57, 7))):
        if (bar * 3 + i * 5) % 7 != 0: taruh(petik(m + (0, 0, 0, 0, 5, 5, 0, 0)[bar], .34), bar * 8 + at, (-.45, .1, .45)[i % 3])
for i, (m, mulai, lama) in enumerate(((69, 6, 8), (70, 15, 5), (69, 20, 9), (74, 34, 7), (72, 41, 5), (69, 46, 10))):
    u = np.arange(int(lama * SR)) / SR; e = np.sin(np.pi * u / lama) ** 1.3; pf = 2 * np.pi * np.cumsum(hz(m + .1 * np.sin(2 * np.pi * 5 * u) * np.clip(u - 1, 0, 1) - .6 * np.exp(-u * 4))) / SR
    taruh((sum(np.sin(q * pf) / q ** 2.1 for q in (1, 2, 3, 4, 5)) + .05 * derau(len(u), 900, 3000)) * e * .24, mulai, (-.3, .35)[i % 2])
f = np.maximum(np.fft.rfftfreq(T, 1 / SR), 1); panas = np.fft.irfft(np.fft.rfft(rng.normal(size=T)) * np.exp(-((np.log2(f) - np.log2(2600)) / .8) ** 2), T); o += pan(panas / np.abs(panas).max() * (.16 + .1 * np.sin(3 * W)), -.2)
kaki = np.zeros(T)
for _ in range(2600): i = rng.integers(T); n = int(.08 * SR); u = np.arange(n) / SR; kaki[(i + np.arange(n)) % T] += np.sin(2 * np.pi * rng.uniform(75, 160) * u) * np.exp(-u * 50) * rng.uniform(.2, 1)
o += pan(kaki / np.abs(kaki).max() * .5, .1); o = np.stack([gema(o[:, c], 1.8, .4, True) for c in (0, 1)], 1); tulis(np.tanh(o / np.abs(o).max() * 1.4), "mahsyar")
