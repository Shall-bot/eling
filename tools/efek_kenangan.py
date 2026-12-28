"""Bunyi untuk kenangan: peti digeser, peti jatuh ke air, dan hujan yang berulang tanpa sambungan. Disusun sendiri tanpa sampel.
Pakai: python tools/efek_kenangan.py <folder>  -> geser.wav, cebur.wav, hujan.wav"""
import sys
import wave
import numpy as np

SR = 44100; rng = np.random.default_rng(11)


def simpan(nama, x, puncak=.85):
    x = x / np.abs(x).max() * puncak
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x * 32767).astype("<i2").tobytes())


def derau(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(rng.normal(size=n)) / np.sqrt((1 + (lo / np.maximum(f, 1)) ** 6) * (1 + (f / hi) ** 6)); x = np.fft.irfft(s, n); return x / x.std()


n = int(.42 * SR); t = np.arange(n) / SR
sendat = np.interp(t, np.linspace(0, .42, 26), rng.uniform(.3, 1, 26))
simpan("geser", derau(n, 160, 900) * sendat * np.minimum(1, t / .03) * np.clip((.42 - t) / .14, 0, 1) + 1.2 * np.sin(2 * np.pi * 92 * t) * np.exp(-t * 22))
n = int(1.1 * SR); t = np.arange(n) / SR
x = derau(n, 300, 3200) * np.exp(-t * 6) * np.minimum(1, t / .01) + 2.2 * np.sin(2 * np.pi * (70 * t + 4 * np.exp(-t * 14))) * np.exp(-t * 11)
for _ in range(14):
    m, f = rng.uniform(.12, .8), rng.uniform(420, 1100); u = np.clip(t - m, 0, None); x += .5 * np.sin(2 * np.pi * (f * u + f * 3 * u ** 2)) * np.exp(-u * 40) * (u > 0)
simpan("cebur", x)
# Derau dari spektrum acak selalu tersambung mulus di ujungnya; butir hujan dipasang melingkar.
n = 14 * SR; x = derau(n, 500, 5200) * .8 + derau(n, 90, 420) * .5
for _ in range(2600):
    m, d = rng.integers(n), rng.integers(200, 700); k = np.arange(d) / SR; f = rng.uniform(1500, 5200)
    x[(m + np.arange(d)) % n] += rng.uniform(.4, 1.8) * np.sin(2 * np.pi * f * k) * np.exp(-k * 320)
simpan("hujan", np.tanh(x / 4), .5)
