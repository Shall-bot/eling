"""Pilihan bentuk cermin untuk teka-teki cahaya di Mahsyar. Tiap lembar 4 bingkai 40x44: miring /, miring \\, lalu keduanya saat kena cahaya.
python tools/varian_cermin.py        -> mockup/gt/pilihan-cermin.png
python tools/varian_cermin.py B      -> pasang varian B sebagai cermin.png"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

AKAR = Path(__file__).parent.parent; OUT = AKAR / "public/assets/gt"; G = (44, 28, 46)
NAMA = {"A": "Lengkung emas", "B": "Bundar perak", "C": "Kristal bening", "D": "Prasasti batu", "E": "Kubah kayu", "F": "Ala Guardian Tales", "G": "Batu kristal"}
y, x = np.mgrid[:44, :40]


def tepi(m): g = np.pad(m, 1); return (g[2:, 1:-1] | g[:-2, 1:-1] | g[1:-1, 2:] | g[1:-1, :-2]) & ~m
def susut(m, n):
    for _ in range(n): g = np.pad(m, 1); m = m & g[2:, 1:-1] & g[:-2, 1:-1] & g[1:-1, 2:] & g[1:-1, :-2]
    return m


def alas(d, warna=((214, 170, 128), (150, 104, 84), (234, 196, 150), (174, 124, 96)), lebar=16.5):
    el = lambda cy, rx, ry: ((x - 19.5) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
    for i, (cy, rx, ry, t) in enumerate(((36, lebar, 5.6, 3), (33.5, lebar - 3.5, 4.2, 2))):
        m = np.zeros(x.shape, bool)
        for k in range(t + 1): m |= el(cy + k, rx, ry)
        if i == 0: d[tepi(m)] = (*G, 255)
        else: d[tepi(m) & el(36, lebar, 5.6)] = (*(int(v * .7) for v in warna[1]), 255)
        d[m] = (*warna[i * 2 + 1], 255); d[el(cy, rx, ry)] = (*warna[i * 2], 255)


def kaca(d, q, tinggi, nyala, dingin=((74, 134, 168), (112, 178, 200), (160, 214, 224))):
    w = ((255, 206, 92), (255, 228, 138), (255, 246, 196)) if nyala else dingin
    d[q] = (*w[0], 255); d[q & (tinggi > .38)] = (*w[1], 255); d[q & (tinggi > .7)] = (*w[2], 255); k = x + y * .55
    d[q & (np.abs(k - 32) < 2.1)] = (255, 255, 250, 255); d[q & (np.abs(k - 37.4) < .9)] = (255, 255, 250, 255) if nyala else (214, 240, 244, 255)


def papan(d, m, muka, terang, sisi, dalam, tebal=2):
    s = np.zeros(m.shape, bool)
    for t in range(1, tebal + 1): s |= np.roll(np.roll(m, t, 1), t // 2, 0)
    p = m | s; d[tepi(p)] = (*G, 255); d[s] = (*sisi, 255); d[m] = (*muka, 255); g = np.pad(m, 1); d[m & ~(g[:-2, 1:-1] & g[1:-1, :-2])] = (*terang, 255)
    if dalam: q = susut(m, dalam[0]); d[tepi(q)] = (*dalam[1], 255); return q


def gambar(jenis, nyala):
    d = np.zeros((44, 40, 4), np.uint8); k = (x - 7) / 25; v = 35 - k * 9 - y; u = 2 * k - 1; lebar = (x >= 7) & (x <= 32) & (v >= 0)
    if jenis == "A":
        alas(d); q = papan(d, lebar & (v <= 17 + 7.5 * np.sqrt(np.clip(1 - u ** 2, 0, 1))), (226, 162, 58), (255, 226, 128), (150, 88, 40), (3, (132, 76, 40))); kaca(d, q, v / 24, nyala)
    elif jenis == "B":
        alas(d, ((176, 176, 190), (112, 108, 130), (206, 208, 218), (138, 136, 156)), 13)
        t = (np.abs(x - 19.5) < 2) & (y > 27) & (y < 35); d[tepi(t)] = (*G, 255); d[t] = (168, 172, 188, 255)
        q = papan(d, (u * 1.0) ** 2 + ((v - 16) / 12.5) ** 2 < 1, (182, 188, 204), (240, 244, 250), (104, 104, 130), (3, (88, 88, 116))); kaca(d, q, (v - 3.5) / 25, nyala)
    elif jenis == "C":
        alas(d, ((150, 116, 118), (98, 70, 84), (176, 142, 138), (120, 88, 98)))
        m = lebar & (v <= 27 - 13 * np.clip(np.abs(u) - .18, 0, 1)) & (np.abs(u) < .98)
        W = ((255, 214, 100), (255, 236, 160), (236, 158, 52), (255, 252, 226)) if nyala else ((134, 206, 226), (190, 236, 244), (78, 146, 186), (236, 252, 255))
        p = papan(d, m, W[0], W[3], W[2], None); d[m & (u < -.2)] = (*W[1], 255); d[m & (u > .42)] = (*W[2], 255)
        for a in (-.2, .42): d[m & (np.abs(u - a) < .045)] = (*W[3], 255)
        d[m & (v > 22 - 9 * np.abs(u - .1))] = (*W[3], 255); d[m & (np.abs(u + .55) < .07) & (v > 4) & (v < 14)] = (255, 255, 255, 255)
    elif jenis == "D":
        alas(d, ((168, 128, 108), (112, 78, 74), (190, 150, 126), (132, 94, 86)))
        m = lebar & (v <= 24 - 3 * (np.abs(u) > .8)); q = papan(d, m, (196, 154, 122), (232, 198, 162), (120, 82, 74), (5, (112, 76, 68)), 4); kaca(d, q, v / 22, nyala)
        w = (255, 226, 110, 255) if nyala else (128, 88, 78, 255)
        for a in (-.55, 0, .55): d[m & (np.abs(u - a) < .09) & (np.abs(v - 21.5) < 1.1)] = w
    else:
        alas(d); puncak = 14 + 9 * np.clip(1 - np.abs(u) ** 1.7, 0, 1) + 5 * np.clip(1 - np.abs(u) / .3, 0, 1) ** 1.4
        m = lebar & (v <= puncak); q = papan(d, m, (150, 92, 58), (206, 142, 90), (92, 54, 44), (3, (232, 178, 74))); kaca(d, q, v / 24, nyala)
        d[m & ~q & (v < 2.5) & (x % 4 < 2)] = (232, 178, 74, 255)
    return Image.fromarray(d)


def logam(nyala, alas="cakram"):
    """Ciri cermin di Guardian Tales, digambar sendiri: papan tebal berbingkai logam dengan paku emas, berdiri miring 45 derajat di atas cakram batu."""
    d = np.zeros((44, 40, 4), np.uint8); el = lambda cy, rx, ry: ((x - 19.5) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
    def cat(m, *warna):
        d[tepi(m)] = (*G, 255); d[m] = (*warna[0], 255); a = np.pad(m, 1); d[m & ~a[:-2, 1:-1]] = (*warna[1], 255)
    if alas == "cakram":
        m = el(30, 16, 10) | el(33, 16, 10) | ((np.abs(x - 19.5) < 16) & (y >= 30) & (y <= 33)); d[tepi(m)] = (*G, 255); d[m] = (112, 78, 82, 255); d[el(30, 16, 10)] = (176, 134, 118, 255); d[el(30, 13, 7.6)] = (138, 98, 96, 255); d[el(30.6, 12, 6.8)] = (158, 116, 106, 255)
    else:
        m = np.zeros(x.shape, bool)
        if alas == "tiang":
            cat(el(39, 9, 3.4), (150, 96, 40), (236, 184, 74)); cat((np.abs(x - 19.5) < 2.6) & (y >= 22) & (y <= 38), (196, 138, 50), (255, 214, 104)); d[(np.abs(x - 18.5) < 1) & (y >= 22) & (y <= 37)] = (255, 222, 130, 255)
        if alas == "kaki":
            for sx in (-1, 1): cat((np.abs(x - 19.5 - sx * (y - 20) * .5) < 1.7) & (y >= 22) & (y <= 41), (120, 74, 50), (176, 118, 74))
        if alas == "batu":
            cat((np.abs(x - 19.5) < 9) & (y >= 27) & (y <= 41), (150, 112, 96), (206, 166, 140)); d[(np.abs(x - 19.5) < 8) & (y == 35)] = (116, 82, 78, 255); d[(np.abs(x - 19.5) < 1) & (y > 35) & (y < 41)] = (116, 82, 78, 255)
    k = (x - 7) / 25; v = 37 - k * 15 - y; T = 20; muka = (x >= 7) & (x <= 32) & (v >= 0) & (v <= T); sudut = np.minimum(x - 7, 32 - x) + np.minimum(v, T - v) < 3; muka &= ~sudut
    s = np.zeros(m.shape, bool)
    for t in range(1, 5): s |= np.roll(np.roll(muka, -t, 1), -((t + 1) // 2), 0)
    p = muka | s; d[tepi(p)] = (*G, 255); d[s] = (86, 176, 164, 255); d[s & np.roll(~s, 1, 0)] = (142, 220, 200, 255); d[muka] = (38, 108, 112, 255); g = np.pad(muka, 1); d[muka & ~g[:-2, 1:-1]] = (74, 158, 150, 255); d[muka & ~g[2:, 1:-1]] = (24, 74, 84, 255)
    q = susut(muka, 3); q &= ~(np.minimum(x - 10, 29 - x) + np.minimum(v - 3, T - 3 - v) < 3); d[tepi(q)] = (236, 184, 74, 255)
    w = ((255, 212, 96), (255, 238, 164), (255, 255, 236)) if nyala else ((132, 186, 208), (188, 224, 232), (240, 250, 250)); u = (x - 10) / 19 + v / T
    d[q] = (*w[0], 255); d[q & (u > .72)] = (*w[1], 255); d[q & (np.abs(u - 1.05) < .16)] = (*w[2], 255); d[q & (np.abs(u - 1.38) < .05)] = (*w[2], 255)
    for px in (9, 30):
        for pv in (3, T - 4): d[muka & (np.abs(x - px) < 1.1) & (np.abs(v - pv) < 1.1)] = (255, 214, 104, 255)
    return Image.fromarray(d)


def kristal(nyala):
    """Batu kristal pipih yang tumbuh miring dari tanah. Miringnya menunjukkan arah pantulan; birunya membedakan dari kristal emas sumber cahaya."""
    o = Image.new("RGBA", (40, 44)); t = ImageDraw.Draw(o)
    tua, sisi, muka, terang, putih = ((176, 104, 40), (232, 160, 62), (255, 214, 106), (255, 240, 176), (255, 255, 240)) if nyala else ((62, 82, 150), (96, 134, 204), (142, 190, 236), (196, 230, 250), (246, 253, 255))
    p = lambda a, b: (round(6 + a * .72 + b * .7), round(32 - a * .72 + b * .7))  # a sepanjang batu, b ke samping
    L, Q, R = 38, 8, 6
    def bidang(titik, w): t.polygon(titik, fill=(*w, 255))
    badan = [p(0, 0), p(Q, -R), p(L - Q, -R), p(L, 0), p(L - Q, R), p(Q, R)]
    for d in range(5, 0, -1): bidang([(x, y + d) for x, y in badan], tua)
    bidang(badan, muka)
    bidang([p(0, 0), p(Q, -R), p(L - Q, -R), p(L, 0), p(L - Q, -1), p(Q, -1)], terang)
    bidang([p(0, 0), p(Q, 3), p(L - Q, 3), p(L, 0), p(L - Q, R), p(Q, R)], sisi)
    bidang([p(L, 0), p(L - Q, -R), p(L - Q, -1)], putih); bidang([p(0, 0), p(Q, 3), p(Q, R)], tua)
    t.line([p(Q + 2, -3), p(L - Q - 3, -3)], fill=(*putih, 255), width=2); t.line([p(Q + 6, 1), p(Q + 11, 1)], fill=(*putih, 255))
    # Serpihan kecil di kakinya, supaya terlihat tumbuh dari tanah.
    for x, y, h in ((23, 38, 9), (28, 37, 7), (18, 39, 6)): bidang([(x - 2, y), (x, y - h), (x + 2, y)], muka); t.line([(x + 1, y - h + 3), (x + 2, y)], fill=(*sisi, 255))
    a = np.array(o); m = a[:, :, 3] > 0; a[tepi(m)] = (*G, 255)
    return Image.fromarray(a)


def kecil(nyala):
    """Kristal kecil yang harus dinyalakan, pengganti tiang pelita. 24x40, ujungnya di tempat bola pelita yang lama."""
    o = Image.new("RGBA", (24, 40)); t = ImageDraw.Draw(o)
    sisi, muka, terang = ((224, 140, 48), (255, 208, 92), (255, 250, 214)) if nyala else ((92, 84, 108), (134, 126, 150), (184, 178, 196))
    def batang(x, y, l, h):
        t.polygon([(x - l, y), (x - l, y - h + l), (x, y - h), (x + l, y - h + l), (x + l, y)], fill=(*muka, 255)); t.polygon([(x + 1, y), (x + 1, y - h + 2), (x + l, y - h + l), (x + l, y)], fill=(*sisi, 255)); t.line([(x - l + 1, y - 1), (x - l + 1, y - h + l + 1)], fill=(*terang, 255))
    batang(6, 35, 2, 11); batang(18, 35, 2, 9); batang(12, 36, 4, 27)
    a = np.array(o); a[tepi(a[:, :, 3] > 0)] = (*G, 255)
    return Image.fromarray(a)


def lembar(jenis):
    o = Image.new("RGBA", (160, 44))
    for i in (0, 1): a = kristal(i) if jenis == "G" else logam(i) if jenis == "F" else gambar(jenis, i); o.paste(a, (80 * i, 0)); o.paste(a.transpose(0), (80 * i + 40, 0))
    return o


if __name__ == "__main__":
    if len(sys.argv) > 1: 
        lembar(sys.argv[1]).save(OUT / "cermin.png", optimize=True)
        if sys.argv[1] == "G": o = Image.new("RGBA", (48, 40)); o.paste(kecil(0), (0, 0)); o.paste(kecil(1), (24, 0)); o.save(OUT / "pelita.png", optimize=True)
        sys.exit()
    f = ImageFont.truetype("arialbd.ttf", 34); Z = 5; o = Image.new("RGB", (1240, len(NAMA) * 250 + 10), (226, 160, 106)); t = ImageDraw.Draw(o)
    for i, j in enumerate(NAMA):
        Y = i * 250 + 10; t.rectangle([0, Y - 10, 1240, Y + 240], fill=((226, 160, 106), (216, 150, 98))[i % 2]); t.text((26, Y + 70), f"{j}", font=ImageFont.truetype("arialbd.ttf", 64), fill=(60, 30, 26)); t.text((90, Y + 90), NAMA[j], font=f, fill=(60, 30, 26))
        a = lembar(j); g = a.resize((160 * Z, 44 * Z), 0); o.paste(g, (400, Y + 5), g)
    o.save(AKAR / "mockup/gt/pilihan-cermin.png")
