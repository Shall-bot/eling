"""Bunyi alam Mizan, disusun sendiri tanpa sampel dan tanpa desis: dengung yang hampir hening, amal ditaruh, dan timbangan yang miring.
Pakai: python tools/suara_mizan.py <folder>  -> mizan.wav, taruh.wav, miring.wav"""
import sys, wave
import numpy as np
SR = 44100; rng = np.random.default_rng(77); hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def tulis(x, nama, puncak):
    x = np.asarray(x, float); x = x / np.abs(x).max() * puncak; x = x[:, None] if x.ndim == 1 else x
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as f: f.setnchannels(x.shape[1]); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype("<i2").tobytes())

def gema(x, putar=False):
    """Pantulan aula besar dari beberapa gaung berjeda, tanpa derau."""
    n = len(x); o = np.concatenate([x, np.zeros(0 if putar else int(2.4 * SR))]); y = o.copy()
    for d, k in ((.071, .38), (.113, .33), (.167, .28), (.241, .23), (.353, .18), (.52, .13), (.79, .08)):
        j = int(d * SR); y += k * (np.roll(o, j) if putar else np.concatenate([np.zeros(j), o[:-j]]))
    return y

def logam(m, k, lama=4.5, redam=.9):
    u = np.arange(int(lama * SR)) / SR
    return k * sum(np.sin(2 * np.pi * hz(m) * r * u + i) * np.exp(-u * (redam + .7 * i)) / (i + 1.2) for i, r in enumerate((1, 1.51, 2.02, 2.74, 3.9))) * np.clip(u / .006, 0, 1) * np.clip((lama - u) / .3, 0, 1)

# Amal ditaruh di piringan perunggu.
tulis(gema(logam(50, .8, 2.6, 1.7) + logam(57, .3, 2.6, 2.4)), "taruh", .7)
# Timbangan berat mulai miring: nada rendah yang merosot perlahan, lalu berhenti dengan satu dentang.
u = np.arange(int(5 * SR)) / SR; f = 62 - 16 * np.clip(u / 4.2, 0, 1) ** 1.4
x = sum(np.sin(2 * np.pi * np.cumsum(f * q) / SR) / q ** 1.6 for q in range(1, 6)) * np.clip(u / .6, 0, 1) * np.clip((4.9 - u) / .7, 0, 1) * (.8 + .2 * np.sin(2 * np.pi * 1.7 * u))
d = logam(38, 1.7, 4, 1); x = np.concatenate([x, np.zeros(3 * SR)]); x[int(4.4 * SR):int(4.4 * SR) + len(d)] += d[:len(x) - int(4.4 * SR)]
tulis(gema(x), "miring", .85)

# Musik: satu kuint rendah yang naik turun pelan dan dentang jauh yang jarang. Menyambung di ujungnya.
D = 56; T = SR * D; t = np.arange(T) / SR; W = t / D * 2 * np.pi; o = np.zeros((T, 2))
for m, k, p in ((38, .5, 0), (45, .3, -.4), (50, .16, .4), (57, .07, -.6), (62, .035, .6)):
    f = round(hz(m) * D) / D; s = sum(np.sin(2 * np.pi * f * q * t + rng.uniform(0, 6)) / q ** 1.9 for q in range(1, 6)) * k * (.55 + .45 * np.sin(rng.integers(1, 4) * W + rng.uniform(0, 6)))
    o += np.stack([s * (1 - p) / 2, s * (1 + p) / 2], 1)
for m, a, p in ((62, 6, -.4), (57, 20, .5), (65, 33, -.2), (57, 47, .3)):
    n = logam(m, .3, 6, .6); i = (int(a * SR) + np.arange(len(n))) % T; o[i] += np.stack([n * (1 - p) / 2, n * (1 + p) / 2], 1)
tulis(np.stack([gema(o[:, c], True) for c in (0, 1)], 1), "mizan", .8)
