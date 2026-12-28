"""Aset alam Hisab: ruang catatan, dipotong dan ditata dari mockup/gt/hisab.png. Tokoh yang menagih memakai kepala aslinya di atas kain putih.
Pakai: python tools/aset_hisab.py"""
import random
import numpy as np
from PIL import Image, ImageDraw
from aset_klub import AKAR, OUT, bingkai, buka
import aset_baats as B

S = Image.open(AKAR / "mockup/gt/hisab.png").convert("RGBA")
rak = S.crop((121, 0, 181, 92)); lengkung = S.crop((200, 0, 280, 101)); tiang = S.crop((181, 0, 200, 94))
GELAP = (20, 34, 56, 255); EMAS = (96, 90, 82, 255)


def lantai(w, h, dasar=(44, 62, 88)):
    """Lempeng batu besar berbaris seperti bata, satu warna gelap dengan beda tipis. Sengaja tidak selang-seling supaya tidak mirip lantai disko."""
    acak = random.Random(5); rng = np.random.default_rng(5); o = np.zeros((h, w, 3), float); y = 0
    dasar = np.array(dasar)
    while y < h:
        t = acak.choice((34, 40, 46)); x = -acak.randrange(50)
        while x < w:
            p = acak.randrange(62, 118); a, b = max(0, x), min(w, x + p); q = min(h, y + t)
            if b > a:
                c = dasar * acak.uniform(.93, 1.05); o[y:q, a:b] = c
                o[y:y + 1, a:b] = c * 1.13; o[y:q, a:a + 1] = c * 1.08; o[max(y, q - 2):q, a:b] = c * .74; o[y:q, max(a, b - 2):b] = c * .74
                for _ in range(acak.randrange(3, 8)):                                       # noda dan lubang kecil
                    u, v = acak.randrange(a, b), acak.randrange(y, q); o[v:min(v + 1, q), u:min(u + acak.randrange(1, 5), b)] *= acak.choice((.88, 1.09))
                if acak.random() < .3 and b - a > 40:                                       # retak dari tepi lempeng
                    u, v = acak.randrange(a + 8, b - 8), y
                    while v < q - 3 and a < u < b - 2 and acak.random() < .94: o[v, u] *= .62; v += 1; u += acak.choice((-1, 0, 0, 1))
            x += p
        y += t
    # Aus dan lembap: bercak lebar yang sangat tipis.
    k = Image.fromarray((rng.random((h // 45 + 2, w // 45 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); m = np.round(np.asarray(k) / 255 * 5) / 5
    o *= (.91 + .15 * m)[..., None]
    return Image.fromarray(np.dstack([np.clip(o, 0, 255), np.full((h, w), 255)]).astype(np.uint8), "RGBA")


def dinding(o, x0, x1, y, celah=None):
    """Deretan rak setinggi 92 piksel; `celah` = (kiri, kanan) dibiarkan jadi lorong."""
    for a, b in (((x0, celah[0]), (celah[1], x1)) if celah else ((x0, x1),)):
        x = a
        while x < b: g = rak.crop((0, 0, min(60, b - x), 92)); o.paste(g, (x, y)); x += 60
        d = ImageDraw.Draw(o, "RGBA"); d.rectangle([a, y + 92, b - 1, y + 97], fill=(8, 14, 28, 110))
        for t in (a, b - 19): o.paste(tiang, (t, y))


def bingkai_emas(o, k):
    d = ImageDraw.Draw(o); d.rectangle(k, outline=EMAS); d.rectangle([k[0] + 9, k[1] + 9, k[2] - 9, k[3] - 9], outline=EMAS)


def peta():
    o = lantai(720, 540); bingkai_emas(o, (24, 116, 695, 516)); dinding(o, 0, 720, 0); o.save(OUT / "hisab1.png", optimize=True)
    o = lantai(600, 480); bingkai_emas(o, (24, 116, 575, 456)); dinding(o, 0, 600, 0); o.paste(lengkung, (260, 0))
    for x in (241, 340): o.paste(tiang, (x, 0))
    g = Image.new("RGBA", o.size); d = ImageDraw.Draw(g)
    for i in range(5): d.polygon([(272 - i * 3, 100), (328 + i * 3, 100), (372 + i * 16, 330 + i * 12), (228 - i * 16, 330 + i * 12)], fill=(255, 246, 214, 11)); o = Image.alpha_composite(o, g); g = Image.new("RGBA", o.size); d = ImageDraw.Draw(g)
    o.save(OUT / "hisab2.png", optimize=True)


def benda():
    # Mimbar besar: tatakan batunya dilebarkan dari yang ada, kitabnya tertutup lalu terbuka.
    m = np.asarray(S.crop((212, 138, 268, 201))).copy(); yy, xx = np.mgrid[:63, :56]
    m[~(((xx >= 2) & (xx <= 53) & (yy >= 3) & (yy <= 61)) & ~((yy > 37) & ((xx < 3) | (xx > 52))))] = 0
    batu = m.copy(); batu[4:30, 6:50] = batu[31:32, 28:29]; a = Image.fromarray(batu); dudukan = Image.new("RGBA", (112, 63))
    dudukan.paste(a.crop((0, 0, 18, 63)), (0, 0)); dudukan.paste(a.crop((38, 0, 56, 63)), (94, 0)); dudukan.paste(a.crop((18, 0, 38, 63)).resize((76, 63), 0), (18, 0))
    o = Image.new("RGBA", (224, 76))
    for i in range(2):
        g = Image.new("RGBA", (112, 76)); g.paste(dudukan, (0, 13), dudukan); d = ImageDraw.Draw(g)
        d.rectangle([12, 6, 99, 44], fill=(62, 34, 30, 255)); d.rectangle([13, 7, 98, 41], fill=(112, 66, 46, 255)); d.line([(13, 7), (98, 7)], fill=(156, 100, 68, 255))
        if i:
            for x0, x1 in ((16, 54), (57, 95)):
                d.rectangle([x0, 4, x1, 38], fill=(196, 160, 112, 255)); d.rectangle([x0, 3, x1, 35], fill=(250, 238, 204, 255))
                for y in range(9, 32, 4): d.line([(x0 + 5, y), (x1 - 5 - y % 7, y)], fill=(206, 172, 122, 255))
            d.rectangle([54, 4, 57, 38], fill=(198, 166, 120, 255))
        else:
            d.rectangle([17, 11, 94, 37], outline=(206, 160, 84, 255)); d.rectangle([20, 14, 91, 34], outline=(150, 104, 58, 255)); d.polygon([(55, 17), (63, 24), (55, 31), (47, 24)], fill=(222, 178, 94, 255)); d.polygon([(55, 20), (59, 24), (55, 28), (51, 24)], fill=(112, 66, 46, 255))
        o.paste(g, (112 * i, 0))
    o.save(OUT / "mimbar.png", optimize=True)
    # Kitab terbuka dari dekat, dan satu lembar yang dibalik.
    W, H = 420, 174; o = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(o)
    d.rounded_rectangle([0, 0, W - 1, H - 1], 5, fill=(44, 24, 24, 255)); d.rounded_rectangle([2, 2, W - 3, H - 4], 4, fill=(112, 66, 46, 255)); d.line([(6, 3), (W - 7, 3)], fill=(156, 100, 68, 255))
    for x in (4, W - 18):
        for y in (4, H - 19): d.rectangle([x, y, x + 13, y + 13], outline=(214, 170, 88, 255)); d.rectangle([x + 4, y + 4, x + 9, y + 9], fill=(214, 170, 88, 255))
    for k, w in enumerate(((150, 116, 82), (196, 160, 112), (224, 196, 148))): d.rectangle([8 + k, 7 + k, W - 9 - k, H - 7 - k], fill=(*w, 255))
    rng = np.random.default_rng(3)
    def kertas(w, h, kiri):
        x = np.arange(w)[::-1] if kiri else np.arange(w); q = np.ones((h, w, 1)) * np.array((250, 238, 206.0)); gelap = np.clip(1 - x / 26, 0, 1); q *= (1 - .3 * np.round(gelap * 6) / 6)[None, :, None]
        n = Image.fromarray((rng.random((h // 14 + 2, w // 14 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC); q *= (.965 + .05 * np.round(np.asarray(n) / 255 * 4) / 4)[..., None]
        q[:, -1 if not kiri else 0] *= .86; q[-1] *= .86
        return Image.fromarray(np.dstack([np.clip(q, 0, 255), np.full((h, w), 255)]).astype(np.uint8), "RGBA")
    o.paste(kertas(199, H - 20, True), (11, 9)); o.paste(kertas(199, H - 20, False), (210, 9)); d.line([(210, 9), (210, H - 12)], fill=(150, 116, 82, 255)); o.save(OUT / "kitab-besar.png", optimize=True)
    kertas(199, H - 20, False).save(OUT / "lembaran.png", optimize=True)
    # Kitab saja, untuk diterima Asep.
    k = m.copy(); k[29:] = 0; k[:, :5] = 0; k[:, 51:] = 0; Image.fromarray(k).crop((4, 2, 52, 30)).save(OUT / "kitab.png", optimize=True)


IKON = {
 "tangan": ["...#.#.....", "...#.#.#...", ".#.#.#.#...", ".#.#.#.#...", ".#######.#.", ".#######.#.", ".#########.", ".########..", "..#######..", "...#####...", "...#####..."],
 "kaki":   ["..####.....", "..####.....", "..####.....", "..####.....", "..####.....", "..#####....", "..#######..", "..#########", "..#########", "..#########", "..########."],
 "lisan":  ["...........", "..##...##..", ".####.####.", "###########", "#.........#", "##.......##", ".##.###.##.", ".#########.", "..#######..", "....###....", "..........."],
 "telinga":["...#####...", "..##...##..", ".##..#..##.", ".#..###..#.", ".#.##.#..#.", "....#.#.##.", "...##..##..", "...#..##...", "...#.##....", "...###.....", "...##......"],
 "mata":   ["...........", "...........", "...#####...", "..##...##..", ".##.###.##.", "##.##.##.##", ".##.###.##.", "..##...##..", "...#####...", "...........", "..........."],
}
WARNA = {"tangan": (255, 196, 92), "kaki": (142, 220, 130), "lisan": (255, 140, 120), "telinga": (206, 160, 255), "mata": (120, 200, 255)}


def saksi():
    o = Image.new("RGBA", (30 * 5, 30)); yy, xx = np.mgrid[:30, :30]; r = np.hypot(xx - 14.5, yy - 14.5)
    for i, (n, w) in enumerate(WARNA.items()):
        a = np.zeros((30, 30, 4), np.uint8); w = np.array(w)
        for batas, k, alfa in ((14.6, 1, 46), (12.6, 1, 96), (10.4, .52, 255), (9.2, .36, 255)): m = r < batas; a[m, :3] = w * k; a[m, 3] = alfa
        for y, b in enumerate(IKON[n]):
            for x, c in enumerate(b):
                if c == "#": a[y + 9, x + 9] = (*np.minimum(w + 70, 255), 255)
        o.paste(Image.fromarray(a), (30 * i, 0))
    o.save(OUT / "saksi.png", optimize=True)
    o = Image.new("RGBA", (28, 14)); yy, xx = np.mgrid[:14, :14]; r = np.hypot(xx - 6.5, yy - 6.5)
    for i, (luar, isi, inti) in enumerate((((255, 214, 120), (255, 236, 170), (255, 255, 240)), ((40, 20, 46), (24, 12, 30), (96, 40, 76)))):
        a = np.zeros((14, 14, 4), np.uint8)
        for batas, w, alfa in ((7, luar, 60), (5.2, luar, 130), (3.8, isi, 255), (1.8, inti, 255)): m = r < batas; a[m, :3] = w; a[m, 3] = alfa
        o.paste(Image.fromarray(a), (14 * i, 0))
    o.save(OUT / "pijar.png", optimize=True)


def penagih():
    u = lambda k: buka(f"umat-{k}")
    lembar = lambda n: bingkai(Image.open(OUT / f"{n}.png").convert("RGBA").crop((0, 0, 40, 50)))
    for n, badan, belakang, rambut in (("bartender", "3", "1", (46, 40, 46)), ("tamu1", "3b", "1b", (40, 38, 50)), ("tamu3", "3", "1", (74, 48, 36)), ("tamu5", "3b", "1b", (150, 70, 40)), ("tamu6", "3b", "1b", (92, 62, 46)), ("kakek", "3", "1", (52, 50, 56)), ("anak", "3b", "1b", (46, 44, 44)), ("bos", "3", "1", (206, 140, 98))):
        B.lembar(B.kepala(lembar(n), u(badan)), B.warna_rambut(u(belakang), rambut), f"{n}-putih")
    # Tamu 3 berkulit gelap: tangan, kaki, leher, dan telinganya disamakan dengan wajahnya.
    p = OUT / "tamu3-putih.png"; q = np.asarray(Image.open(p).convert("RGBA")).astype(float); r, g, b = q[..., 0], q[..., 1], q[..., 2]
    kulit = (q[..., 3] > 0) & (r > 120) & (r > g) & (g >= b * .9) & ((r - b) > r * .3); kulit[:28, :80] = False
    q[kulit, :3] = q[kulit, :3] * (.56, .52, .55); Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)).save(p, optimize=True)
    # Tamu 1 berambut panjang: dari belakang pun rambutnya sampai ke bahu.
    p = OUT / "tamu1-putih.png"; q = np.asarray(Image.open(p).convert("RGBA")).copy()
    for k in range(2, q.shape[1] // 40):
        f = q[:, 40 * k:40 * k + 40]; isi = np.nonzero(f[16, :, 3])[0]
        if len(isi):
            x0, x1 = isi[0] + 1, isi[-1] - 1
            f[14:31, x0:x1 + 1] = (38, 36, 48, 255); f[14:31, x0:x0 + 1] = f[14:31, x1:x1 + 1] = f[30:31, x0:x1 + 1] = (22, 18, 34, 255); f[18:29, x0 + 6:x0 + 7] = f[16:28, x1 - 7:x1 - 6] = (54, 52, 68, 255)
    Image.fromarray(q).save(p, optimize=True)


def menoleh():
    """Asep tetap menghadap depan, hanya kepalanya yang menoleh: badan depan dipasangi kepala tampak samping."""
    a = Image.open(OUT / "asep-putih.png").convert("RGBA"); depan, samping = (a.crop((40 * i, 0, 40 * i + 40, 50)) for i in (0, 7))
    o = Image.new("RGBA", (40, 50)); badan = depan.crop((0, 30, 40, 50)); o.paste(badan, (0, 30), badan)
    kepala = samping.crop((0, 0, 40, 28)); o.paste(kepala, (0, 2), kepala); o.save(OUT / "menoleh.png", optimize=True)


if __name__ == "__main__":
    peta(); benda(); saksi(); penagih(); menoleh()
