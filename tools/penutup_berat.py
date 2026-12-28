"""Musik penutup dengan ketukan berat: kick dan 808 yang menonjok, tepukan tiap 1,6 detik, dan hi-hat rapat, seperti bobot penutup game versi pertama.
Riff, kord, dan semua bunyinya karangan sendiri, tanpa sampel. Pakai: python tools/penutup_berat.py <folder> <tamat|logo|e|f|g>
tamat dan logo dipakai di game (pilihan user: ketukan berat + gamelan + paduan suara); e, f, g = contoh pendeknya."""
import sys, wave
from functools import lru_cache
import numpy as np
from pilihan_penutup import B, BAR, SR, alas, bas as _, gamelan, hz, isi, koor, pudar, rhodes, ruang, suling, w, waktu
rng = np.random.default_rng(7)
@lru_cache(None)
def sub(m, lama, dari):
    """Kick menyatu dengan 808: hentakan turun cepat dari nada tinggi, lalu dengung panjang yang jenuh."""
    u = waktu(lama); n = m + (dari - m) * np.exp(-u * 16); f = hz(n) + 150 * np.exp(-u * 38) + 420 * np.exp(-u * 190); x = np.sin(w * np.cumsum(f) / SR)
    e = np.exp(-u * 1.5) * (1 + .8 * np.exp(-u * 8)); return (np.tanh(1.5 * x) * e * .75 + .16 * np.tanh(6 * x * e) * np.exp(-u * 1.2) + .5 * np.sin(w * 1150 * u) * np.exp(-u * 260)) * pudar(u, lama, .0008, .06)
@lru_cache(None)
def tepuk():
    """Tepukan besar: badan snare bernada ditambah semburan pendek berlapis."""
    u = waktu(.55); d = rng.standard_normal(len(u)); X = np.fft.rfft(d); f = np.fft.rfftfreq(len(u), 1 / SR); X *= np.exp(-((np.log2(np.maximum(f, 1) / 1700)) / .85) ** 2); d = np.fft.irfft(X, len(u)); d /= np.abs(d).max()
    e = sum(np.where(u >= t, np.exp(-(u - t) * k), 0) * v for t, k, v in ((0, 190, .7), (.011, 190, .7), (.023, 17, 1))); return (d * e * 1.5 + .75 * np.sin(w * (188 * u + 2.2 * (1 - np.exp(-u * 45)))) * np.exp(-u * 19)) * pudar(u, .55, .0008, .2)
@lru_cache(None)
def hat(k):
    u = waktu(.09); return sum(np.sign(np.sin(w * f * u + f)) for f in (5230, 6170, 7410, 8350)) * np.exp(-u * k) * pudar(u, .09, .0006, .02) / 4
@lru_cache(None)
def terompet(m, lama):
    u = waktu(lama); return sum(np.sin(w * hz(m + d) * q * u + i) * np.exp(-q * .28 * (1.6 - np.clip(u / .5, 0, 1))) for q in range(1, 10) for i, d in enumerate((-.07, .06))) * pudar(u, lama, .05, .4) * .5
R = [(0, .75, 71), (.75, .25, 74), (1, 1.2, 76), (2.5, .5, 74), (3, .5, 71), (3.5, .5, 69), (4, 1, 67), (5.5, .5, 69), (6, 1.6, 71)]
KORD = [(28, (52, 59, 66, 67)), (24, (55, 59, 64, 67)), (33, (52, 57, 60, 67)), (35, (54, 59, 63, 69))]
@lru_cache(None)
def gong(m):
    """Gong besar: nada rendah yang mengombak dan menghilang pelan."""
    u = waktu(5.5); f = hz(m); return sum(a * np.sin(w * f * r * u + i + .25 * np.sin(w * 2.1 * u)) * np.exp(-u * t) for i, (r, a, t) in enumerate(((1, 1, .55), (1.51, .5, .8), (2.03, .55, .9), (2.74, .32, 1.3), (3.9, .2, 2), (5.3, .1, 3)))) * pudar(u, 5.5, .012, 1.5) * .6
# Bagian puncak: kordnya naik dan sulingnya menjawab lebih tinggi.
R2 = [(0, 1.2, 79), (1.5, .5, 78), (2, 1.2, 76), (3.5, .5, 74), (4, 1.2, 76), (5.5, .5, 74), (6, 1.6, 71)]
KORD2 = [(24, (55, 59, 64, 67)), (26, (54, 57, 62, 69)), (28, (55, 59, 64, 71)), (35, (54, 59, 63, 69))]
def simpan(x, nama, puncak):
    x = x / np.abs(x).max() * puncak
    with wave.open(f"{sys.argv[1]}/{nama}.wav", "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype("<i2").tobytes())
if sys.argv[2] == "logo":
    # Satu pukulan besar, kord Em9 piano listrik dan terompet, lalu gong dan empat bilah gamelan yang naik.
    atas = np.zeros((int(6 * SR), 2)); keras = atas.copy(); isi(keras, sub(28, 3.6, 28), 0, 0, 1.); isi(keras, tepuk(), 0, 0, .45)
    for n, m in enumerate((52, 59, 64, 67, 71)): isi(atas, rhodes(m), n * .02, (.5, -.5, .2, -.2, 0)[n], .3)
    for m in (40, 47): isi(atas, terompet(m, 2.4), 0, 0, .34)
    isi(atas, gong(40), 0, 0, .5)
    for n, m in enumerate((71, 76, 79, 83)): isi(atas, gamelan(m, 2, m), .2 * n, (-.4, .4)[n % 2], .5)
    isi(atas, suling(83, 2.2, 81), .6, .1, .2); g = ruang(np.concatenate([atas, np.zeros((SR, 2))]), .7)[:len(atas)]
    simpan(np.tanh((g * .6 + keras) * .7) * np.clip((6 - np.arange(len(atas)) / SR) / 1.5, 0, 1)[:, None], "logo", .85); sys.exit()
# alat riff, kuat riff, lapisan tambahan: (paduan suara, terompet rendah, gamelan)
V = {"e": (suling, .6, 0, 0, 0), "f": (suling, .5, .3, .34, 0), "g": (gamelan, .62, .22, .2, 1)}; V["tamat"] = (gamelan, .66, .34, .3, 1)
alat, kuat, kor, trp, gml = V[sys.argv[2]]; N = 18 if sys.argv[2] == "tamat" else 8
atas = np.zeros((int(N * BAR * SR), 2)); pukul = atas.copy(); rendah = atas.copy(); akhir = R[-1][2]; game = sys.argv[2] == "tamat"
# Lagu di game (18 birama, 57,6 detik); hentakan pertama di detik 51,2 dan hentakan penutup di 44,8 (dipakai src/core/audio.ts). b = urutan yang terdengar pemain:
# 0-3 ketukan + gamelan, 4-7 ditambah suling dan terompet, 8-15 puncak dengan paduan suara, 16 satu hentakan seakan selesai, 17 hening, lalu berulang.
urut = [(i + 2) % N if game else i for i in range(N)]; lalu = KORD[(urut[0] - 1) % 4][0]
naik = lambda x, dari, ke: x * (dari + (ke - dari) * np.linspace(0, 1, len(x)) ** 1.6)
for i, b in enumerate(urut):
    puncak = game and 8 <= b < 16; sepi = game and b >= 16; tebal = (0 if b < 4 else 1) if game else (b >= 2)
    r, nada = (KORD2 if puncak else KORD)[b % 4]; a = i * BAR; lagu = R2 if puncak else R
    if game and b in (0, 8, 16): isi(atas, gong(40), a, 0, (.3, .42, .6)[b // 8])
    for n, m in enumerate(nada):
        p = (.6, -.6, .3, -.3)[n]; t = m + (12 if n < 2 else 0)
        isi(atas, rhodes(m), a + n * .015, (-.5, .4, -.15, .55)[n], .16); isi(atas, alas(m), a, -p, .07 if tebal else .05)
        if not game:
            if kor and b >= 2: isi(atas, koor(t, BAR, t), a, p, kor * .5)
        elif puncak: isi(atas, koor(t, BAR, t), a, p, .26 if b < 12 else .3)
        elif b == 7: isi(atas, naik(koor(t, 2 * B, t), 0, 1), a + 2 * B, p, .2) # mengembang masuk ke puncak
        elif b == 16: isi(atas, koor(t, 1.6 * BAR, t) * np.linspace(1, 0, len(koor(t, 1.6 * BAR, t))) ** 1.8, a, p, .34) # kord terakhir, memudar
    if trp and tebal and not sepi:
        kt = trp * (1 if puncak or not game else .55)
        for k, p in ((0, 1.45), (1.5, .95), (2.5, 1.45)): isi(atas, terompet(r + 12, p * B), a + k * B, -.1, kt); isi(atas, terompet(r + 19, p * B), a + k * B, .2, kt * .6)
    if b == 16: # penutup: terompet rendah dan tiga bilah gamelan yang ditahan
        for m in (40, 47): isi(atas, terompet(m, 2.4), a, 0, trp)
        for n, m in enumerate((71, 76, 83)): isi(atas, gamelan(m, 2.6, m), a + .12 * n, (-.3, .3, 0)[n], .6)
        isi(pukul, tepuk(), a, 0, .7)
    if b % 2 == 0 and not sepi:
        for k, p, m in lagu:
            isi(atas, alat(m, p * B, akhir), a + k * B, .06, kuat); akhir = m
            if b >= 4 and not puncak and not sepi: isi(atas, alat(m + 12 if not gml else m - 12, p * B, m + 12 if not gml else m - 12), a + k * B, -.35, kuat * .28)
            if puncak: isi(atas, koor(m, p * B, akhir), a + k * B, .1, .4) # paduan suaranya ikut menyanyikan riff
            if gml and b >= 4: isi(atas, suling(m, p * B, m), a + k * B, .3, .2)
    pola = [(0, 1.45, 1.), (1.5, .95, .82), (2.5, 1.45, .92)]
    if b % 4 == 3: pola = [(0, 1.45, 1.), (1.5, .95, .82), (2.5, .7, .92), (3.25, .35, .7), (3.625, .35, .8)]
    if sepi: pola = [(0, 3.6, 1.05)] if b == 16 else []
    for k, p, v in pola: isi(rendah, sub(r, p * B, lalu if k == 0 else r), a + k * B, 0, v)
    lalu = r
    if sepi: continue
    for k in (1, 3): isi(pukul, tepuk(), a + k * B, 0, .62)
    hk = .8 if game and b < 4 else 1
    for n in range(16): isi(pukul, hat(70 if n % 4 != 2 else 34), a + n * B / 4, (-.25, .25)[n % 2], (.34, .2, .3, .2)[n % 4] * hk)
    if b % 2: # gulungan hi-hat di ujung birama
        for n in range(6): isi(pukul, hat(90), a + 3.5 * B + n * B / 12, 0, (.13 + .025 * n) * hk)
# Riff mengalah sebentar tiap kali kick memukul, supaya pukulannya terasa besar.
e = np.abs(rendah[:, 0]); e = np.maximum.reduceat(e, np.arange(0, len(e), 441)); q = np.zeros(len(e)); t = 0
for j, v in enumerate(e): t = max(v, t * .93); q[j] = t
q = np.interp(np.arange(len(atas)), np.arange(len(q)) * 441, q / q.max())
atas = ruang(atas, .55) * (1 - .38 * q)[:, None]; pukul = ruang(pukul, .16)
x = np.tanh((atas * .5 + pukul * .8 + rendah * .95) * .62)
simpan(x, "tamat" if sys.argv[2] == "tamat" else f"pilihan-{sys.argv[2]}", .9)
