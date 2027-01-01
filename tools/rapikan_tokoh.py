"""Perbaikan tokoh, aman diulang: leher Kakek lurus dan pecinya utuh dari belakang, serta wujud amal berwajah Asep.
Urutan: rapikan_tokoh.py, jalan_npc.py, samping_umat.py, ekspresi.py, lalu padatkan.py. python tools/rapikan_tokoh.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image
import aset_kenangan as K
from aset_klub import bingkai
G = K.OUT; Y, X = np.mgrid[:50, :40]; GELAP = (30, 24, 34, 255)
buka = lambda n, i: np.asarray(Image.open(G / f"{n}.png").convert("RGBA"))[:50, i * 40:i * 40 + 40].copy()

def kakek():
    """Badannya digeser satu piksel supaya tepat di bawah kepala; janggut dan kerahnya dibuat setangkup."""
    a = np.asarray(bingkai(K.buka("kakek"))).copy(); d = a.copy(); d[28:] = np.roll(a[28:], 1, 1)
    # Badannya dicerminkan pada sumbu wajah (antara kolom 19 dan 20), jadi bahu, sarung, dan kakinya tepat di bawah kepala; hanya lengan bertongkat yang tetap aslinya.
    for y in range(28, 33):
        for x in range(12, 20): d[y, x] = d[y, 39 - x]
    e = d.copy(); d[28:, 20:] = e[28:, :20][:, ::-1]; d[36:, 28:] = e[36:, 28:]; return d

def peci_belakang(k, depan):
    """Dari belakang: peci yang sama dengan tampak depan, lalu rambut putih di bawahnya."""
    c = k[..., :3].astype(int); rambut = (k[..., 3] > 0) & (Y < 30) & (c.sum(-1) < 260) & (c.max(-1) - c.min(-1) < 26); tepi = rambut & (c.sum(-1) < 95)
    dalam = rambut & np.roll(rambut, 1, 1) & np.roll(rambut, -1, 1) & np.roll(rambut, -1, 0) & (Y > 11)
    t = np.clip(226 - (Y - 12) * 2.6, 176, 226); k[dalam, :3] = np.stack([t, t - 1, t + 2], -1)[dalam]
    for y in range(13, 27):
        for x in (13, 17, 22, 26):
            if dalam[y, x] and (y + x) % 5 < 3: k[y, x, :3] = (176, 172, 178)
    k[rambut & ~dalam & (Y > 11), :3] = (84, 78, 96)
    k[:12] = 0; p = depan[:12].copy(); isi = p[7, 20, :3]
    for y in range(8, 12):
        xs = np.nonzero(p[7, :, 3])[0]; p[y] = 0; p[y, xs[0]:xs[-1] + 1] = (*isi, 255); p[y, [xs[0], xs[-1]]] = p[7, xs[0]]
    p[11, 10:30][p[11, 10:30, 3] > 0] = GELAP; k[:12] = p; return k

def amal(nama, badan):
    """Kepala Asep di atas badan amalnya."""
    b = np.asarray(bingkai(badan)).copy(); b = b if b.shape[0] == 50 else b[-50:]; d = b.copy(); k = buka("asep", 0); d[:30] = k[:30]; c = d[..., :3].astype(int); baik = nama == "amal-rapi"
    if baik:                                                                       # senyum kecil
        g = d[26, 19, :3].copy(); d[26, 17:23, :3] = d[25, 19, :3]; d[26, 18:22, :3] = g; d[25, [17, 22], :3] = g
        return d
    kulit = (Y < 30) & (d[..., 3] > 0) & (c[..., 0] > c[..., 2] + 30) & (c.sum(-1) > 300)
    d[kulit, :3] = np.clip(c[kulit] * (.84, .88, 1.02) + (6, 4, 0), 0, 255)           # pucat
    kulit0 = d[18, 20, :3].copy()
    for y, x in ((23, 13), (23, 14), (24, 13), (21, 26), (22, 26), (22, 25)): d[y, x, :3] = kulit0 * .78   # kotoran di pipi
    m = d[26, 19, :3].copy(); d[26, 17:23, :3] = kulit0; d[25, 18:22, :3] = m; d[26, [17, 22], :3] = m     # mulut murung
    for sisi in (1, -1):                                                            # alis turun ke luar
        f = (lambda x: x) if sisi == 1 else (lambda x: 39 - x); luar = [f(x) for x in (11, 12)]; al = d[17, f(14), :3].copy()
        for x in luar: d[16, x, :3] = kulit0; d[18, x, :3] = al
    ada = d[..., 3] > 0
    for x, n, arah in ((11, 3, -1), (16, 2, 1), (21, 3, -1), (29, 2, 1)):           # rambut kusut: gumpal kecil mencuat
        y = int(np.argmax(ada[:, x]))
        for j in range(n):
            for w in range(-1, 2 - (j > 0)): d[max(0, y - j), min(39, max(0, x + w + j * arah))] = (46, 46, 54, 255) if j < n - 1 and w == 0 else GELAP
    for x, y in ((7, 14), (6, 15), (32, 13), (33, 14), (6, 19), (33, 18)): d[y, x] = GELAP
    return d

if __name__ == "__main__":
    k = kakek(); K.orang(Image.fromarray(k), "kakek")
    p = np.asarray(Image.open(G / "kakek-putih.png").convert("RGBA")).copy()
    for i in (2, 3, 4):
        f = p[:50, i * 40:i * 40 + 40]
        if f[20, 20, :3].astype(int).sum() < 300:
            naik = int(np.argmax(f[:, 20, 3] > 0)) - 2; z = peci_belakang(np.roll(f, -naik, 0), np.asarray(bingkai(K.buka("kakek")))); p[:50, i * 40:i * 40 + 40] = np.roll(z, naik, 0)
    Image.fromarray(p).save(G / "kakek-putih.png", optimize=True)
    for n, b in (("amal-rapi", K.rapi()), ("amal-kumal", K.kumal())):
        im = Image.fromarray(amal(n, b)); K.wujud(im, n)
