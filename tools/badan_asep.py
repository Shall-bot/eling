"""Badan Asep dari bentuk badan si teman (gambar tangan, satu cetakan dengan tokoh lain), diwarnai ulang: sweter krem, celana cokelat, sepatu merah tua.
Untuk semua pose depan dan belakang. Langkah TERAKHIR setelah aset_klub, wajah_asep, dan langkah_asep.
Sumbernya mockup/ui-gt/asep-lama.png (lembar sebelum badan diganti). python tools/badan_asep.py [keluaran]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).parents[1]; G = R / "public/assets/gt"; M = R / "mockup/ui-gt"
h = lambda s: tuple(bytes.fromhex(s)) + (255,)
TEPI, LIPAT, S, W, KULIT, KULIT_TEPI = map(h, ("6b4a48", "b28c6f", "dcbf93", "f3dfb6", "e29e71", "7c3f3a"))

def ramp(v, titik):
    return tuple(int(round(np.interp(v, [t for t, _ in titik], [h(c)[i] for _, c in titik]))) for i in range(3)) + (255,)

SWETER = ((86, "6b4a48"), (118, "936c5a"), (160, "cba982"), (192, "ead2a9"), (200, "f1dcb3"), (212, "f8e8c5"))
CELANA = ((42, "33202a"), (62, "46292f"), (98, "604138"), (155, "74503f"))
def cetakan():
    n = Image.open(G / "teman.png").convert("RGBA").crop((0, 0, 40, 50)); g = Image.new("RGBA", (40, 50)); ada = lambda x, y: 0 <= x < 40 and y < 50 and n.getpixel((x, y))[3] > 0
    for y in range(30, 50):
        for x in range(40):
            r, gg, b, a = n.getpixel((x, y))
            if not a: continue
            tepi = not (ada(x - 1, y) and ada(x + 1, y) and ada(x, y + 1)); t = (r + gg + b) / 3
            if y >= 47: c = h("2f1b28") if y == 49 or t < 62 else h("a93645" if t > 180 else "9a2e3f" if y == 47 else "842638")
            elif y >= 41 and 12 < x < (27 if y == 41 else 30): c = ramp(t, CELANA)
            elif r > 125 and gg > 72: c = (min(255, r + 4), gg, b, 255)                       # tangan dan leher
            elif y >= 39 and (x < 13 or x > 26): c = KULIT_TEPI
            else: c = ramp(r if tepi or y > 34 else max(r, 160), SWETER)
            g.putpixel((x, y), c)
    # Kerah bulat menggantikan tudung dan talinya.
    for y, b in ((30, "tttttttttt"), (31, "wsnnnnnnsw"), (32, "wwssnnssww"), (33, "wwwwsswwww"), (34, "wwwwwwwwww")):
        for x, c in enumerate(b): g.putpixel((15 + x, y), dict(t=h("8a5048"), n=h("b36a50"), s=h("cba982"), w=h("f8e8c5" if y < 33 else "f3dfb6"))[c])
    # Lengan satu piksel lebih rapat di tiap sisi.
    o = Image.new("RGBA", (40, 50)); o.paste(g.crop((0, 0, 10, 50)), (1, 0)); o.paste(g.crop((11, 0, 29, 50)), (11, 0)); o.paste(g.crop((30, 0, 40, 50)), (29, 0)); return o
CETAK = cetakan()

def badan(naik=0, angkat=0, kiri=True, kanan=True, punggung=False):
    """naik: badan terangkat 1 piksel saat melangkah; angkat: -1 kaki kiri terangkat, 1 kaki kanan."""
    g = CETAK.copy()
    if punggung:
        for y in range(30, 34):
            for x in range(15, 25): g.putpixel((x, y), h("cba982" if y == 30 else "ead2a9" if y == 31 else "f3dfb6"))
        for y in (47, 48):
            for x in range(40):
                if g.getpixel((x, y))[3] and g.getpixel((x, y)) != h("2f1b28"): g.putpixel((x, y), h("6d2233"))
    if not kiri: g.paste((0, 0, 0, 0), (0, 30, 13, 44))
    if not kanan: g.paste((0, 0, 0, 0), (27, 30, 40, 44))
    o = g.copy(); o.paste((0, 0, 0, 0), (0, 0, 40, 50)); o.paste(g.crop((0, 43, 40, 50)), (0, 43))
    if angkat:
        x0, x1 = (0, 20) if angkat < 0 else (20, 40); kaki = g.crop((x0, 45, x1, 50)); o.paste((0, 0, 0, 0), (x0, 43, x1, 50)); o.paste(kaki, (x0, 43))
    if naik: o.paste(g.crop((13, 42, 27, 43)), (13, 42))
    atas = g.crop((0, 30, 40, 43)); o.paste(atas, (0, 30 - naik), atas); return o

def genggam(g, naik):
    """Lengan kanan terlipat, tangan memegang dada."""
    g.paste((0, 0, 0, 0), (29, 36 - naik, 40, 44)); g.paste((0, 0, 0, 0), (27, 39 - naik, 40, 42))
    for y, b in enumerate(("..ttt........", ".tkktllllwww.", ".tkkkwwwwwwwT", ".tkktwwwwwwsT", "..tttsssssST.", ".....llllll..")):
        for x, c in enumerate(b):
            if c != ".": g.putpixel((16 + x, 34 + y - naik), dict(t=KULIT_TEPI, T=TEPI, k=KULIT, l=LIPAT, w=W, s=S, S=LIPAT)[c])
    return g

def lengan_lama(b, a, i):
    """Lengan terangkat dari gambar lamanya, garis hitamnya dijadikan warna gelap bahannya."""
    px = lambda x, y: a.getpixel((x, y)) if 0 <= x < 40 and 0 <= y < 50 else (0, 0, 0, 0)
    for y in range(50):
        for x in range(40):
            p = px(x, y)
            if not p[3] or not (y < 30 or (y < 39 and (x > 26 or (i == 9 and x < 13)))): continue
            if (x > 28 or (i == 9 and x < 11)) and y > 18 and sum(p[:3]) < 260:
                q = [px(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]; kain = sum(c[3] > 0 and c[0] > 195 and c[1] > 170 for c in q); kulit = sum(c[3] > 0 and c[0] > 170 and 80 < c[1] <= 170 for c in q)
                if kain or kulit: p = TEPI if kain >= kulit else KULIT_TEPI
            b.putpixel((x, y), p)
    for sisi, ada in ((13, i == 9), (26, True)):
        if ada:
            for y in range(31, 38): b.putpixel((sisi, y), h("ead2a9" if y < 35 else "dcbf93"))

def main(tuju):
    lama = Image.open(M / "asep-lama.png").convert("RGBA"); o = lama.copy(); f = lambda i: lama.crop((40 * i, 0, 40 * i + 40, 50))
    for awal in (0, 3, 14, 20, 26, 27):
        for k in range(1 if awal == 26 else 3):
            i = awal + k; naik = 1 if k else 0; b = badan(naik, (0, -1, 1)[k], punggung=awal == 3)
            if awal == 14: genggam(b, naik)
            kepala = f(i).crop((0, 0, 40, 30 - naik)); b.paste(kepala, (0, 0), kepala); o.paste(b, (40 * i, 0))
    for i in (9, 10): b = badan(kiri=i == 10, kanan=False); lengan_lama(b, f(i), i); o.paste(b, (40 * i, 0))
    o.save(tuju / "asep.png", optimize=True)
    p = Image.open(M / "asep-putih-lama.png").convert("RGBA"); q = p.crop((0, 0, 40, 50)); z = p.crop((26 * 40, 0, 27 * 40, 50))  # pingsan: badan putih yang sama
    q.paste((0, 0, 0, 0), (0, 0, 40, 29)); kepala = z.crop((0, 0, 40, 29)); q.paste(kepala, (0, 0), kepala); p.paste(q, (26 * 40, 0)); p.save(tuju / "asep-putih.png", optimize=True)

main(Path(sys.argv[1]) if len(sys.argv) > 1 else G)
