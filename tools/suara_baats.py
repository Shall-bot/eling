"""Bunyi alam Ba'ats, disusun sendiri tanpa sampel: tiupan sangkakala, tanah merekah, dan musik latarnya.
Pakai: python tools/suara_baats.py <folder>  -> sangkakala.wav, rekah.wav, baats.wav"""
import sys
import wave
import numpy as np

SR = 44100; rng = np.random.default_rng(17)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def tulis(x, nama, puncak=.9):
    x = x / np.abs(x).max() * puncak; x = x if x.ndim == 2 else x[:, None]
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as o:
        o.setnchannels(x.shape[1]); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x * 32767).astype("<i2").tobytes())


def derau(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(rng.normal(size=n)) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(s, n); return x / np.abs(x).max()


def gema(x, detik, basah, putar=False):
    n = int(detik * SR); ir = rng.normal(size=n) * np.exp(-np.arange(n) / SR * 6 / detik); ir /= np.sqrt((ir ** 2).sum()); N = len(x) + (0 if putar else n)
    return x + basah * np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]


# Sangkakala: satu tiupan panjang. Mulai rendah, naik ke nada penuh, makin terang saat makin keras, lalu gemanya memenuhi padang.
D = 12.5; t = np.arange(int(SR * D)) / SR; keras = np.clip(t / 1.5, 0, 1) ** 1.4 * np.where(t < 9, 1, np.exp(-(t - 9) * 2.2)); x = np.zeros_like(t)
for m, k in ((38, .8), (38.09, .6), (45, .6), (50, .9), (50.08, .7), (57.04, .55), (62, .35)):
    naik = -5 * np.exp(-t * 2.1); p = 2 * np.pi * np.cumsum(hz(m + naik + .05 * np.sin(2 * np.pi * 4.6 * t) * np.clip(t - 2, 0, 1))) / SR
    x += k * sum(np.sin(q * p) * keras ** (.35 * q) / q ** .82 for q in range(1, 13))
x = x * keras + 1.1 * derau(len(t), 300, 2400) * keras ** 2; x = np.tanh(x / np.abs(x).max() * 2.6)
x = gema(x, 3.2, .6) * np.clip((D - t) / 1.4, 0, 1); tulis(x, "sangkakala")

# Tanah merekah: gemuruh, lalu remah dan bongkah yang bergeser.
D = 3.4; t = np.arange(int(SR * D)) / SR; env = np.clip(t / .25, 0, 1) * np.exp(-np.maximum(0, t - .9) * 1.7)
x = 1.3 * derau(len(t), 35, 130) * env + .8 * derau(len(t), 180, 900) * env * np.interp(t, np.linspace(0, D, 120), rng.uniform(0, 1, 120) ** 3)
for _ in range(26):
    i = int(rng.uniform(.05, 2.1) * SR); n = int(rng.uniform(.03, .14) * SR); b = derau(n, 200, rng.uniform(900, 3200)) * np.exp(-np.arange(n) / n * 6); x[i:i + n] += b * rng.uniform(.25, .8)
tulis(np.tanh(gema(x, .9, .35) * 1.3), "rekah")

# Musik: fajar pucat. Dengung lapang, nada panjang yang jarang, angin, dan gemuruh langkah ribuan orang di kejauhan. Menyambung di ujungnya.
D = 64; T = SR * D; t = np.arange(T) / SR; W = t / D * 2 * np.pi; o = np.zeros((T, 2))
def pan(x, p): return x[:, None] * np.array((np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)))
def putar(n): return rng.integers(1, 4) * W + rng.uniform(0, 6)
for m, k, p in ((38, .5, 0), (45, .34, -.4), (50, .22, .4), (57, .10, -.6), (62, .07, .6)):
    f = round(hz(m) * D) / D; o += pan(sum(np.sin(2 * np.pi * f * q * t + rng.uniform(0, 6)) / q ** 1.6 for q in range(1, 7)) * k * (.7 + .3 * np.sin(putar(0))), p)
for i, (m, mulai, lama) in enumerate(((69, 4, 9), (72, 13, 8), (67, 22, 10), (64, 33, 9), (69, 42, 8), (65, 50, 11))):       # nada panjang seperti senar tipis
    u = np.arange(int(lama * SR)) / SR; e = np.sin(np.pi * np.clip(u / lama, 0, 1)) ** 1.6; pf = 2 * np.pi * np.cumsum(hz(m + .06 * np.sin(2 * np.pi * 4.8 * u))) / SR
    n = sum(np.sin(q * pf) / q ** 1.9 for q in range(1, 6)) * e * .30; o[(int(mulai * SR) + np.arange(len(u))) % T] += pan(n, (-.35, .35)[i % 2])
angin = np.fft.irfft(np.fft.rfft(rng.normal(size=T)) * np.exp(-((np.log2(np.maximum(np.fft.rfftfreq(T, 1 / SR), 1)) - np.log2(620)) / .9) ** 2), T); o += pan(angin / np.abs(angin).max() * (.34 + .2 * np.sin(2 * W + 1)), .2)
kaki = np.zeros(T)
for _ in range(1500):                                                                                                                       # langkah-langkah kecil
    i = rng.integers(T); n = int(.09 * SR); u = np.arange(n) / SR; kaki[(i + np.arange(n)) % T] += np.sin(2 * np.pi * rng.uniform(70, 150) * u) * np.exp(-u * 48) * rng.uniform(.2, 1)
o += pan(kaki / np.abs(kaki).max() * .55, 0); o = np.stack([gema(o[:, c], 2.4, .55, True) for c in (0, 1)], 1); tulis(np.tanh(o / np.abs(o).max() * 1.3), "baats")
