"""Bunyi saat sosok amal mendapat wujudnya, selaras dengan perubahannya di layar (2,4 detik). Disusun sendiri tanpa sampel.
Pakai: python tools/efek_amal.py <folder>  -> rapi.wav, kumal.wav"""
import sys
import wave
import numpy as np

SR, D, JADI = 44100, 4.6, 2.4          # JADI = saat wujudnya tuntas
t = np.arange(int(SR * D)) / SR; rng = np.random.default_rng(11); f = np.fft.rfftfreq(len(t), 1 / SR)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def derau(lo, hi):
    s = np.fft.rfft(rng.normal(size=len(t))) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(s, len(t)); return x / np.abs(x).max()


def denting(mulai, m, k, redam=2.2):
    u = np.maximum(0, t - mulai); a = np.minimum(1, u / .004) * np.exp(-u * redam) * (t >= mulai)
    return k * a * sum(b * np.sin(2 * np.pi * hz(m) * r * u) * np.exp(-u * r * .8) for r, b in ((1, 1), (2, .45), (3, .16), (4.16, .1)))


def gema(x, detik, basah):
    n = int(detik * SR); ir = rng.normal(size=n) * np.exp(-np.arange(n) / SR * 6 / detik); ir /= np.sqrt((ir ** 2).sum())
    return x + basah * np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n))[:len(x)]


def simpan(x, nama):
    x = np.tanh(x / np.abs(x).max() * 1.4) * np.clip((D - t) / .9, 0, 1); x *= .9 / np.abs(x).max()
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as o:
        o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x * 32767).astype("<i2").tobytes())


# Rapi: butiran denting naik makin rapat, dasar hangat mengembang, lalu mekar jadi akor terang saat wujudnya tuntas.
naik = np.clip(t / JADI, 0, 1) ** 1.6 * np.where(t < JADI, 1, np.exp(-(t - JADI) * 1.1))
x = .5 * naik * sum(np.sin(2 * np.pi * hz(m) * t + np.sin(2 * np.pi * 4.5 * t) * .05) / (i + 1.6) for i, m in enumerate((50, 57, 62, 66, 69)))
x += .16 * naik * derau(2500, 8000)
for i, m in enumerate((62, 66, 69, 74, 69, 74, 78, 81, 78, 81, 86, 90)): x += denting(JADI * (i / 12) ** .8, m, .16 + .018 * i, 3)
for i, m in enumerate((62, 69, 74, 78, 81, 86)): x += denting(JADI + i * .035, m, .5 / (1 + i * .12), 1.4)
simpan(gema(x, 1.6, .5), "rapi")

# Kumal: kebalikannya. Nada merosot dan sumbang, remah tanah berjatuhan, lalu dentum tumpul saat wujudnya tuntas.
turun = np.clip(t / .5, 0, 1) * np.where(t < JADI, .45 + .55 * t / JADI, np.exp(-(t - JADI) * 1.5)); x = np.zeros_like(t)
for m, k in ((57, 1), (58, .8), (63, .7), (45, .9)):
    p = 2 * np.pi * np.cumsum(hz(m - 5 * np.clip(t / JADI, 0, 1.2) ** 1.4)) / SR
    x += k * sum(np.sin(q * p) / q ** 1.25 for q in range(1, 8))
x *= turun * .16
remah = np.interp(t, np.linspace(0, D, 190), rng.uniform(0, 1, 190) ** 4); x += .9 * derau(300, 2200) * remah * np.clip(t / JADI, 0, 1) * np.where(t < JADI, 1, np.exp(-(t - JADI) * 2.5))
x += .3 * derau(500, 1500) * turun * (.6 + .4 * np.sin(2 * np.pi * .8 * t))                       # desah
u = np.maximum(0, t - JADI); p = 2 * np.pi * (52 * u + 5 * (1 - np.exp(-u * 16)))
x += 1.1 * (np.sin(p) + .55 * np.sin(2 * p) + .3 * np.sin(3 * p)) * np.exp(-u * 3) * np.minimum(1, u / .004)
simpan(gema(x, 1.3, .4), "kumal")
