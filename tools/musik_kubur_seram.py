"""Musik alam kubur yang mencekam, disusun sendiri dari nol (tanpa rekaman atau sampel orang lain).
Dengung sumbang yang berdenyut, gesekan senar tinggi yang membesar pelan, dentum tanah di kejauhan, napas angin, dan
denting fals yang jarang. Tanpa vokal, lonceng, atau kejutan mendadak.
Pakai: python tools/musik_kubur_seram.py keluaran.wav"""
import sys
import wave
import numpy as np

SR, D = 44100, 80                                  # 80 detik
T = SR * D; rng = np.random.default_rng(13)
nada = lambda m: 440 * 2 ** ((m - 69) / 12)
F = np.fft.rfftfreq(T, 1 / SR); W = np.arange(T) / T * 2 * np.pi
kering, basah = np.zeros((T, 2)), np.zeros((T, 2))
waktu = lambda d: np.arange(int(d * SR)) / SR


def taruh(x, mulai, pan, k, b):
    i = (int(mulai * SR) + np.arange(len(x))) % T
    for c, g in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))):
        kering[i, c] += x * g * k; basah[i, c] += x * g * b


def derau(tengah, lebar):
    """Derau tersaring yang menyambung di ujungnya."""
    s = np.fft.rfft(rng.normal(size=T)) * np.exp(-((np.log2(np.maximum(F, 1)) - np.log2(tengah)) / lebar) ** 2)
    x = np.fft.irfft(s, T); return x / np.abs(x).max()


# Dengung: D, Es, dan As bertabrakan. Frekuensinya dibulatkan ke kelipatan 1/D supaya putarannya menyambung.
for m, keras, pan in ((38, .30, 0), (38.22, .22, -.5), (39.1, .15, .5), (44, .12, -.3), (50.12, .10, .6), (51, .085, -.6)):
    f = round(nada(m) * D) / D; t = np.arange(T) / SR
    x = sum(np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6)) / k ** 1.25 for k in range(1, 10))
    n = rng.integers(2, 6); taruh(x * keras * (.62 + .38 * np.sin(n * W + rng.uniform(0, 6))), 0, pan, .55, .35)


def gesek(akor, mulai, lama, keras):
    """Senar tinggi saling bersinggungan setengah nada, bergetar gelisah, membesar pelan lalu lenyap."""
    t = waktu(lama); u = t / lama; env = u ** 2.2 * np.clip((1 - u) / .16, 0, 1) ** 1.2 * 1.3
    for m in akor:
        for q in range(3):
            getar = .10 * np.sin(2 * np.pi * rng.uniform(5.2, 7.4) * t + rng.uniform(0, 6)) + .25 * (u - .5) + rng.uniform(-.13, .13)
            fase = 2 * np.pi * np.cumsum(nada(m + getar)) / SR
            x = sum(np.sin(k * fase) / k ** 1.1 for k in range(1, 7)) * (.75 + .25 * np.sin(2 * np.pi * 11 * t + q * 2))
            taruh(x * env * keras, mulai, rng.uniform(-.9, .9), .35, .75)


gesek((74, 75, 80), 3, 13, .030); gesek((69, 70, 75, 76), 22, 15, .030); gesek((77, 78, 83), 43, 12, .024); gesek((68, 69, 74, 75, 81), 59, 16, .029)


def dentum(mulai, keras):
    t = waktu(2.6); x = np.sin(2 * np.pi * (43 * t + 2.2 * (1 - np.exp(-t * 14)))) * np.exp(-t * 2.6) * np.minimum(1, t / .012)
    r = np.cumsum(rng.normal(size=len(t))); r = np.diff(r, prepend=0) * np.exp(-t * 16)
    r = np.convolve(r, np.ones(60) / 60, 'same'); taruh(x * keras + r * keras * .9, mulai, rng.uniform(-.3, .3), .8, .6)


for m, k in ((1.5, .75), (2.3, .5), (18.5, .8), (19.3, .5), (38.5, .8), (39.3, .55), (40.6, .4), (56.5, .8), (57.3, .5), (76.2, .6)): dentum(m, k)


def denting(m, mulai, keras, pan):
    t = waktu(6); f = nada(m); turun = 1 - .012 * (1 - np.exp(-t * .9))   # nadanya melorot sedikit, jadi terasa fals
    x = sum(a * np.sin(2 * np.pi * f * r * t * turun) * np.exp(-t * d) for r, a, d in ((1, 1, .9), (2.02, .35, 1.7), (3.07, .16, 2.8), (5.43, .07, 6)))
    taruh(x * (1 - np.exp(-t * 120)) * keras, mulai, pan, .2, .9)


for m, mulai, pan in ((86, 9.0, -.6), (80, 11.2, .5), (87, 28.4, .6), (81, 31.0, -.4), (86, 33.4, .1), (80, 48.6, -.6), (75, 51.4, .6), (87, 67.0, .3), (86, 68.6, -.3), (80, 72.0, .5)): denting(m, mulai, .10, pan)

# Napas angin: dua pita yang bergeser, ditarik dan dihembuskan pelan, berpindah kiri dan kanan.
for tengah, lebar, n, keras in ((420, .35, 9, .20), (980, .22, 7, .11), (2300, .30, 5, .035)):
    hembus = np.clip(np.sin(n * W + rng.uniform(0, 6)), 0, 1) ** 1.8; p = .7 * np.sin(3 * W + n)
    x = derau(tengah, lebar) * hembus * keras
    for c, g in enumerate((np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4))): kering[:, c] += x * g * .8; basah[:, c] += x * g * .5

n = 6 * SR; t = np.arange(n) / SR
for c in (0, 1):                                   # gema liang yang dalam, konvolusi melingkar
    ir = np.zeros(T)
    for lo, hi, d in ((50, 450, .85), (450, 1800, 1.25), (1800, 6000, 2.6)):
        s = np.fft.rfft(rng.normal(size=T)); s[(F < lo) | (F >= hi)] = 0; ir[:n] += np.fft.irfft(s, T)[:n] * np.exp(-t * d)
    ir[:n] *= 1 - np.exp(-t * 30); ir /= np.sqrt((ir ** 2).sum())
    kering[:, c] += .75 * np.fft.irfft(np.fft.rfft(basah[:, c]) * np.fft.rfft(ir), T)
s = np.fft.rfft(kering, axis=0); s *= (1 / (1 + (30 / np.maximum(F, 1)) ** 4) / (1 + (F / 6500) ** 4))[:, None]; mix = np.fft.irfft(s, T, axis=0)
r = int(1.3 * SR); tepi = np.ones(T); tepi[:r] = np.sin(np.linspace(0, np.pi / 2, r)) ** 2; tepi[-r:] = tepi[:r][::-1]   # napas pendek, supaya sambungannya halus
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * .95) * tepi[:, None]; mix *= .82 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as o:
    o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype("<i2").tobytes())
