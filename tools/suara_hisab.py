"""Bunyi alam Hisab, disusun sendiri tanpa sampel: dengung sunyi yang agak seram, lembar kitab, bisikan, dan mulut terkunci.
Pakai: python tools/suara_hisab.py <folder>  -> hisab.wav, lembar.wav, bisik.wav, bisu.wav"""
import numpy as np
from bicara import bicara
import suara_baats as B      # alat bantunya dipakai di sini
from suara_baats import SR, derau, gema, hz, pan, tulis

rng = np.random.default_rng(41)
def bisikan(lama):
    """Bisikan tanpa kata: derau berformant yang terputus-putus seperti suku kata."""
    n = int(lama * SR); u = np.arange(n) / SR; e = np.zeros(n); a = .05
    while a < lama - .25: d = rng.uniform(.07, .17); e += np.exp(-((u - a) / (d * .45)) ** 2) * rng.uniform(.4, 1); a += d + rng.uniform(.02, .1)
    return (derau(n, 1500, 2600) + .8 * derau(n, 3200, 5200) + .35 * derau(n, 600, 900)) * e * np.sin(np.pi * u / lama) ** .6
# Lembar besar dibalik.
u = np.arange(int(.9 * SR)) / SR; e = np.exp(-((u - .16) / .09) ** 2) * .6 + np.exp(-((u - .4) / .07) ** 2) + np.exp(-((u - .5) / .02) ** 2) * .8
tulis(gema(derau(len(u), 700, 6500) * e * (.6 + .4 * np.abs(np.sin(2 * np.pi * 31 * u))), 1.2, .3), "lembar", .8)
x = bisikan(2.4); y = np.roll(bisikan(2.4), 3000); tulis(gema(x * .8 + y * .5, 2.2, .5), "bisik", .7)
# Mulut terkunci: hentakan batu berat, lalu hening.
u = np.arange(int(1.3 * SR)) / SR; f = 2 * np.pi * np.cumsum(46 + 70 * np.exp(-u * 26)) / SR
tulis(np.tanh(gema(np.sin(f) * np.exp(-u * 6) * 1.6 + derau(len(u), 200, 1800) * np.exp(-u * 40) * .9, 1.6, .35)), "bisu", .9)

# Musik: dengung rendah yang nyaris sumbang, denting jauh yang jarang, orang bicara lirih di kejauhan, dan detak pelan. Menyambung di ujungnya.
D = 64; T = SR * D; t = np.arange(T) / SR; W = t / D * 2 * np.pi; o = np.zeros((T, 2))
for m, k, p in ((33, .6, 0), (33.18, .4, -.3), (40, .26, .4), (45, .2, -.5), (46.05, .1, .5), (52, .07, .7), (57.1, .045, -.7)):
    f = round(hz(m) * D) / D; o += pan(sum(np.sin(2 * np.pi * f * q * t + rng.uniform(0, 6)) / q ** 1.4 for q in range(1, 8)) * k * (.62 + .38 * np.sin(rng.integers(1, 5) * W + rng.uniform(0, 6))), p)
def taruh(n, mulai, p): o[(int(mulai * SR) + np.arange(len(n))) % T] += pan(n, p)
def lonceng(m, k): u = np.arange(int(6 * SR)) / SR; return k * sum(np.sin(2 * np.pi * hz(m) * r * u + i) * np.exp(-u * (.7 + .55 * i)) / (i + 1) for i, r in enumerate((1, 2.02, 2.76, 4.1, 5.43))) * np.clip(u / .012, 0, 1)
for m, a, p in ((57, 5, -.4), (58, 13, .5), (52, 21.5, -.2), (64, 30, .6), (57, 37, -.6), (63, 45.5, .3), (51, 54, 0)): taruh(lonceng(m, .34), a, p)
for a, p, l, f, b in ((40, .6, 4.2, 112, 21),): taruh(bicara(l, f, b) * np.sin(np.pi * np.arange(int(l * SR)) / (l * SR)) ** .5 * .42, a, p)
for i in range(16):
    for k, j in ((1, 0), (.6, .34)): u = np.arange(int(.4 * SR)) / SR; taruh(np.sin(2 * np.pi * np.cumsum(44 + 34 * np.exp(-u * 30)) / SR) * np.exp(-u * 13) * .5 * k, i * 4 + j, 0)
o = np.stack([gema(o[:, c], 2.6, .45, True) for c in (0, 1)], 1); tulis(np.tanh(o / np.abs(o).max() * 1.3), "hisab")
