"""Orang bicara lirih tanpa kata yang bisa dikenali, disusun sendiri: getaran pita suara yang disaring seperti rongga mulut.
Hampir tanpa desis, supaya tidak terdengar seperti gesekan."""
import math
import numpy as np

SR = 44100; R = 22050
# Tiga puncak resonansi tiap vokal: a, i, u, e, o, dan sengau (m/n/ng).
VOKAL = {"a": (720, 1240, 2500), "i": (310, 2150, 2850), "u": (350, 820, 2350), "e": (470, 1820, 2550), "o": (490, 930, 2450)}
SENGAU = (260, 1050, 2200)

def bicara(lama, nada, benih):
    """Kalimat berisi suku kata pendek dengan lagu bicara: naik sedikit di awal, turun di akhir, dan jeda antarfrasa."""
    g = np.random.default_rng(benih); n = int(lama * R); f = np.zeros((n, 3)); f[:] = VOKAL["a"]; keras = np.zeros(n); f0 = np.full(n, float(nada))
    a, frasa, awal = .12, int(g.integers(4, 7)), .12
    while a < lama - .45:
        d = g.uniform(.13, .22); v = np.array(VOKAL[g.choice(list(VOKAL), p=(.34, .18, .18, .18, .12))]) * g.uniform(.95, 1.05); i, j = int(a * R), int((a + d) * R); m = j - i
        k = int(m * g.uniform(.22, .36)); x = np.clip(np.arange(m) / max(1, k), 0, 1); x = x * x * (3 - 2 * x)
        f[i:j] = np.array(SENGAU) * (1 - x)[:, None] + v * x[:, None]; f[j:] = v      # konsonannya dari mulut menutup, bukan dari desis
        keras[i:j] = (.18 + .82 * x) * np.clip((m - np.arange(m)) / (.045 * R), .22, 1) * g.uniform(.7, 1)
        f0[i:j] = nada * (1.09 - .1 * (a - awal)) * g.uniform(.95, 1.07); a += d; frasa -= 1
        if frasa <= 0: a += g.uniform(.2, .36); frasa = int(g.integers(4, 7)); awal = a
    halus = lambda q, s: np.convolve(np.pad(q, int(s * R), "edge"), np.hanning(2 * int(s * R) + 1) / np.hanning(2 * int(s * R) + 1).sum(), "valid")
    f = np.stack([halus(f[:, c], .022) for c in range(3)], 1); keras = halus(keras, .012); u = np.arange(n) / R
    f0 = halus(f0, .05) * (1 + .012 * np.sin(2 * np.pi * 4.7 * u) + .008 * halus(g.normal(size=n), .02) * 20)
    fase = np.cumsum(f0) / R % 1; buka = .62                                         # bukaan pita suara yang lembut
    s = np.where(fase < .42, .5 - .5 * np.cos(np.pi * fase / .42), np.where(fase < buka, np.cos(np.pi / 2 * (fase - .42) / (buka - .42)), 0)); # menutup lebih cepat daripada membuka, jadi vokalnya jelas
    s = np.diff(s, prepend=0) * 8 + .012 * g.normal(size=n) * s
    o = np.zeros(n)
    for c, (lebar, k) in enumerate(((90, 1), (120, 1.5), (190, 1.1))):
        r = math.exp(-math.pi * lebar / R); b1 = 2 * r * np.cos(2 * np.pi * f[:, c] / R); y1 = y2 = 0.0; h = [0.0] * n; q = s * (1 - r)
        for t in range(n): y = q[t] + b1[t] * y1 - r * r * y2; h[t] = y; y2, y1 = y1, y
        o += k * np.array(h)
    X = np.fft.rfft(o * keras); w = np.fft.rfftfreq(n, 1 / R); o = np.fft.irfft(X / (1 + (w / 3200) ** 8) * (1 - np.exp(-(w / 110) ** 2)), n)
    o = np.interp(np.arange(int(lama * SR)) / SR, u, o); return o / np.abs(o).max()
