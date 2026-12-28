"""Orang-orang Ba'ats yang bangkit sesuai keadaan terakhirnya, disusun dari sprite umat dan benda yang sudah ada.
Tiap lembar mengikuti susunan aset_baats.lembar: 0-1 diam menghadap depan, 2-4 tampak belakang."""
import math
import numpy as np
from PIL import Image, ImageDraw
from aset_baats import G, OUT, bingkai, buka, kepala, lembar
from lengan_atas import angkat, tepi

u = lambda n: buka(f"umat-{n}")


def warna_kulit(im): return np.asarray(bingkai(im))[18, 20].copy()


def kepal(d, x, y, kulit):
    """Kepalan 4x3 dengan warna kulit orangnya sendiri."""
    dalam = d[y - 1:y + 4, x - 1:x + 5]; sudut = dalam[[0, 0, 4, 4], [0, 5, 0, 5]].copy()
    dalam[:] = (*G, 255); dalam[[0, 0, 4, 4], [0, 5, 0, 5]] = sudut
    d[y:y + 3, x:x + 4] = kulit; d[y + 2, x:x + 4, :3] = (kulit[:3] * .84).astype(np.uint8)


def lembaran(d_im, cx, cy, sudut, warna, p=13, l=7):
    """Satu lembar uang yang diputar: tepi gelap, bidang warna, bingkai terang, dan bulatan di tengah."""
    a = math.radians(sudut); ux, uy = math.cos(a), math.sin(a); d = np.asarray(d_im).copy()
    y, x = np.mgrid[:50, :40]; s = (x - cx) * ux + (y - cy) * uy; t = -(x - cx) * uy + (y - cy) * ux
    luar = (np.abs(s) <= p / 2 + .9) & (np.abs(t) <= l / 2 + .9); isi = (np.abs(s) <= p / 2) & (np.abs(t) <= l / 2)
    terang = tuple(min(255, int(c * .45 + 255 * .55)) for c in warna)
    d[luar] = (*G, 255); d[isi] = (*warna, 255)
    d[isi & (np.abs(s) > p / 2 - 1.4)] = (*terang, 255); d[s ** 2 + t ** 2 < 3.2] = (*terang, 255)
    return Image.fromarray(d)


MERAH, HIJAU = (214, 78, 74), (92, 158, 108)


def tekuk(im, y=40):
    """Tangan yang menggantung dilepas dari lengan bajunya, karena tangannya sedang memegang sesuatu di depan. `y` = baris teratas tangannya."""
    d = np.asarray(bingkai(im)).copy()
    d[y:y + 3, :12] = d[y:y + 3, 28:] = 0; d[y + 3, :11] = d[y + 3, 29:] = 0
    for a, b in ((4, 11), (28, 35)): tepi(d, G, a, b, 34, y + 2)
    return Image.fromarray(d)


def uang(im):
    """Kipas uang kertas didekap di dada, beberapa lembar jatuh di dekat kakinya."""
    g = tekuk(im)
    for cx, cy, s, w in ((6, 47, 12, MERAH), (34, 47, -10, HIJAU)): g = lembaran(g, cx, cy, s, w, 10, 5)
    for cx, cy, s, w in ((10, 33, -118, HIJAU), (30, 33, -62, MERAH), (14.5, 31.5, -106, MERAH), (25.5, 31.5, -74, HIJAU), (20, 31, -90, MERAH)): g = lembaran(g, cx, cy, s, w)
    d = np.asarray(g).copy(); k = warna_kulit(im); kepal(d, 15, 37, k); kepal(d, 21, 37, k); return Image.fromarray(d)


def tempel(im, benda, x, y):
    o = bingkai(im).copy(); o.paste(benda, (x, y), benda); return o


def tajam(im, w):
    """Kecilkan benda tanpa tepi buram, lalu beri garis tepi seperti tokohnya."""
    h = round(im.height * w / im.width); k = im.resize((w, h), Image.BOX); d = np.asarray(k).copy(); ada = d[..., 3] > 120
    d[..., 3] = ada * 255; o = np.zeros((h + 2, w + 2, 4), np.uint8); m = np.pad(ada, 1)
    luar = m.copy(); luar[1:] |= m[:-1]; luar[:-1] |= m[1:]; luar[:, 1:] |= m[:, :-1]; luar[:, :-1] |= m[:, 1:]
    o[luar] = (*G, 255); o[1:-1, 1:-1][ada] = d[ada]; return Image.fromarray(o)


def tunduk(im, dy=0):
    """Mata menunduk: tinggal garis kelopaknya."""
    d = np.asarray(bingkai(im)).copy(); kulit = warna_kulit(im)
    for a, b in ((12, 17), (23, 28)): d[19 + dy:24 + dy, a:b] = kulit; d[22 + dy, a:b] = (*G, 255); d[21 + dy, a if a < 20 else b - 1] = (*G, 255)
    return Image.fromarray(d)


def mushaf(im):
    k = tajam(buka("kitab-hijau"), 20); g = tempel(tekuk(tunduk(im)), k, 9, 31); d = np.asarray(g).copy(); k = warna_kulit(im); kepal(d, 8, 39, k); kepal(d, 28, 39, k); return Image.fromarray(d)


def gelas(im):
    """Gelas diangkat, pipi merah, mata sayu."""
    s = Image.open(OUT / "gelas.png").convert("RGBA"); w = s.width // 2; b = tajam(s.crop((0, 0, w, s.height)).crop(s.crop((0, 0, w, s.height)).getbbox()), 7)
    d = np.asarray(lengan(tanpa_lengan(tunduk(im), "ka"), [(26, 33), (30, 34)], warna_kulit(im), False)).copy()
    for x in (11, 26): d[24, x:x + 3] = (226, 104, 92, 255)
    g = Image.fromarray(d); g.paste(b, (31, 26), b); d = np.asarray(g).copy(); kepal(d, 31, 32, warna_kulit(im)); return Image.fromarray(d)


def hp(im):
    """Menunduk menatap layar HP."""
    d = np.asarray(tekuk(tunduk(im, -3), 38)).copy()
    d[30:42, 15:25] = (*G, 255); d[31:41, 16:24] = (52, 60, 78, 255); d[31, 18:22] = (120, 200, 250, 255); d[33:35, 18:22] = (30, 34, 46, 255)     # punggung HP
    k = warna_kulit(im); kepal(d, 12, 37, k); kepal(d, 24, 37, k); return Image.fromarray(d)


def makanan(im):
    """Membawa bungkusan makanan untuk orang lain."""
    d = np.asarray(tekuk(im)).copy(); y, x = np.mgrid[:50, :40]
    m = ((x - 20) / 8.5) ** 2 + ((y - 37) / 5.5) ** 2 < 1; t = ((x - 20) / 9.6) ** 2 + ((y - 37) / 6.6) ** 2 < 1
    d[t] = (*G, 255); d[m] = (236, 196, 112, 255); d[m & (y > 38)] = (206, 158, 82, 255); d[m & (y < 34)] = (250, 222, 150, 255)
    d[28:32, 17:24] = (*G, 255); d[29:32, 18:20] = (250, 222, 150, 255); d[29:32, 21:23] = (236, 196, 112, 255); d[31:33, 19:22] = (180, 84, 70, 255)
    k = warna_kulit(im); kepal(d, 9, 38, k); kepal(d, 27, 38, k); return Image.fromarray(d)


KAIN, KAIN2, KAIN3 = (240, 232, 214), (222, 210, 190), (200, 186, 168)


def badan_samping():
    """Badan umat tampak samping tanpa lengan yang menggantung."""
    d = np.asarray(bingkai(u("5b"))).copy(); d[:28] = 0; d[28:31, 20:] = 0
    d[28:31, 14:26] = (*KAIN, 255); d[28:31, 26:28] = (*G, 255); d[28, 26:28] = 0
    d[31:40, 14:20] = (*KAIN, 255); d[32:40, 13] = (*KAIN, 255); d[29:40, 14] = (*KAIN2, 255); d[33:40, 13] = (*KAIN2, 255)
    t = d[..., :3].astype(int).mean(-1); kain = (d[..., 3] > 0) & (np.arange(50)[:, None] < 46) & (d[..., 0] > 180)
    d[kain, :3] = np.where((t > 200)[..., None], KAIN, KAIN3)[kain]; d[31:46, 12:14][d[31:46, 12:14, 0] > 180] = (*KAIN2, 255); return d


def kepala_samping(kulit, rambut, janggut, teriak):
    """Kepala samping dari Asep: jambulnya dirapikan, dahinya terbuka, alis menukik, mulut terbuka."""
    d = np.asarray(bingkai(buka("asep-samping"))).copy(); d[29:] = 0; y, x = np.mgrid[:50, :40]
    r, g, b = (d[..., i].astype(int) for i in range(3)); ada = d[..., 3] > 0; t = d[..., :3].astype(int).mean(-1)
    kul = ada & (r > 130) & (r - b > 34); hit = ada & ~kul & (y < 27) & (x < 24) & (t > 32) | (ada & (y < 9) & (t > 36))
    dasar = np.array((240, 176, 128.)); d[kul, :3] = np.clip(d[kul, :3] / dasar * np.array(kulit[:3], float), 0, 255)
    d[hit, :3] = np.clip(np.array(rambut) * (t[hit] / 52)[:, None], 0, 255)
    k = (*[int(c) for c in kulit[:3]], 255); redup = (*[int(c * .82) for c in kulit[:3]], 255)
    d[2:4, :14] = 0; d[4:7, :10] = 0; d[3, 14] = (*G, 255)
    for yy, L in zip(range(2, 9), (23, 26, 27, 28, 29, 29, 29)): d[yy, L + 1:] = 0; d[yy, L] = (*G, 255)      # ujung poni dibuang
    d[9:15, 22:30] = k; d[9:15, 30:] = 0; d[9:15, 29] = (*G, 255); d[9, 20:29] = (*(int(c * .7) for c in rambut), 255); d[10, 22:29] = redup
    d[20:23, 22:25] = k; d[15, 22:28] = k                                                                     # pipi merah dan alis lama
    for xx, yy in ((21, 13), (22, 13), (23, 13), (23, 14), (24, 14), (25, 14), (25, 15), (26, 15), (27, 15), (27, 16)): d[yy, xx] = (*G, 255)
    d[23:27, 25:29] = k
    if janggut:
        m = (d[..., 3] > 0) & kul & (((y >= 23) & (x >= 18)) | ((y >= 18) & (x >= 18) & (x < 20)) | ((y == 22) & (x >= 25) & (x < 29)))
        d[m] = (*rambut, 255); d[m & (y > 26)] = (*(int(c * .72) for c in rambut), 255)
    if teriak: d[22:27, 25:30] = (*G, 255); d[23:26, 26:30] = (150, 48, 52, 255); d[23, 26:30] = (246, 238, 226, 255); d[22:27, 30] = 0
    else: d[24, 25:30] = (*G, 255)
    return d


def tengkar(contoh, rambut, janggut, mirip):
    """Dua bingkai samping: berteriak sambil menuding, lalu menahan mulut dengan tangan sedikit turun."""
    kulit = warna_kulit(contoh); hasil = []
    for teriak in (True, False):
        d = badan_samping(); h = kepala_samping(kulit, rambut, janggut, teriak); m = h[..., 3] > 0; d[m] = h[m]
        im = Image.fromarray(d); dr = ImageDraw.Draw(im); a = 0 if teriak else 2; k = (*[int(c) for c in kulit[:3]], 255)
        dr.line([(18, 34), (29, 32 + a)], fill=(*G, 255), width=6); dr.line([(18, 34), (28, 32 + a)], fill=(*KAIN, 255), width=4)
        dr.rectangle([15, 32, 18, 35], fill=(*KAIN, 255)); dr.line([(18, 36), (25, 35 + a)], fill=(*KAIN3, 255), width=1)
        dr.rectangle([29, 29 + a, 34, 34 + a], fill=(*G, 255)); dr.rectangle([30, 30 + a, 33, 33 + a], fill=k); dr.line([(30, 33 + a), (33, 33 + a)], fill=(*[int(c * .84) for c in kulit[:3]], 255))
        dr.rectangle([34, 29 + a, 37, 31 + a], fill=(*G, 255)); dr.line([(33, 30 + a), (36, 30 + a)], fill=k)
        hasil.append(im.transpose(Image.FLIP_LEFT_RIGHT) if mirip else im)
    return hasil


def simpan_samping(nama, bingkai2, belakang):
    lembar(bingkai2[0], belakang, nama); o = Image.open(OUT / f"{nama}.png").convert("RGBA"); o.paste((0, 0, 0, 0), (40, 0, 80, 50)); o.paste(bingkai2[1], (40, 0)); o.save(OUT / f"{nama}.png", optimize=True)


def sujud(contoh, rambut):
    """Sujud tampak samping, menghadap kanan (60x50): dahi, telapak tangan, lutut, dan ujung kaki di tanah, pinggul paling tinggi."""
    kulit = warna_kulit(contoh); k = (*[int(c) for c in kulit[:3]], 255); redup = (*[int(c * .82) for c in kulit[:3]], 255)
    h = kepala_samping(kulit, rambut, False, False)
    h[16:22, 22:28] = k; h[13:17, 21:28] = k; h[19, 23:27] = (*G, 255); h[23:27, 25:29] = k; h[24, 27:29] = redup   # mata terpejam, wajah tenang
    h = Image.fromarray(h); h = h.crop(h.getbbox()).rotate(-90, expand=True); h = tajam(h, 21)
    o = Image.new("RGBA", (60, 50)); dr = ImageDraw.Draw(o)
    def bentuk(titik, isi):
        m = Image.new("1", (60, 50)); ImageDraw.Draw(m).polygon(titik, fill=1); a = np.asarray(m); t = a.copy()
        for ax, g in ((0, 1), (0, -1), (1, 1), (1, -1)): t |= np.roll(a, g, ax)
        d = np.asarray(o).copy(); d[t] = (*G, 255); d[a] = (*isi, 255); o.paste(Image.fromarray(d)); return a
    # Telapak kaki tegak bertumpu pada jari.
    bentuk([(4, 41), (7, 40), (8, 47), (5, 48), (2, 48)], k[:3]); dr.line([(3, 48), (6, 48)], fill=redup)
    # Kain: betis di tanah, paha tegak, pinggul di atas, punggung menurun ke bahu.
    a = bentuk([(8, 42), (9, 35), (12, 29), (17, 26), (22, 26), (28, 29), (35, 34), (39, 38), (38, 43), (33, 43), (27, 41), (25, 48), (8, 48)], KAIN)
    d = np.asarray(o).copy(); y, x = np.mgrid[:50, :60]
    d[a & (y > 44)] = (*KAIN2, 255); d[a & (y - 25 > (38 - x) * .9 + 4) & (x > 24)] = (*KAIN2, 255)
    d[a & (np.abs((x - 12) - (y - 36) * .9) < .7) & (y > 35) & (y < 45)] = (*KAIN3, 255); d[a & (y == 44) & (x > 10)] = (*KAIN3, 255)
    d[a & (np.abs((x - 24) + (y - 38) * .5) < .6) & (y > 32) & (y < 43)] = (*KAIN3, 255); o = Image.fromarray(d); dr = ImageDraw.Draw(o)
    o.paste(h, (37, 50 - h.height), h)
    # Lengan dekat: dari bahu turun, telapak rata di tanah di samping kepala.
    dr.line([(34, 37), (32, 45)], fill=(*G, 255), width=7); dr.line([(34, 37), (32, 44)], fill=(*KAIN, 255), width=5); dr.line([(31, 38), (30, 45)], fill=(*KAIN3, 255))
    dr.rectangle([29, 44, 42, 49], fill=(*G, 255)); dr.rectangle([30, 45, 35, 48], fill=(*KAIN, 255)); dr.rectangle([36, 46, 41, 48], fill=k); dr.line([(36, 48), (41, 48)], fill=redup)
    o.save(OUT / "sujud-pose.png", optimize=True)


def doa():
    """Kakek berdoa tampak samping: kepala menunduk, kedua telapak menengadah di depan dada."""
    a = np.asarray(bingkai(u("5b"))); kulit = warna_kulit(u("5b")); k = (*[int(c) for c in kulit[:3]], 255); redup = (*[int(c * .82) for c in kulit[:3]], 255); hasil = []
    TELAPAK = ("......GG.", "..GG.GkkG", ".GkGGkkkG", ".GkkkkkG.", "GkkkkkrG.", "GkkkkrG..", "GrrrrG...", ".GGGG....")           # menengadah, jari terangkat
    for naik in (0, 1):
        d = badan_samping()
        def telapak(x0, y0):
            for j, baris in enumerate(TELAPAK):
                for i, c in enumerate(baris):
                    if c != "." and x0 + i < 40: d[y0 + j, x0 + i] = {"G": (*G, 255), "k": k, "r": redup}[c]
        telapak(30, 25 - naik)
        m = Image.new("1", (40, 50)); dr = ImageDraw.Draw(m); dr.line([(18, 33), (21, 37)], fill=1, width=4); dr.line([(21, 37), (28, 33 - naik)], fill=1, width=4)
        isi = np.asarray(m); tepi = isi.copy(); badan = d[..., 3] > 0; badan[:, 27:] = False
        for ax, g in ((0, 1), (0, -1), (1, 1), (1, -1)): tepi |= np.roll(isi, g, ax)
        d[tepi & badan] = (*KAIN3, 255); d[tepi & ~badan] = (*G, 255); d[isi] = (*KAIN, 255); telapak(27, 27 - naik); im = Image.fromarray(d)
        d = np.asarray(im).copy(); h = a.copy(); h[28:, :20] = 0; h[30:] = 0; h[14:18, 22:26] = k; h[16, 22:26] = (*G, 255); h[11:14, 22:27] = k; h[12, 22:27] = (150, 146, 146, 255)
        g = np.zeros_like(h); g[1:, 1:] = h[:-1, :-1]; m = g[..., 3] > 0; d[m] = g[m]; hasil.append(Image.fromarray(d))
    return hasil


def tanpa_lengan(im, sisi="ki ka"):
    """Lengan yang menggantung dibuang, tepi badannya ditutup lagi."""
    d = np.asarray(bingkai(im)).copy()
    if "ki" in sisi: d[32:45, :12] = 0; d[33:45, 12] = (*G, 255); d[31, :12] = 0; d[34:44, 13] = (*KAIN2, 255)
    if "ka" in sisi: d[32:45, 28:] = 0; d[33:45, 27] = (*G, 255); d[31, 28:] = 0; d[34:44, 26] = (*KAIN2, 255)
    return Image.fromarray(d)


def lengan(im, titik, kulit, tangan=True):
    """Lengan bebas lewat beberapa titik, berlengan baju dan bertepi seperti badannya, dengan kepalan di ujung."""
    k = tuple(int(c) for c in kulit[:3]); m = Image.new("1", (40, 50)); dr = ImageDraw.Draw(m)
    for a, b in zip(titik, titik[1:]): dr.line([a, b], fill=1, width=4); dr.ellipse([b[0] - 1.6, b[1] - 1.6, b[0] + 1.6, b[1] + 1.6], fill=1)
    x, y = titik[-1]; t = Image.new("1", (40, 50)); ImageDraw.Draw(t).rectangle([x - 2, y - 2, x + 2, y + 2], fill=1)
    isi, tg = np.asarray(m).copy(), np.asarray(t).copy() & tangan; semua = isi | tg; tepi = semua.copy()
    for ax, g in ((0, 1), (0, -1), (1, 1), (1, -1)): tepi |= np.roll(semua, g, ax)
    d = np.asarray(im).copy(); d[tepi] = (*G, 255); d[isi] = (*KAIN, 255); d[isi & ~np.roll(isi, 1, 1)] = (*KAIN2, 255)
    if tangan: d[tg] = (*k, 255); d[tg & (np.arange(50)[:, None] == y + 2)] = (*(int(c * .82) for c in k), 255)
    return Image.fromarray(d)


def mulut(im, y=0):
    """Senyum lebar untuk kamera."""
    d = np.asarray(im).copy(); a = 25 + y; d[a:a + 3, 17:23] = (*G, 255); d[a + 1, 18:22] = (150, 48, 52, 255); d[a, 18:22] = (246, 238, 226, 255); d[a + 2, 17] = d[a - 1, 17]; d[a + 2, 22] = d[a - 1, 22]
    return Image.fromarray(d)


def alis(im, marah, g=0):
    """Alis menukik (marah) atau terangkat di tengah (cemas)."""
    d = np.asarray(im).copy(); k = d[14 + g, 20].copy(); d[16 + g:18 + g, 11:18] = k; d[16 + g:18 + g, 22:29] = k
    for i in range(5):
        y = g + (15 + round(i * .6) if marah else 17 - round(i * .5))
        d[y:y + 2, 12 + i] = (*G, 255); d[y:y + 2, 27 - i] = (*G, 255)
    return Image.fromarray(d)


def keringat(im, y=0):
    d = np.asarray(im).copy()
    for x, yy in ((29, 14 + y), (12, 11 + y)): d[yy:yy + 3, x] = (150, 210, 246, 255); d[yy + 2, x - 1] = (150, 210, 246, 255)
    return Image.fromarray(d)


def terangkat(im, k):
    """Lengan kanan terangkat, yang kiri tetap turun."""
    return Image.fromarray(angkat(np.asarray(tanpa_lengan(im, "ka")), KAIN, KAIN2, G, tuple(int(c) for c in k[:3]), tuple(int(c * .82) for c in k[:3])))


def joget(im):
    """Terus berjoget: tangan bergantian ke atas, badannya melonjak, wajah lelah tapi tetap tersenyum."""
    k = warna_kulit(im); hasil = []
    for y in (0, 2):
        g = terangkat(keringat(mulut(alis(bingkai(im), False, 2), 3), y), k)
        hasil.append(g.transpose(Image.FLIP_LEFT_RIGHT) if y else g)
    d = np.asarray(hasil[1]).copy(); d[:45] = np.concatenate([d[1:45], d[44:45]]); hasil[1] = Image.fromarray(d); return hasil


def tripod():
    """HP di tripod dengan lampu cincin, dilihat dari belakang agak menyamping."""
    o = Image.new("RGBA", (22, 44)); dr = ImageDraw.Draw(o); g = (*G, 255)
    for x in (3, 11, 19): dr.line([(11, 26), (x, 42)], fill=g, width=3)
    for x in (4, 11, 18): dr.line([(11, 27), (x, 41)], fill=(112, 116, 134, 255))
    dr.ellipse([0, 0, 21, 21], fill=g); dr.ellipse([1, 1, 20, 20], fill=(255, 246, 214, 255)); dr.ellipse([3, 3, 18, 18], outline=(255, 226, 150, 255)); dr.ellipse([4, 4, 17, 17], fill=g); dr.ellipse([5, 5, 16, 16], fill=(0, 0, 0, 0))
    dr.rectangle([10, 17, 12, 28], fill=g); dr.rectangle([7, 4, 14, 17], fill=g); dr.rectangle([8, 5, 13, 16], fill=(58, 66, 88, 255)); dr.rectangle([9, 6, 10, 7], fill=(150, 210, 246, 255)); dr.point((13, 5), fill=(236, 70, 70, 255))
    o.save(OUT / "tripod.png", optimize=True)


def judi(im):
    """Memutar slot di HP, matanya merah karena kurang tidur."""
    k = warna_kulit(im); hasil = []; W1, W2, W3 = (226, 62, 66, 255), (76, 168, 96, 255), (240, 176, 52, 255)

    def simbol(dr, x, c):                                                                             # angka 7, permata, koin
        if c == W1: dr.line([(x + 1, 35), (x + 3, 35)], fill=c); dr.point([(x + 3, 36), (x + 2, 37), (x + 2, 38), (x + 1, 39)], fill=c)
        elif c == W2: dr.polygon([(x + 2, 35), (x + 4, 37), (x + 2, 39), (x, 37)], fill=c)
        else: dr.ellipse([x + 1, 35, x + 4, 39], fill=c); dr.point((x + 2, 36), fill=(255, 240, 190, 255))
    for baris in ((W1, W1, W2), (W3, W2, W1)):
        d = np.asarray(alis(bingkai(im), False)).copy(); d[23, 13:17] = d[23, 23:27] = (*[int(c * .62) for c in k[:3]], 255)
        for x in (13, 26): d[21:23, x] = (236, 120, 116, 255)
        g = Image.fromarray(d); dr = ImageDraw.Draw(g)
        dr.rectangle([8, 31, 31, 43], fill=(*G, 255)); dr.rectangle([9, 32, 30, 42], fill=(240, 190, 72, 255)); dr.rectangle([10, 33, 29, 41], fill=(150, 36, 58, 255))
        for i, c in enumerate(baris): x = 11 + i * 6; dr.rectangle([x, 34, x + 5 - (i == 2), 40], fill=(255, 250, 236, 255)); simbol(dr, x, c)
        for i in (16, 22): dr.line([(i, 34), (i, 40)], fill=(150, 36, 58, 255))
        d = np.asarray(g).copy(); kepal(d, 6, 38, k); kepal(d, 30, 38, k); hasil.append(Image.fromarray(d))
    return hasil


def setang(im):
    """Masih memegang setang motor, badannya oleng ke kiri dan kanan."""
    k = warna_kulit(im); hasil = []
    for m in (1, -1):
        g = alis(tanpa_lengan(im), True); dr = ImageDraw.Draw(g); G1 = (*G, 255); A, B, C = (4, 36 + m), (20, 38), (35, 36 - m)
        for x, y, arah in ((5, 28 + m, 1), (34, 28 - m, -1)):                                     # spion
            dr.line([(x + 2 * arah, y + 2), (x + 5 * arah, y + 9)], fill=G1, width=2); dr.ellipse([x - 4, y - 3, x + 4, y + 3], fill=G1); dr.ellipse([x - 3, y - 2, x + 3, y + 2], fill=(150, 196, 222, 255)); dr.line([(x - 1, y - 1), (x + 1, y - 1)], fill=(226, 244, 252, 255))
        g = lengan(lengan(g, [(14, 33), (8, 34 + m)], k, False), [(26, 33), (31, 34 - m)], k, False); dr = ImageDraw.Draw(g)
        dr.line([A, B, C], fill=G1, width=5); dr.line([A, B, C], fill=(126, 132, 152, 255), width=2)
        dr.ellipse([13, 33, 26, 45], fill=G1); dr.ellipse([14, 34, 25, 44], fill=(188, 52, 58, 255)); dr.ellipse([15, 35, 24, 43], fill=(255, 238, 170, 255)); dr.ellipse([17, 36, 20, 39], fill=(255, 252, 232, 255))
        d = np.asarray(g).copy(); kepal(d, 5, 34 + m, k); kepal(d, 31, 34 - m, k); hasil.append(Image.fromarray(d))
    return hasil


def selfie(im):
    """Satu tangan mengangkat HP; lampu kilatnya menyala berulang."""
    k = warna_kulit(im); hasil = []
    for kilat in (0, 1):
        g = terangkat(mulut(bingkai(im)), k); dr = ImageDraw.Draw(g)
        dr.rectangle([32, 10, 38, 21], fill=(*G, 255)); dr.rectangle([33, 11, 37, 21], fill=(196, 120, 176, 255)); dr.rectangle([33, 12, 35, 14], fill=(*G, 255)); dr.point((34, 13), fill=(170, 214, 240, 255))
        dr.line([(32, 22), (36, 22)], fill=(*(int(c) for c in k[:3]), 255))                       # jari di depan HP
        if kilat: dr.line([(36, 7), (36, 17)], fill=(255, 255, 255, 255)); dr.line([(32, 12), (39, 12)], fill=(255, 255, 255, 255)); dr.rectangle([35, 11, 37, 13], fill=(255, 246, 190, 255))
        hasil.append(g)
    return hasil


if __name__ == "__main__":
    dua = lambda n: buka(f"umat2-{n}")
    simpan_samping("joget", joget(dua("3")), dua("3k")); tripod(); simpan_samping("judi", judi(kepala(buka("teman2"), u("3"), 30)), u("1b"))
    simpan_samping("setang", setang(dua("2")), dua("2k")); simpan_samping("selfie", selfie(dua("6")), dua("6k"))
    lembar(uang(u("3")), u("1"), "uang")
    lembar(mushaf(u("4b")), u("2b"), "mushaf"); lembar(gelas(u("3b")), u("1b"), "peminum")
    lembar(hp(buka("umat2-1")), buka("umat2-1k"), "hp"); lembar(makanan(u("4")), u("2"), "makanan")
    simpan_samping("tengkar1", tengkar(buka("umat2-4"), (44, 42, 52), True, False), buka("umat2-4k"))
    simpan_samping("tengkar2", tengkar(u("3b"), (78, 54, 50), False, True), u("1b"))
    sujud(u("3c"), (70, 52, 52))
    simpan_samping("doa", doa(), u("1b"))
