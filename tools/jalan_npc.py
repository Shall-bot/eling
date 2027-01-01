"""Kakek dan anak berjalan: jalan-kakek.png dan jalan-anak.png, 12 bingkai 40x50 (0-7 samping menghadap kanan, 8-11 tampak belakang).
Kepala samping dari umat Mahsyar yang diwarnai ulang, kepala belakang dari versi baju putihnya; badannya memakai cara langkah_asep.py. python tools/jalan_npc.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image
import langkah_asep as J
G = J.GT; H, W = 50, 40; J.W, J.H = W, H; J.Y0 = np.arange(H)[:, None]
buka = lambda n, i: np.asarray(Image.open(G / f"{n}.png").convert("RGBA"))[:50, i * 40:i * 40 + 40].copy()
KULIT = ((230, 156, 100), (217, 141, 88), (176, 104, 70)); JAUH = ((186, 118, 78), (170, 104, 68), (140, 82, 58))
O = {"kakek": dict(garis=(58, 34, 52), baju=((250, 246, 238), (234, 228, 218), (196, 188, 182)), bawah=((74, 150, 82), (52, 122, 66), (34, 88, 54)), jauh=((186, 176, 170), (172, 160, 156), (148, 136, 136)), bawahjauh=((44, 100, 58), (36, 86, 52), (28, 70, 46)), lipat=(190, 180, 176), lipat2=(30, 74, 48)),
     "anak": dict(garis=(52, 32, 40), baju=((248, 208, 82), (232, 184, 48), (196, 142, 34)), bawah=((104, 66, 46), (86, 52, 38), (64, 38, 32)), jauh=((190, 142, 40), (176, 128, 34), (150, 104, 30)), bawahjauh=((70, 44, 36), (60, 38, 32), (50, 30, 30)), lipat=(192, 140, 36), lipat2=(58, 34, 30))}
def tempel(d, k): q = k[..., 3] > 0; d[q] = k[q]

def kepala(n):
    if n == "kakek":
        k = buka("samping2", 0); k[31:] = 0; c = k[..., :3].astype(int); kulit = (c[..., 0] > c[..., 2] + 26) & (k[..., 3] > 0) & (c.sum(-1) > 170)
        dasar = np.array(KULIT[1]); t = c.sum(-1) / 330; k[kulit, :3] = np.clip(dasar * np.clip(t, .5, 1.12)[..., None], 0, 255)[kulit]
        k[27:][~(c[27:].min(-1) > 175) | (c[27:].max(-1) - c[27:].min(-1) > 24)] = 0; k[27:, :19] = 0   # di bawah dagu hanya jenggotnya
        k[:12] = 0                                                                  # peci yang sama dengan tampak depan, menutup sampai dahi
        for y in range(2, 12):
            a, b = {2: (14, 25), 3: (12, 27), 4: (11, 28)}.get(y, (10, 29))
            k[y, a:b] = (*((66, 66, 68) if y == 4 else (44, 46, 42)), 255); k[y, a:a + 4] = (34, 33, 36, 255); k[y, (a, b - 1)] = (30, 24, 34, 255)
            if y in (2, 11): k[y, a:b] = (30, 24, 34, 255)
        return k
    k = np.asarray(Image.open(G / "umat.png").convert("RGBA"))[50 * 20:50 * 20 + 50, :40].copy(); k[29:] = 0; c = k[..., :3].astype(int); kulit = (c[..., 0] > c[..., 2] + 26) & (k[..., 3] > 0) & (c.sum(-1) > 210) & (J.Y0 > 10); acuan = np.median(c[kulit].sum(-1))
    k[kulit, :3] = np.clip(np.array(KULIT[1]) * np.clip(c.sum(-1) / acuan, .55, 1.12)[..., None], 0, 255)[kulit]
    c = k[..., :3].astype(int); rambut = ~kulit & (k[..., 3] > 0) & (J.Y0 < 22) & ((c.sum(-1) < 330) | (J.Y0 < 11)) & (np.arange(W)[None] < 27); rambut[13:] &= (np.arange(W)[None] < 18)
    k[rambut, :3] = np.clip(c.sum(-1)[..., None] / 3 * np.array((.98, .96, 1.02)), 0, 255)[rambut]
    atas = [int(np.argmax(k[:, x, 3] > 0)) for x in range(W)]
    for x in (13, 14, 18, 19, 23): y = atas[x]; k[y - (2 if x in (14, 19) else 1):y + 1, x] = (38, 34, 40, 255)          # rambut acak-acakan, menempel di kepala
    return k

def samping(n, k, i):
    b = O[n]; g = b["garis"]; d = np.zeros((H, W, 4), np.uint8); F = i / 8 * 2 * np.pi; tua = n == "kakek"; ayun = .34 if tua else .6; naik = round((.5 if tua else .9) * abs(np.sin(F)) ** 1.5); pinggul = (19, 38.6 - naik)
    def kaki(f, celana, kulit):
        a = ayun * np.cos(f); u = max(0, -np.sin(f)) * (.5 if tua else 1); t = (pinggul[0] + 10.2 * np.sin(a) - u, 47.4 - 2.8 * u); lutut = (pinggul[0] + 4.8 * np.sin(a + .35 * u), pinggul[1] + 4.8 * np.cos(a + .35 * u))
        J.bagian(d, [lutut, t, (t[0] + 2.4, t[1] + .3)], (3.4, 3, 2.8), kulit, g); J.bagian(d, [pinggul, lutut, *([(lutut[0] + (t[0] - lutut[0]) * .5, lutut[1] + (t[1] - lutut[1]) * .5)] if tua else [])], (8.4, 7, 6.6) if tua else (7, 6), celana, g, b["lipat2"])
    def lengan(f, baju, kulit, tongkat=False):
        a = -.7 * np.cos(f) if not tongkat else .55 + .12 * np.cos(f); p = (19.2, 31.4 - naik); s = (p[0] + 4.4 * np.sin(a), p[1] + 4.4 * np.cos(a)); c = a + (.35 if not tongkat else .7); u = (s[0] + 4.2 * np.sin(c), s[1] + 4.2 * np.cos(c))
        if tongkat: x, y = round(u[0] + 1), round(u[1]); d[y - 1:49, x] = (74, 40, 34, 255); d[y - 1:49, x + 1] = (120, 68, 46, 255); d[y - 2, x - 2:x + 3] = (74, 40, 34, 255)
        J.bagian(d, [s, u], (3.4, 3.4), kulit, g); J.bagian(d, [p, s, *([(s[0] + 2 * np.sin(c), s[1] + 2 * np.cos(c))] if tua else [])], (5, 4.6, 4.4) if tua else (5.2, 4.8), baju, g, b["lipat"])
    lengan(F + np.pi, b["jauh"], JAUH); kaki(F + np.pi, b["bawahjauh"], JAUH); kaki(F, b["bawah"], KULIT)
    J.bagian(d, [(19.4, 31.4 - naik), (19, 36.6 - naik)], (10.4, 10), b["baju"], g, b["lipat2"]); lengan(F, b["baju"], KULIT, tua)
    if tua:                                                                          # kotak-kotak sarung
        for y in range(39, 46):
            for x in range(40):
                if tuple(d[y, x, :3]) in ((52, 122, 66), (74, 150, 82)) and (y % 3 == 0 or x % 4 == 0): d[y, x, :3] = (40, 98, 58) if y % 3 and x % 4 else (96, 170, 100)
    tempel(d, np.roll(k, 1 - naik, 0)); return d

def belakang(n, i):
    """Badan depannya dibalik dan dibersihkan dari jenggot dan kerah; kepala dari versi baju putih."""
    b = O[n]; badan = buka(n, 0)[:, ::-1].copy(); badan[:29] = 0
    for y in range(29, 38):
        for x in range(14, 26):
            if badan[y, x, 3]: badan[y, x, :3] = b["baju"][2 if y < 31 else 1]
    k = buka(f"{n}-putih", 2); k[31:] = 0; angkat = [0, -1, 0, 1][i]; naik = 1 if angkat else 0; d = np.zeros((H, W, 4), np.uint8); d[43:] = badan[43:]
    if angkat: x0, x1 = ((8, 20) if angkat < 0 else (20, 31)); t = badan[45:50, x0:x1].copy(); d[43:50, x0:x1] = 0; d[43:48, x0:x1] = t
    a = badan.copy(); a[44:] = 0; tempel(d, np.roll(a, -naik, 0)); tempel(d, np.roll(k, -naik, 0)); return d

if __name__ == "__main__":
    for n in O:
        k = kepala(n); o = np.concatenate([samping(n, k, i) for i in range(8)] + [belakang(n, i) for i in range(4)], 1); Image.fromarray(o).save(G / f"jalan-{n}.png", optimize=True)
