"""Empat pilihan musik penutup: riff dua birama yang diulang di atas bas 808 yang jarang. Semua riff dan kord karangan sendiri, tanpa sampel.
Pakai: python tools/pilihan_penutup.py <folder> <a|b|c|d>  -> pilihan-<huruf>.wav (25,6 detik, bisa diulang)"""
import sys, wave
from functools import lru_cache
import numpy as np
SR = 44100; B = .8; BAR = 4 * B; hz = lambda m: 440 * 2 ** ((m - 69) / 12); w = 2 * np.pi
def pudar(u, lama, a, b): return np.clip(u / a, 0, 1) * np.clip((lama - u) / b, 0, 1)
def waktu(lama): return np.arange(int(lama * SR)) / SR
def isi(o, x, a, p=0., k=1.):
    i = (int(a * SR) + np.arange(len(x))) % len(o); o[i, 0] += k * x * np.sqrt((1 - p) / 2); o[i, 1] += k * x * np.sqrt((1 + p) / 2)
def ruang(x, k0):
    y = x
    for d, k in ((.031, .5), (.047, .5), (.073, .5), (.109, .48), (.163, .46), (.241, .44)): y = (y + k * np.roll(y, int(d * SR), 0)[:, ::-1]) / 1.3
    for _ in range(3): y = (np.roll(y, 1, 0) + 2 * y + np.roll(y, -1, 0)) / 4
    return x + k0 * y
@lru_cache(None)
def suling(m, lama, dari):
    u = waktu(lama + .2); n = m + np.clip(dari - m, -3, 3) * np.exp(-u * 30) + .2 * np.sin(w * 5.1 * u) * np.clip((u - .25) / .4, 0, 1) + .05 * np.sin(w * .7 * u)
    f = w * np.cumsum(hz(n)) / SR; return pudar(u, lama + .2, .035, .2) * (np.sin(f) + .42 * np.sin(2 * f + .4) + .24 * np.sin(3 * f + 1) + .09 * np.sin(4 * f) + .04 * np.sin(5 * f)) * .8
@lru_cache(None)
def piano(m, lama, dari):
    u = waktu(3.4); f = hz(m); return sum(np.sin(w * f * q * np.sqrt(1 + .0004 * q * q) * u) * np.exp(-u * (.8 + .75 * q)) / q ** 1.45 for q in range(1, 9)) * pudar(u, 3.4, .006, .8) * 1.15
@lru_cache(None)
def koor(m, lama, dari):
    u = waktu(lama + .5); o = np.zeros(len(u))
    for i, d in enumerate((-.13, -.05, .04, .12)):
        n = m + d + np.clip(dari - m, -2, 2) * np.exp(-u * 16) + .12 * np.sin(w * (4.9 + d) * u + i) * np.clip(u / .6, 0, 1); f = w * np.cumsum(hz(n)) / SR + i; g = hz(m)
        o += sum(np.sin(q * f) * (1 / (1 + ((q * g - 560) / 230) ** 2) + .5 / (1 + ((q * g - 1000) / 260) ** 2) + .06) for q in range(1, 8))
    return o * pudar(u, lama + .5, .09, .4) * .42
@lru_cache(None)
def gamelan(m, lama, dari):
    """Bilah gender: berombak pelan karena dua bilah disetel sedikit berbeda."""
    u = waktu(3.6); f = hz(m); return sum(a * np.sin(w * f * r * u + w * d * u) * np.exp(-u * t) for r, a, t in ((1, 1, .95), (2.76, .3, 3.2), (5.4, .1, 8)) for d in (0, 5.2)) * pudar(u, 3.6, .003, .8) * .62
@lru_cache(None)
def rhodes(m):
    u = waktu(3.5); f = hz(m); return np.sin(w * f * u + 1. * np.exp(-u * 3.2) * np.sin(w * f * u)) * np.exp(-u * .7) * pudar(u, 3.5, .012, .8)
@lru_cache(None)
def alas(m):
    u = waktu(BAR + 1.2); return sum(np.sin(w * hz(m + d) * q * u + i) / q ** 1.9 for q in range(1, 6) for i, d in enumerate((-.07, 0, .07))) * pudar(u, BAR + 1.2, .9, 1.2) * .5
@lru_cache(None)
def bas(m, lama, dari):
    u = waktu(lama); n = m + (dari - m) * np.exp(-u * 13); x = np.sin(w * np.cumsum(hz(n) * (1 + 1.4 * np.exp(-u * 48))) / SR) * np.exp(-u * .8)
    return (np.tanh(2.6 * x) + .3 * np.tanh(6 * x)) * pudar(u, lama, .003, .1)
@lru_cache(None)
def jentik():
    u = waktu(.25); return sum(np.sin(w * f * u + i) * np.exp(-u * d) for i, (f, d) in enumerate(((410, 30), (870, 38), (1390, 46), (2150, 60)))) * pudar(u, .25, .001, .05) * .5
@lru_cache(None)
def tik():
    u = waktu(.05); return sum(np.sin(w * f * u + f) for f in (3120, 4270, 5330)) * np.exp(-u * 130) * pudar(u, .05, .001, .01) / 3

if __name__ == "__main__":
    # alat, kord per birama (akar bas, nada), riff dua birama (ketuk, panjang, nada), kuat riff, gema
    V = {
     "a": (suling, [(30, (54, 61, 64, 68)), (26, (54, 57, 61, 66)), (30, (54, 61, 64, 68)), (25, (52, 59, 64, 68))], [(0, .75, 73), (.75, .25, 76), (1, 1.2, 78), (2.5, .5, 76), (3, .5, 73), (3.5, .5, 71), (4, 1, 69), (5.5, .5, 71), (6, 1.6, 73)], .5, .5),
     "b": (piano, [(32, (56, 60, 63, 67)), (24, (55, 58, 62, 63)), (29, (56, 60, 63, 67)), (31, (55, 58, 62, 65))], [(0, 1, 79), (1, .5, 75), (1.5, 1, 74), (3, .5, 72), (3.5, .5, 74), (4, 1.5, 75), (6, .5, 70), (6.5, 1.5, 72)], .62, .6),
     "c": (koor, [(26, (53, 57, 60, 64)), (34, (53, 57, 58, 62)), (31, (53, 57, 58, 62)), (33, (52, 57, 62, 64))], [(0, 1.4, 69), (1.5, .9, 72), (2.5, 1.4, 74), (4, 1.4, 77), (5.5, .9, 76), (6.5, 1.4, 72)], .6, .6),
     "d": (gamelan, [(28, (52, 59, 64, 67)), (24, (55, 60, 64, 67)), (28, (52, 59, 64, 67)), (29, (53, 60, 65, 69))], [(0, .5, 76), (.5, .5, 77), (1, 1, 79), (2.5, .5, 83), (3, 1, 79), (4, .5, 77), (4.5, .5, 76), (5, 1.5, 72), (7, .5, 71), (7.5, .5, 72)], .5, .55),
    }
    alat, kord, riff, kuat, gm = V[sys.argv[2]]
    atas = np.zeros((int(8 * BAR * SR), 2)); rendah = atas.copy(); akhir = riff[-1][2]; lama_r = kord[3][0]
    for i in range(8):
        r, nada = kord[i % 4]; a = i * BAR
        for n, m in enumerate(nada): isi(atas, rhodes(m), a + n * .02, (-.5, .4, -.15, .55)[n], .2); isi(atas, alas(m), a, (-.6, .6, -.3, .3)[n], .05 if i < 2 else .085)
        if i % 2 == 0:
            for k, p, m in riff:
                isi(atas, alat(m, p * B, akhir), a + k * B, .06, kuat); akhir = m
                if i >= 4: isi(atas, alat(m - 12, p * B, m - 12), a + k * B, -.4, kuat * .3)
        pola = ((0, 1.45, 1),) if i in (0, 7) else ((0, 1.45, 1), (1.5, .95, .7), (2.5, 1.45, .88))
        for k, p, v in pola: isi(rendah, bas(r, p * B * (1.6 if len(pola) == 1 else 1), lama_r if k == 0 else r), a + k * B, 0, .6 * v)
        if i % 4 == 2: isi(rendah, bas(r + 12, .4 * B, r), a + 3.5 * B, 0, .3)
        lama_r = r
        if i: isi(atas, jentik(), a + 2 * B, .1, .42)
        if i >= 2:
            for n in range(16):
                if n % 2 == 0 or (i % 2 and n in (13, 15)): isi(atas, tik(), a + n * B / 4, (-.35, .35)[n // 2 % 2], .1 if n % 4 == 0 else .06)
    x = np.tanh((ruang(atas, gm) + rendah) * .72); x = x / np.abs(x).max() * .85
    with wave.open(f"{sys.argv[1]}/pilihan-{sys.argv[2]}.wav", "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype("<i2").tobytes())
