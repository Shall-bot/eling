"""Efek suara alam Hisab, disusun sendiri tanpa sampel. Dibuat dari nada lembut, bukan desis, supaya tidak terdengar seperti gesekan.
Pakai: python tools/efek_hisab.py <folder>  -> lembar.wav, click.wav, bisik.wav, bisu.wav, ambil.wav, noda.wav"""
import sys, wave
import numpy as np
from bicara import bicara

SR = 44100
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
waktu = lambda d: np.arange(int(d * SR)) / SR
def tulis(x, nama, puncak):
    x = x * np.clip(np.arange(len(x)) / (.004 * SR), 0, 1) * np.clip(np.arange(len(x))[::-1] / (.05 * SR), 0, 1); x = x / np.abs(x).max() * puncak
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x * 32767).astype("<i2").tobytes())
def gema(x, ekor=.9, basah=.3):
    """Gema dari pantulan berjarak, tanpa derau."""
    y = np.concatenate([x, np.zeros(int(ekor * SR))]); o = y.copy()
    for ms, k in ((37, .5), (61, .42), (97, .33), (149, .25), (223, .17), (331, .1)): n = int(ms * SR / 1000); o[n:] += basah * k * y[:-n]
    return o

# Lembar dibalik: hanya ketukan kayu lembut saat lembarnya rebah, tanpa bunyi kertas.
u = waktu(.35); ketuk = (np.sin(2 * np.pi * 174 * u) + .4 * np.sin(2 * np.pi * 262 * u) * np.exp(-u * 30)) * np.exp(-u * 22) * np.clip(u / .004, 0, 1)
tulis(np.concatenate([np.zeros(int(.95 * SR)), gema(ketuk, .4, .2)]), "lembar", .3)
# Tombol: satu nada pendek yang bulat.
u = waktu(.16); tulis(np.sin(2 * np.pi * 587 * u) * np.exp(-u * 38) + .3 * np.sin(2 * np.pi * 880 * u) * np.exp(-u * 55), "click", .22)
# Merinding: dua orang bicara lirih di kejauhan, tanpa kata yang bisa dikenali.
u = waktu(3.6); dua = bicara(3.6, 112, 5) + .55 * np.roll(bicara(3.6, 186, 12), int(.35 * SR))
tulis(gema(dua * np.clip(u / .5, 0, 1) * np.clip((3.6 - u) / .8, 0, 1), 1.1, .55), "bisik", .5)
# Mulut terkunci: ketukan rendah yang bulat.
u = waktu(.7); tulis(gema(np.sin(2 * np.pi * np.cumsum(62 + 46 * np.exp(-u * 30)) / SR) * np.exp(-u * 9), .5, .25), "bisu", .6)
# Cahaya berpindah: denting kaca lembut yang turun, seperti ada yang lepas.
x = np.zeros(int(2.6 * SR))
for i, m in enumerate((81, 78, 74, 69)): v = waktu(1.7); d = sum(np.sin(2 * np.pi * hz(m) * r * v) * np.exp(-v * (2.6 + 3 * j)) / (j + 1) ** 2 for j, r in enumerate((1, 2, 3.01))) * np.clip(v / .02, 0, 1); a = int(i * .24 * SR); x[a:a + len(d)] += d * (1 - .13 * i)
tulis(gema(x), "ambil", .5)
# Dosa berpindah: gumam rendah yang membesar lalu menekan.
u = waktu(2.2); e = np.clip(u / 1.3, 0, 1) ** 1.6 * np.exp(-np.maximum(0, u - 1.35) * 4)
tulis(gema(sum(np.sin(2 * np.pi * hz(m) * u + 1.2 * np.sin(2 * np.pi * 3.1 * u)) * k for m, k in ((38, 1), (39.1, .7), (45, .4), (50, .2))) * e), "noda", .62)
