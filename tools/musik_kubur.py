"""Musik alam kubur, disusun sendiri dari nol (tanpa rekaman atau sampel orang lain).
Dengung rendah, akor minor yang bergerak pelan, denting lembut yang jarang, dan angin. Tanpa drum, vokal, atau kejutan.
Pakai: python tools/musik_kubur.py keluaran.wav"""
import sys
import wave
import numpy as np

SR, BIRAMA, N = 44100, 9.0, 8
T = int(SR * BIRAMA * N); rng = np.random.default_rng(7)
nada = lambda m: 440 * 2 ** ((m - 69) / 12)
kering, basah = np.zeros((T, 2)), np.zeros((T, 2))


def taruh(bus, x, mulai, pan):
    """Ekor suara yang melewati akhir lagu masuk lagi di awal, jadi putarannya menyambung."""
    i = (int(mulai * SR) + np.arange(len(x))) % T
    np.add.at(bus, (i, 0), x * np.cos((pan + 1) * np.pi / 4)); np.add.at(bus, (i, 1), x * np.sin((pan + 1) * np.pi / 4))


def bantalan(m, mulai, keras):
    lama = BIRAMA * 1.55; t = np.arange(int(lama * SR)) / SR
    env = np.sin(np.pi * np.clip(t / lama, 0, 1)) ** 1.4
    for geser, pan in ((-.055, -.7), (.0, 0), (.06, .7)):
        f = nada(m + geser); fase = 2 * np.pi * f * t + .5 * np.sin(2 * np.pi * .13 * t + rng.uniform(0, 6)) + rng.uniform(0, 6)
        x = sum(np.sin(k * fase) / k ** 2.3 for k in range(1, 7))
        taruh(basah, x * env * keras, mulai, pan); taruh(kering, x * env * keras * .45, mulai, pan)


def denting(m, mulai, keras, pan):
    t = np.arange(int(6.5 * SR)) / SR; f = nada(m)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, .75), (2.0, .28, 1.5), (3.01, .1, 2.6), (5.4, .035, 6)))
    x *= 1 - np.exp(-t * 90)
    taruh(basah, x * keras, mulai, pan); taruh(kering, x * keras * .3, mulai, pan)


# D minor: Dm(9) - Bb - Gm - Dm/A, lalu Bb - F - Gm - A(sus)
AKOR = [(38, 50, 57, 64, 65), (34, 50, 53, 58, 65), (31, 50, 55, 58, 62), (33, 50, 53, 57, 62),
        (34, 50, 53, 62, 65), (29, 48, 53, 57, 60), (31, 50, 55, 58, 65), (33, 50, 52, 57, 62)]
for i, (bas, *atas) in enumerate(AKOR):
    bantalan(bas, i * BIRAMA - 2, .13); bantalan(bas + 12, i * BIRAMA - 2, .09)
    for m in atas: bantalan(m, i * BIRAMA - 2 + rng.uniform(-.4, .4), .085)
# Denting jarang: (ketukan dalam birama, nada). Ada birama yang sengaja kosong.
LAGU = {0: [(2.2, 74), (5.0, 77)], 1: [(3.1, 74)], 2: [(1.6, 70), (4.6, 74), (6.9, 72)], 4: [(2.4, 77), (5.3, 74)], 5: [(3.0, 72), (6.2, 69)], 6: [(2.8, 70)], 7: [(4.4, 69)]}
for b, isi in LAGU.items():
    for d, m in isi: denting(m, b * BIRAMA + d, .17 * rng.uniform(.8, 1), rng.uniform(-.5, .5))

# Angin: derau yang disaring di sekitar 180-700 Hz, naik turun pelan. Dibuat di ranah frekuensi supaya menyambung.
f = np.fft.rfftfreq(T, 1 / SR); w = np.arange(T) / T * 2 * np.pi
for k in (0, 1):
    s = np.fft.rfft(rng.normal(size=T)); s *= np.exp(-((np.log2(np.maximum(f, 1)) - np.log2(330)) / .75) ** 2)
    a = np.fft.irfft(s, T); a /= np.abs(a).max()
    kering[:, k] += a * .055 * (.55 + .3 * np.sin(3 * w + k) + .15 * np.sin(7 * w + 2 * k))

# Gema ruang besar, 5 detik, makin redup di nada tinggi. Konvolusi melingkar.
n = int(5 * SR); t = np.arange(n) / SR
for k in (0, 1):
    ir = np.zeros(T)
    for lo, hi, d in ((60, 500, 1.1), (500, 2000, 1.7), (2000, 6000, 3.2)):
        s = np.fft.rfft(rng.normal(size=T)); s[(f < lo) | (f >= hi)] = 0; ir[:n] += np.fft.irfft(s, T)[:n] * np.exp(-t * d)
    ir[:n] *= 1 - np.exp(-t * 40); ir /= np.sqrt((ir ** 2).sum())
    kering[:, k] += .55 * np.fft.irfft(np.fft.rfft(basah[:, k]) * np.fft.rfft(ir), T)
s = np.fft.rfft(kering, axis=0); s *= (1 / (1 + (28 / np.maximum(f, 1)) ** 4) / (1 + (f / 5200) ** 4))[:, None]; mix = np.fft.irfft(s, T, axis=0)
# Napas pendek di sambungan, supaya jeda kecil dari MP3 tidak terdengar.
r = int(1.6 * SR); napas = np.ones(T); napas[:r] = np.sin(np.linspace(0, np.pi / 2, r)) ** 2; napas[-r:] = napas[:r][::-1]
mix = np.tanh(mix / np.abs(mix).max() * 1.25) * napas[:, None]; mix *= .82 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as o:
    o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype("<i2").tobytes())
