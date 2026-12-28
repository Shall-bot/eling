"""Musik klub, disusun sendiri dari nol (tanpa rekaman atau sampel orang lain).
House 120 ketukan per menit: kick, tepuk, hi-hat, bas sinkop, akor pendek, dan arpeggio. Tanpa vokal.
Pakai: python tools/musik_klub.py keluaran.wav"""
import sys
import wave
import numpy as np

SR, KETUK, N = 44100, .5, 32                       # 32 birama 4/4 = 64 detik
BIRAMA = 4 * KETUK; T = int(SR * BIRAMA * N); rng = np.random.default_rng(5)
nada = lambda m: 440 * 2 ** ((m - 69) / 12)
drum, musik, gema = np.zeros((T, 2)), np.zeros((T, 2)), np.zeros((T, 2))


def waktu(d): return np.arange(int(d * SR)) / SR


def taruh(bus, x, mulai, pan=0., keras=1.):
    """Ekor suara yang melewati akhir lagu masuk lagi di awal, jadi putarannya menyambung."""
    i = (int(round(mulai * SR)) + np.arange(len(x))) % T
    bus[i, 0] += x * keras * np.cos((pan + 1) * np.pi / 4); bus[i, 1] += x * keras * np.sin((pan + 1) * np.pi / 4)


def saring(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); s = np.fft.rfft(x)
    return np.fft.irfft(s / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))


def gergaji(f, t, terang):
    """Gelombang gergaji dari harmonik, jadi tidak ada desis alias. Makin lama makin redup."""
    return sum(np.sin(2 * np.pi * f * k * t) / k * np.exp(-t * k * terang) for k in range(1, 15) if f * k < 9000)


t = waktu(.34); kick = np.sin(2 * np.pi * (47 * t + 118 / 32 * (1 - np.exp(-t * 32)))) * np.exp(-t * 9.5) * np.minimum(1, (.34 - t) / .04)
t = waktu(.26); d = saring(rng.normal(size=len(t)), 900, 5200); tepuk = d / np.abs(d).max() * (np.exp(-t * 20) + .6 * np.exp(-np.abs(t - .012) * 500))
t = waktu(.05); d = saring(rng.normal(size=len(t)), 7000, 15000); tutup = d / np.abs(d).max() * np.exp(-t * 95)
t = waktu(.24); d = saring(rng.normal(size=len(t)), 6000, 14000); buka = d / np.abs(d).max() * np.exp(-t * 15) * np.minimum(1, (.24 - t) / .03)

# A minor: Am7 - Fmaj7 - Dm7 - Em7, tiap akor dua birama.
AKOR = [(33, (57, 60, 64, 67)), (29, (57, 60, 64, 65)), (38, (57, 60, 62, 65)), (28, (55, 59, 62, 64))]
simpan = {}
def bunyi(jenis, m):
    if (jenis, m) not in simpan:
        f = nada(m)
        if jenis == 'bas':
            t = waktu(.23); x = (.8 * np.sin(2 * np.pi * f * t) + .5 * gergaji(f, t, 1.6)) * np.exp(-t * 4) * np.minimum(1, t / .004) * np.minimum(1, (.23 - t) / .03)
        elif jenis == 'akor':
            t = waktu(.42); x = (gergaji(f * .997, t, 1.1) + gergaji(f * 1.003, t, 1.1)) * np.exp(-t * 7.5) * np.minimum(1, t / .003) * np.minimum(1, (.42 - t) / .05)
        else:
            t = waktu(.3); x = (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9)) * np.exp(-t * 11) * np.minimum(1, t / .003) * np.minimum(1, (.3 - t) / .04)
        simpan[jenis, m] = x
    return simpan[jenis, m]


for b in range(N):
    m0, bas, akor = b * BIRAMA, *AKOR[b // 2 % 4]
    bagian = (1, 2, 3, 0)[b // 8]                  # 0 dasar, 1 akor penuh, 2 agak lengang, 3 ramai; melodi terdengar sejak awal
    for k in range(4):
        if not (b % 8 == 7 and k == 3): taruh(drum, kick, m0 + k * KETUK, 0, .95)
        if k % 2: taruh(drum, tepuk, m0 + k * KETUK, .05, .34)
        taruh(drum, buka, m0 + (k + .5) * KETUK, .2, .17)
    for s in range(16):
        if s % 4 != 2: taruh(drum, tutup, m0 + s * KETUK / 4, -.25, .13 * (1 if s % 2 == 0 else .6) * rng.uniform(.8, 1))
    for s, naik in ((2, 0), (3, 0), (6, 12), (7, 0), (10, 0), (11, 0), (14, 12)): taruh(musik, bunyi('bas', bas + naik), m0 + s * KETUK / 4, 0, .42)
    for s in ((3, 6, 11, 14) if bagian in (1, 3) else (6, 14)):
        for j, m in enumerate(akor):
            taruh(musik, bunyi('akor', m), m0 + s * KETUK / 4, -.5 + .33 * j, .075); taruh(gema, bunyi('akor', m), m0 + s * KETUK / 4, .5 - .33 * j, .05)
    if bagian >= 1:
        for s in range(0, 16, 2 if bagian == 2 else 1):
            if s % 8 == 5: continue
            m = (akor[(s * 3 + b) % 4] + (24 if s % 4 == 3 else 12))
            pan = .55 * np.sin(s * .8 + b); taruh(musik, bunyi('arp', m), m0 + s * KETUK / 4, pan, .085); taruh(gema, bunyi('arp', m), m0 + s * KETUK / 4, -pan, .07)

# Gema bersahutan tiga perempat ketuk, lalu semuanya "memompa" mengikuti kick.
for n in range(1, 5): musik += np.roll(gema[:, ::-1] if n % 2 else gema, int(n * .75 * KETUK * SR), axis=0) * .55 ** n
fase = (np.arange(T) / SR % KETUK) / KETUK
mix = drum + musik * (.28 + .72 * np.clip(fase / .55, 0, 1) ** 1.4)[:, None]
f = np.fft.rfftfreq(T, 1 / SR); s = np.fft.rfft(mix, axis=0); s *= (1 / (1 + (32 / np.maximum(f, 1)) ** 4))[:, None]; mix = np.fft.irfft(s, T, axis=0)
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.8) * 1.1); mix *= .84 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as o:
    o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype("<i2").tobytes())
