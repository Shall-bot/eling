"""Bunyi Shirath dan rumah sakit, disusun sendiri tanpa sampel dan tanpa desis.
Pakai: python tools/suara_shirath.py <folder>  -> shirath.wav, pulang.wav, jatuh.wav, api.wav, bip.wav"""
import sys, wave
import numpy as np
SR = 44100; rng = np.random.default_rng(91); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def tulis(x, nama, puncak):
    x = np.asarray(x, float); x = x / np.abs(x).max() * puncak; x = x[:, None] if x.ndim == 1 else x
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as f: f.setnchannels(x.shape[1]); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype("<i2").tobytes())
def gema(x, putar=False):
    o = np.concatenate([x, np.zeros(0 if putar else int(2 * SR))]); y = o.copy()
    for d, k in ((.083, .32), (.137, .27), (.211, .22), (.331, .16), (.51, .1)):
        j = int(d * SR); y += k * (np.roll(o, j) if putar else np.concatenate([np.zeros(j), o[:-j]]))
    return y
def pudar(u, lama, a, b): return np.clip(u / a, 0, 1) * np.clip((lama - u) / b, 0, 1)
def petik(m, k, lama=3.5):
    u = np.arange(int(lama * SR)) / SR; return k * sum(np.sin(2 * np.pi * hz(m) * q * u) * np.exp(-u * (1.1 + .8 * q)) / q ** 1.7 for q in (1, 2, 3, 4)) * pudar(u, lama, .012, .4)
def alas(D, nada):
    T = SR * D; t = np.arange(T) / SR; W = t / D * 2 * np.pi; o = np.zeros((T, 2))
    for m, k, p in nada:
        f = round(hz(m) * D) / D; x = sum(np.sin(2 * np.pi * f * q * t + rng.uniform(0, 6)) / q ** 2 for q in range(1, 5)) * k * (.6 + .4 * np.sin(rng.integers(2, 6) * W + rng.uniform(0, 6))); o += np.stack([x * (1 - p) / 2, x * (1 + p) / 2], 1)
    return o
def isi(o, x, a, p): i = (int(a * SR) + np.arange(len(x))) % len(o); o[i] += np.stack([x * (1 - p) / 2, x * (1 + p) / 2], 1)
def tuntas(o): return np.stack([gema(o[:, c], True) for c in (0, 1)], 1)

# Shirath: paduan suara "uu" yang tegang di nada tengah, petikan berulang seperti langkah, dan tabuhan pelan. Nadanya cukup tinggi supaya terdengar di speaker HP.
def suara(m, lama, k):
    """Suara "uu" bersama: beberapa penyanyi yang sedikit berbeda nadanya, tanpa desis."""
    u = np.arange(int(lama * SR)) / SR; o = np.zeros(len(u))
    for d in (-.11, -.04, .05, .12):
        f = hz(m + d); fase = 2 * np.pi * f * u + 1.6 * np.sin(2 * np.pi * (4.6 + d * 4) * u + d * 30) * np.clip(u / 1.5, 0, 1) * .5 + d * 40
        o += sum(np.sin(q * fase) * (1 / (1 + ((q * f - 420) / 210) ** 2) + .55 / (1 + ((q * f - 860) / 260) ** 2) + .05) for q in range(1, 9))
    return k * o * pudar(u, lama, 1.3, 1.6)
o = alas(48, ((38, .3, 0), (45, .22, -.4), (50, .16, .4)))
u = np.arange(int(1.2 * SR)) / SR; tabuh = np.sin(2 * np.pi * (72 * u + 7 * (1 - np.exp(-u * 20)))) * np.exp(-u * 5) + .5 * np.sin(2 * np.pi * 210 * u) * np.exp(-u * 13) + .25 * np.sin(2 * np.pi * 340 * u) * np.exp(-u * 20); tabuh *= pudar(u, 1.2, .006, .2)
AKOR = ((50, 57, 62, 65), (46, 58, 62, 65), (43, 58, 62, 67), (45, 57, 61, 64)) * 2
for b, akor in enumerate(AKOR):
    for m, p in zip(akor[1:], (-.5, .1, .5)): isi(o, suara(m, 7.2, .085), b * 6, p)
    for n in range(12): m = (akor[1], akor[3], akor[2], akor[3])[n % 4] + 12; isi(o, petik(m, .3 if n % 4 == 0 else .19, 1.6), b * 6 + n * .5, (-.3, .3)[n % 2])
    for a, v in ((0, .75), (1.5, .4), (3, .65), (5.25, .35)): isi(o, tabuh * v, b * 6 + a, 0)
for m, a in ((74, 13), (77, 15), (76, 19), (73, 21), (74, 37), (81, 39), (77, 43), (76, 45)): isi(o, suara(m, 3.6, .05), a, .2)
tulis(tuntas(o), "shirath", .8)
# Pulang: hangat dan pelan, untuk rumah sakit dan penutup.
o = alas(48, ((41, .2, 0), (48, .18, -.4), (53, .12, .4), (57, .08, -.5)))
for bar, akor in enumerate(((53, 60, 65, 69), (50, 57, 65, 69), (58, 62, 65, 70), (48, 60, 64, 67)) * 2):
    for j, m in enumerate((akor[0], akor[1], akor[2], akor[3], akor[2], akor[1])): isi(o, petik(m, .34 if j else .42), bar * 6 + j, (-.4, .4, -.2, .3, .2, -.3)[j])
for m, a in ((72, 3), (69, 9), (74, 15), (72, 21), (77, 27), (76, 30), (74, 39), (72, 45)): isi(o, petik(m, .24, 4.5), a + .5, .15)
tulis(tuntas(o), "pulang", .8)
# Kuda: derap tiga ketuk yang lembut.
x = np.zeros(int(1.7 * SR)); u = np.arange(int(.16 * SR)) / SR
for k in range(4):
    for j, (g, v) in enumerate(((150, .7), (120, .8), (96, 1))): i = int((k * .38 + j * .095) * SR); x[i:i + len(u)] += v * np.sin(2 * np.pi * g * u * (1 - u)) * np.exp(-u * 32) * pudar(u, .16, .004, .04)
tulis(gema(x), "kuda", .7)
# Jatuh: nada yang merosot. Api: gemuruh rendah bergelombang. Bip: monitor jantung yang lembut.
u = np.arange(int(1.9 * SR)) / SR; f = 420 * np.exp(-u * 1.35); tulis(gema(sum(np.sin(2 * np.pi * np.cumsum(f * q) / SR) / q ** 1.8 for q in (1, 2, 3)) * pudar(u, 1.9, .05, .6)), "jatuh", .7)
u = np.arange(int(6 * SR)) / SR; x = sum(np.sin(2 * np.pi * g * u + 2.2 * np.sin(2 * np.pi * w * u + i) + i) * (.6 + .4 * np.sin(2 * np.pi * (w * .7) * u + 2 * i)) for i, (g, w) in enumerate(((48, 1.3), (63, 2.1), (81, 3.2), (104, 4.3), (139, 5.1)))); tulis(x * pudar(u, 6, .5, 1.8), "api", .85)
u = np.arange(int(.22 * SR)) / SR; tulis(np.sin(2 * np.pi * 740 * u) * pudar(u, .22, .015, .12), "bip", .5)
