"""Bunyi jawaban salah di alam kubur: dentum berat, gesekan batu, dan nada sumbang yang merosot. Disusun sendiri tanpa sampel.
Pakai: python tools/efek_salah.py <folder>  -> salah.wav"""
import sys
import wave
import numpy as np

SR, D = 44100, 2.4
t = np.arange(int(SR * D)) / SR; rng = np.random.default_rng(3); f = np.fft.rfftfreq(len(t), 1 / SR)


def derau(lo, hi):
    s = np.fft.rfft(rng.normal(size=len(t))) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(s, len(t)); return x / np.abs(x).max()


fase = 2 * np.pi * (44 * t + 75 / 18 * (1 - np.exp(-t * 18)))
dentum = (np.sin(fase) + .5 * np.sin(2 * fase) + .25 * np.sin(3 * fase)) * np.exp(-t * 2.6) * np.minimum(1, t / .003)
hentak = derau(180, 1600) * np.exp(-t * 26)
# Batu liang bergeser: derau yang tersendat-sendat.
sendat = np.interp(t, np.linspace(0, D, 70), rng.uniform(.15, 1, 70))
batu = derau(220, 1100) * sendat * np.clip((t - .08) / .15, 0, 1) * np.exp(-t * 2.3)
sumbang = np.zeros_like(t)
for m, k in ((50, 1), (51, .9), (56, .7), (62.1, .35), (63, .3)):   # D, Es, As: tabrakan yang sama dengan musiknya
    g = 440 * 2 ** ((m - 69 - 1.6 * (t / D) ** .7) / 12); p = 2 * np.pi * np.cumsum(g) / SR
    sumbang += k * sum(np.sin(q * p) / q ** 1.3 for q in range(1, 7))
sumbang *= np.minimum(1, t / .02) * np.exp(-t * 1.9) / 6
x = dentum + .55 * hentak + .5 * batu + .75 * sumbang
n = int(1.2 * SR); ir = rng.normal(size=n) * np.exp(-np.arange(n) / SR * 4.5); ir /= np.sqrt((ir ** 2).sum())
gema = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n))[:len(x)]
x = np.tanh((x + .35 * gema) * 1.1) * np.clip((D - t) / .5, 0, 1); x *= .9 / np.abs(x).max()
with wave.open(f"{sys.argv[1]}/salah.wav", "wb") as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x * 32767).astype("<i2").tobytes())
