"""Asep jatuh dari shirath dan gua apinya, disusun sendiri tanpa sampel, kecuali teriakannya (lihat teriak()). Menggantikan jatuh dan api dari suara_shirath.py.
Sebagian besar suaranya di 150-900 Hz supaya terdengar di speaker HP; tidak ada desis tinggi (user tidak suka bunyi gesekan).
Pakai: python tools/suara_neraka.py <folder>  -> jatuh.wav (orang lain), terjun.wav (Asep), api.wav, neraka.wav"""
import subprocess, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, lfilter
SR = 44100; rng = np.random.default_rng(17); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def tulis(x, nama, puncak):
    x = np.asarray(x, float); x = x / np.abs(x).max() * puncak; x = x[:, None] if x.ndim == 1 else x
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as f: f.setnchannels(x.shape[1]); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype("<i2").tobytes())
def deru(n, pusat, lebar):
    """Angin atau kobaran: derau yang hanya berisi nada di sekitar `pusat`. Berulang mulus."""
    f = np.fft.rfftfreq(n, 1 / SR); s = np.exp(-(np.log2(np.maximum(f, 1) / pusat) / lebar) ** 2) * (f < 1500)
    x = np.fft.irfft(s * np.exp(2j * np.pi * rng.random(len(f))), n); return x / np.abs(x).max()
def pudar(u, lama, a, b): return np.clip(u / a, 0, 1) * np.clip((lama - u) / b, 0, 1)

# Jatuh: pijakan lepas, angin yang makin kencang, dan nada yang merosot jauh.
L = 2.6; u = np.arange(int(L * SR)) / SR; f = 95 + 780 * np.exp(-u * 1.25); fase = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 7 * u))) / SR
x = sum(np.sin(q * fase) / q ** 1.4 for q in (1, 2, 3)) * pudar(u, L, .04, .7) * .55
x += (deru(len(u), 520, .8) * np.clip(u / 1.3, 0, 1) ** 1.5 + deru(len(u), 240, .7) * np.clip(u / 1.6, 0, 1)) * 1.1 * pudar(u, L, .02, .55)
x += 1.1 * np.sin(2 * np.pi * (120 * u + 6 * (1 - np.exp(-u * 22)))) * np.exp(-u * 9)
tulis(x, "jatuh", .85)

def teriak():
    """Teriakan asli dari game Greenfoot (sounds/jantuh1.mp3), pilihan user. Asal dan izinnya BELUM diketahui: pastikan sebelum publish."""
    asal = Path(__file__).parent / "sumber/teriak-asli.mp3"
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(asal), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4").astype(float)
    return x / np.abs(x).max()

def menjauh(x, awal, akhir):
    """Makin jauh makin redup: nada tingginya hilang sedikit demi sedikit."""
    n = len(x); o = np.zeros(n); B = 256; z = np.zeros(2)
    for c in range(0, n, B):
        b, a = butter(2, awal * (akhir / awal) ** (c / n) / (SR / 2)); o[c:c + B], z = lfilter(b, a, x[c:c + B], zi=z)
    return o

# Terjun: dipakai saat Asep sendiri yang jatuh. Teriakannya menjauh dan bergema di jurang, di atas angin yang makin kencang. Tanpa hentakan (user: "kaya bom").
L = 3.6; u = np.arange(int(L * SR)) / SR; suara = np.zeros(len(u)); a = teriak(); i = int(.02 * SR); suara[i:i + len(a)] = 1.45 * a   # sekitar 3 dB di atas latarnya semula
x = np.stack([suara, suara], 1)
for k, (d, g) in enumerate(((.31, .16), (.52, .12), (.78, .08), (1.05, .05))): i = int(d * SR); x[i:, k % 2] += g * menjauh(suara, 1800, 900)[:-i]; x[i:, 1 - k % 2] += .4 * g * suara[:-i]
angin = np.interp(u, (0, .2, 1.9, 2.3, L), (0, .45, 1, .75, 0)) ** 1.2
for c in (0, 1): x[:, c] += (deru(len(u), 420, .7) * 1.1 + deru(len(u), 230, .7) * .8) * angin * .75 * (1 + .25 * np.sin(2 * np.pi * (3 + 2 * u) * u + c))
# Latar jatuhnya: nada-nada bertumpuk yang terus merosot dan disambung nada baru dari atas, jadi terasa jatuh tanpa dasar.
turun = np.cumsum(.35 + .55 * np.clip(u / 1.9, 0, 1)) / SR; latar = np.zeros((len(u), 2)); O = 6
for k in range(O):
    for semi, kuat, geser in ((0, 1, -.35), (1, .5, .35), (6, .55, 0)):      # tiga nada yang sengaja sumbang: tegang
        o = (k - turun) % O; f = 70 * 2 ** (o + semi / 12); w = np.exp(-((o - 2.3) / 1.15) ** 2); fase = 2 * np.pi * np.cumsum(f) / SR + k + semi
        y = (np.sin(fase) + .45 * np.sin(2 * fase) + .22 * np.sin(3 * fase)) * w * kuat
        latar[:, 0] += y * (1 - geser) / 2; latar[:, 1] += y * (1 + geser) / 2
latar *= (np.interp(u, (0, .12, 1.9, 2.4, L), (0, .45, 1, .55, 0)) * (1 - .22 * (.5 + .5 * np.cos(2 * np.pi * (5 + 2 * u) * u))))[:, None]
x += .62 * latar / np.abs(latar).max()
tulis(np.tanh(1.15 * x) * pudar(u, L, .01, .8)[:, None], "terjun", .95)

# Api: kobaran yang membesar waktu ia masuk ke gua, lalu mereda ke gemuruhnya. Datang bertahap, bukan ledakan.
L = 3.4; u = np.arange(int(L * SR)) / SR; naik = np.clip(u / .45, 0, 1) ** 1.6 * np.exp(-np.maximum(0, u - .45) * 1.3)
x = (deru(len(u), 300, .8) * 1.2 + deru(len(u), 620, .6) * .8) * naik * (1 + .3 * np.sin(2 * np.pi * 11 * u + 2 * np.sin(2 * np.pi * 3 * u)))
tulis(x * pudar(u, L, .02, 1), "api", .8)

# Neraka: gemuruh api yang bergelombang, letupan bara, dan dengung berat yang mencekam. 24 detik, berulang mulus.
D = 24; T = D * SR; t = np.arange(T) / SR; W = 2 * np.pi * t / D; o = np.zeros((T, 2))
for pusat, lebar, k, g in ((210, .8, .8, 5), (420, .6, .55, 9), (760, .45, .25, 14)):
    for c in (0, 1): o[:, c] += deru(T, pusat, lebar) * k * (.62 + .38 * np.sin(g * W + c * 1.1) * np.sin((g + 3) * W + c))
for m, k, p in ((38, .2, 0), (39, .1, .3), (45, .13, -.4), (50, .1, .4), (51, .06, -.3), (57, .05, .2)):  # nada bersisian setengah laras: tidak nyaman, tapi pelan
    f = round(hz(m) * D) / D; x = sum(np.sin(2 * np.pi * f * q * t + rng.uniform(0, 6)) / q ** 1.3 for q in range(1, 6)) * k * (.65 + .35 * np.sin(rng.integers(2, 5) * W + rng.uniform(0, 6))); o += np.stack([x * (1 - p) / 2, x * (1 + p) / 2], 1)
for a in rng.uniform(0, D, 150):  # letupan bara: ketukan kayu pendek, bukan desis
    n = int(.07 * SR); v = np.arange(n) / SR; g = rng.uniform(260, 950); x = np.sin(2 * np.pi * g * v * (1 - 1.5 * v)) * np.exp(-v * rng.uniform(55, 130)) * np.clip(v / .0015, 0, 1) * rng.uniform(.06, .3) * (1 if rng.random() < .8 else 1.8)
    i = (int(a * SR) + np.arange(n)) % T; p = rng.uniform(-.7, .7); o[i] += np.stack([x * (1 - p) / 2, x * (1 + p) / 2], 1)
for a in (3, 9.5, 15, 20.5):  # hempasan kobaran yang jauh
    n = int(2.6 * SR); v = np.arange(n) / SR; x = (deru(n, 300, .8) * .9 + np.sin(2 * np.pi * (66 * v + 5 * (1 - np.exp(-v * 7)))) * .5) * np.clip(v / .5, 0, 1) ** 2 * np.exp(-np.maximum(0, v - .5) * 1.8) * pudar(v, 2.6, .01, .4); i = (int(a * SR) + np.arange(n)) % T; o[i] += x[:, None] * .6
tulis(o, "neraka", .85)
