"""Musik menu, disusun sendiri dari nol (tanpa rekaman atau sampel orang lain).
Petikan senar lembut, melodi tiup yang jarang, bantalan hangat, dan jangkrik malam.
Pakai: python tools/musik_menu.py keluaran.wav"""
import sys
import wave
import numpy as np

SR, KETUK, N = 44100, 60 / 66, 16                 # 66 ketukan per menit, 16 birama 4/4
BIRAMA = 4 * KETUK; T = int(SR * BIRAMA * N); rng = np.random.default_rng(11)
nada = lambda m: 440 * 2 ** ((m - 69) / 12)
kering, basah = np.zeros((T, 2)), np.zeros((T, 2))


def taruh(x, mulai, pan, ke_kering, ke_basah):
    """Ekor suara yang melewati akhir lagu masuk lagi di awal, jadi putarannya menyambung."""
    i = (int(mulai * SR) + np.arange(len(x))) % T
    for k, g in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))):
        kering[i, k] += x * g * ke_kering; basah[i, k] += x * g * ke_basah


def petik(m, mulai, keras, pan):
    t = np.arange(int(3.2 * SR)) / SR; f = nada(m)
    x = sum(np.sin(2 * np.pi * f * k * (1 + .00025 * k * k) * t) * np.exp(-t * (1.0 + .75 * k)) * np.sin(k * .9) / k for k in range(1, 9))
    taruh(x * (1 - np.exp(-t * 260)) * keras, mulai, pan, .8, .5)


def tiup(m, mulai, lama, keras):
    t = np.arange(int((lama + .35) * SR)) / SR; f = nada(m)
    getar = 1 + .0045 * np.sin(2 * np.pi * 4.7 * t) * np.clip((t - .35) / .5, 0, 1)
    fase = 2 * np.pi * np.cumsum(f * getar * (1 - .012 * np.exp(-t * 14))) / SR
    x = np.sin(fase) + .22 * np.sin(2 * fase) + .07 * np.sin(3 * fase)
    env = np.clip(t / .16, 0, 1) ** 1.5 * np.clip((lama + .35 - t) / .4, 0, 1) ** 1.3
    taruh(x * env * keras, mulai, .12, .5, .8)


def bantalan(m, mulai, keras):
    lama = BIRAMA * 1.6; t = np.arange(int(lama * SR)) / SR; env = np.sin(np.pi * t / lama) ** 1.3
    for geser, pan in ((-.05, -.65), (.05, .65)):
        fase = 2 * np.pi * nada(m + geser) * t + rng.uniform(0, 6)
        taruh(sum(np.sin(k * fase) / k ** 2.4 for k in range(1, 6)) * env * keras, mulai, pan, .6, .7)


# F mayor: tenang di depan, sedikit sendu di tengah, lalu pulang.
F, C, Dm, Bb, Am, Gm = (41, 57, 60, 65, 69), (40, 55, 60, 64, 67), (38, 57, 62, 65, 69), (34, 58, 62, 65, 70), (45, 57, 60, 64, 69), (43, 58, 62, 67, 70)
for i, (bas, a, b, c, d) in enumerate([F, C, Dm, Bb, F, C, Bb, C, Dm, Am, Bb, F, Gm, C, F, F]):
    m0 = i * BIRAMA
    petik(bas, m0, .5, -.1); petik(bas + 12, m0 + 2 * KETUK, .22, -.1)
    for k, m in enumerate((None, a, b, c, d, c, b, a)):
        if m and not (i == 15 and k > 4): petik(m, m0 + k * KETUK / 2 + rng.uniform(-.012, .012), (.26 if k % 2 else .21) * rng.uniform(.85, 1), -.35 + .1 * k)
    for m in (a, b, c): bantalan(m, m0 - .3 * BIRAMA, .05)
    bantalan(bas + 12, m0 - .3 * BIRAMA, .05)
# (birama, ketukan, nada, lama dalam ketukan). Birama 1, 4, 8, dan 16 sengaja tanpa melodi.
for b, k, m, lama in [(1, 1, 72, 1.5), (1, 2.5, 74, 1), (2, 0, 77, 2.5), (2, 3, 76, .8), (4, 1, 72, 1), (4, 2, 74, 1), (4, 3, 77, 1), (5, 0, 79, 2.6), (6, 0, 77, 1.5), (6, 2, 74, 1.8),
                      (8, 1, 81, 1.6), (8, 3, 79, .9), (9, 0, 76, 2.6), (10, 1, 77, 1), (10, 2, 74, 1.7), (11, 0, 72, 3), (12, 1, 74, 1), (12, 2, 77, 1.8), (13, 0, 79, 1.5), (13, 2, 76, 1.6), (14, 0, 77, 3.4)]:
    tiup(m, b * BIRAMA + k * KETUK, lama * KETUK, .17)
# Jangkrik: derik pendek beruntun, sangat pelan, dari dua arah.
for pan, f, jeda, awal in ((-.8, 4350, 2.9, .4), (.75, 4720, 3.7, 1.9)):
    t = np.arange(int(.62 * SR)) / SR; derik = np.sin(2 * np.pi * f * t) * np.clip(np.sin(2 * np.pi * 21 * t), 0, 1) ** 2 * np.sin(np.pi * t / .62)
    n = round(BIRAMA * N / jeda)
    for q in range(n): taruh(derik * .011 * rng.uniform(.5, 1), (awal + q * BIRAMA * N / n) % (BIRAMA * N), pan, 1, .3)

f = np.fft.rfftfreq(T, 1 / SR); n = int(2.6 * SR); t = np.arange(n) / SR
for k in (0, 1):                                   # gema ruang terbuka, konvolusi melingkar
    ir = np.zeros(T)
    for lo, hi, d in ((120, 600, 2.4), (600, 2500, 3.0), (2500, 7000, 5.0)):
        s = np.fft.rfft(rng.normal(size=T)); s[(f < lo) | (f >= hi)] = 0; ir[:n] += np.fft.irfft(s, T)[:n] * np.exp(-t * d)
    ir[:n] *= 1 - np.exp(-t * 60); ir /= np.sqrt((ir ** 2).sum())
    kering[:, k] += .38 * np.fft.irfft(np.fft.rfft(basah[:, k]) * np.fft.rfft(ir), T)
s = np.fft.rfft(kering, axis=0); s *= (1 / (1 + (45 / np.maximum(f, 1)) ** 4) / (1 + (f / 7500) ** 4))[:, None]; mix = np.fft.irfft(s, T, axis=0)
r = int(.004 * SR); tepi = np.ones(T); tepi[:r] = np.linspace(0, 1, r); tepi[-r:] = tepi[:r][::-1]   # cegah bunyi klik di sambungan
mix = np.tanh(mix / np.abs(mix).max() * 1.3) * tepi[:, None]; mix *= .82 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as o:
    o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype("<i2").tobytes())
