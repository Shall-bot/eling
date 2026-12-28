"""Detak jantung (satu ketukan) dan bunyi datar monitor jantung, disusun sendiri tanpa sampel.
Pakai: python tools/efek_jantung.py <folder>  -> detak.wav, tiit.wav"""
import sys
import wave
import numpy as np

SR = 44100
waktu = lambda d: np.arange(int(d * SR)) / SR


def simpan(nama, x):
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as o:
        o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x * 32767).astype("<i2").tobytes())


# "Dug-dug": dua dentum rendah; nada tengahnya ikut supaya terdengar di speaker HP.
x = np.zeros(int(.42 * SR))
for mulai, f, keras, d in ((0, 58, 1, 17), (.17, 72, .72, 22)):
    t = waktu(.42 - mulai); s = 2 * np.pi * (f * t + f * 1.1 / 45 * (1 - np.exp(-t * 45)))
    y = (np.sin(s) + .55 * np.sin(2 * s) + .32 * np.sin(3 * s) + .15 * np.sin(5 * s)) * np.exp(-t * d) * np.minimum(1, t / .004)
    x[int(mulai * SR):int(mulai * SR) + len(y)] += y * keras
x *= np.minimum(1, (.42 - waktu(.42)) / .05); x = np.tanh(x * 1.5); simpan("detak", x / np.abs(x).max() * .9)

# "Tiiit": satu nada lurus 5 detik, lalu memudar.
t = waktu(7.5); x = np.sin(2 * np.pi * 960 * t) + .12 * np.sin(2 * np.pi * 1920 * t)
x *= np.minimum(1, t / .006) * np.clip((7.5 - t) / 2.5, 0, 1) ** 1.6; simpan("tiit", x / np.abs(x).max() * .3)
