"""Aset adegan klub, seluruhnya dipotong dan ditata dari mockup/gt (tanpa gambar baru).
Pakai: python tools/aset_klub.py  -> public/assets/gt/"""
from pathlib import Path
import numpy as np
from PIL import Image

AKAR = Path(__file__).resolve().parent.parent
GT, OUT = AKAR / "mockup/gt", AKAR / "public/assets/gt"
buka = lambda n: Image.open(GT / f"{n}.png").convert("RGBA")


def peta():
    """Klub asli 16x9 ubin dilebarkan jadi 24x14 ubin supaya kamera bisa mengikuti Asep. Semua geser kelipatan 30."""
    a = buka("klub"); W, H, X = 720, 420, 120
    o = Image.new("RGBA", (W, H)); lantai = a.crop((390, 150, 420, 180))
    def salin(kotak, x, y, balik=False):
        g = a.crop(kotak); o.paste(g.transpose(0) if balik else g, (x, y))
    for y in range(60, H, 30):
        for x in range(0, W, 30): o.paste(lantai, (x, y))
    for x, biru in ((0, 0), (30, 1), (60, 0), (90, 1), (600, 1), (630, 0), (660, 1), (690, 0)):
        salin((0, 0, 30, 60), x, 0)
        if biru: salin((390, 0, 418, 42), x, 0)
    salin((420, 14, 450, 42), 30, 14); salin((420, 14, 450, 42), 660, 14)
    salin((0, 0, 480, 210), X, 0)
    salin((30, 30, 99, 74), 60, 30)                       # rak botol kedua
    salin((59, 87, 120, 118), 59, 87, True)               # meja bar disambung ke kiri
    for x in (60, 90): salin((0, 117, 30, 149), x, 117)   # kursi bar tambahan
    salin((353, 44, 452, 90), 593, 44)                    # sofa kedua
    salin((150, 210, 330, 222), 270, 210)                 # pendar lantai dansa
    for y in range(210, 360, 30): salin((210, 230, 270, 260), 330, y)
    salin((210, 210, 270, 222), 330, 210)
    for x in range(0, W, 60): salin((60, 210, 120, 270), x, 360)   # tepi bawah
    salin((210, 210, 270, 270), 330, 360); o.paste(a.crop((210, 230, 270, 260)), (330, 360))
    salin((0, 210, 60, 270), 0, 360); salin((420, 210, 480, 270), 660, 360)
    for mx, kursi in ((114, (69, 159)), (564, (519, 609))):        # dua kelompok meja
        salin((353, 62, 382, 90), mx - 1, 272)
        for k in kursi: salin((8, 117, 30, 149), k - 1, 267)
    for x, isi in ((96, True), (163, False)):                      # gelas di meja bar
        g = gelas(isi); o.paste(g, (x, 89), g)
    o.convert("RGB").save(OUT / "klub.png")


def gelas(isi):
    """Gelas dari meja klub, 7x12. `isi` = minuman kuning sawo; tanpa isi = gelas aslinya."""
    g = np.asarray(buka("klub").crop((367, 63, 374, 75))).copy()
    for y in (0, 10, 11): g[y, [0, 6]] = 0
    if isi:
        g[3:10, 1:6, :3] = (212, 134, 44); g[3, 1:6, :3] = (246, 196, 104); g[4:9, 1, :3] = (250, 214, 150); g[8:10, 2:6, :3] = (176, 98, 36)
    return Image.fromarray(g)


G, KREM, REDUP, KULIT, KULIT2 = (42, 27, 48), (244, 222, 183), (203, 162, 130), (240, 170, 122), (196, 112, 92)


def lengan(d, bahu, siku, tangan):
    """Lengan sweter dari bahu ke siku ke pergelangan, bergaris tepi gelap di luar badan dan redup di atas badan."""
    Y, X = np.mgrid[0:50, 0:40]
    def ruas(p, q, tebal):
        p, q = np.array(p, float), np.array(q, float); v = q - p
        t = np.clip(((X - p[0]) * v[0] + (Y - p[1]) * v[1]) / max((v ** 2).sum(), 1), 0, 1)
        return np.hypot(X - p[0] - t * v[0], Y - p[1] - t * v[1]) <= tebal
    isi = ruas(bahu, siku, 2.0) | ruas(siku, tangan, 1.6)
    tepi = isi.copy()
    for ax, k in ((0, 1), (0, -1), (1, 1), (1, -1)): tepi |= np.roll(isi, k, ax)
    tepi &= ~isi; badan = (d[..., 3] > 0) & (d[..., 0] > 150)
    d[tepi & badan] = (*REDUP, 255); d[tepi & ~badan & ~((Y < 29) & (d[..., 3] > 0))] = (*G, 255)
    d[isi] = (*KREM, 255); d[isi & ~np.roll(isi, -1, 0)] = (226, 196, 158, 255)


def tangan(d, x, y):
    """Kepalan 3x3 bergaris tepi, sudutnya dibiarkan."""
    dalam = d[y - 1:y + 4, x - 1:x + 4]; sudut = dalam[[0, 0, 4, 4], [0, 4, 0, 4]].copy()
    dalam[:] = (*G, 255); dalam[[0, 0, 4, 4], [0, 4, 0, 4]] = sudut
    d[y:y + 3, x:x + 3] = (*KULIT, 255); d[y + 2, x:x + 3] = (*KULIT2, 255)


def tanpa_lengan(im, dy=0):
    """Pose samping dengan kedua lengan yang berayun dilepas. dy = 0 untuk gambar yang badannya naik satu piksel."""
    d = np.asarray(bingkai(im)).copy()
    d[30 + dy:38 + dy, 25:] = 0; d[29 + dy:38 + dy, :12] = 0; d[29 + dy:31 + dy, 12] = (*G, 255)
    d[31 + dy:38 + dy, 12] = (*G, 255); d[31 + dy:38 + dy, 13:15] = (*REDUP, 255); d[31 + dy:37 + dy, 24] = (*G, 255); d[31 + dy:35 + dy, 15:17] = (*KREM, 255)
    return d


def minum(rapat):
    """Dua pose samping: memegang gelas di depan dada, dan meneguk. Lengan digambar dari warna sweter dan kulit yang sama."""
    d0 = tanpa_lengan(Image.fromarray(rapat))
    hasil = []
    for siku, ujung, teguk in (((21, 35), (28, 34), False), ((24, 34), (30, 27), True)):
        d = d0.copy(); lengan(d, (18, 32), siku, ujung); im = Image.fromarray(d)
        if teguk:
            for y in range(15, 20): im.paste((*KULIT, 255), (23, y, 27, y + 1))
            im.paste((*G, 255), (23, 18, 27, 19)); im.paste((*KULIT2, 255), (23, 17, 24, 18))   # mata terpejam
            g = np.asarray(gelas(True).crop((0, 0, 7, 11)).rotate(90, expand=True)); m = np.zeros((11, 11, 4), np.uint8)   # mulut gelas di kiri
            for x in range(11): m[3 - x // 3:10 - x // 3, x] = g[:, x]                              # pantatnya terangkat
            m = Image.fromarray(m); im.paste(m, (28, 17), m)
            jari = (31, 24)
        else:
            g = gelas(True).crop((0, 0, 7, 11)); im.paste(g, (29, 26), g); jari = (28, 32)
        d = np.asarray(im).copy(); tangan(d, *jari); im = Image.fromarray(d)
        hasil.append(im)
    return hasil


def pucat(d, kuat, sampai=30):
    """Warna kulit wajah memudar; dahi lebih dingin."""
    a = d[:sampai, :, :3].astype(float); k = (d[:sampai, :, 3] > 0) & (a[..., 0] > 150) & (a[..., 0] - a[..., 2] > 45)
    a[k] = a[k] * (1 - kuat) + np.array((222, 200, 176)) * kuat; atas = k & (np.arange(sampai)[:, None] < 19); a[atas] = a[atas] * (.90, .92, .98)
    d[:sampai, :, :3] = a.astype(np.uint8)


def wajah(im, rasa, samping=False, dy=0):
    """Ganti ekspresi: 'takut', 'sakit' (tangan memegang dada), atau 'pingsan'. dy = geseran badan gambar itu."""
    d = tanpa_lengan(im, dy + 1) if samping and rasa == "sakit" else np.asarray(bingkai(im)).copy()
    PUTIH, MULUT, PELUH, GIGI = (255, 255, 255), (112, 42, 52), (150, 208, 244), (246, 240, 232)
    def t(warna, *titik):
        for x, y in titik: d[y + dy, x] = (*warna, 255)
    kotak = lambda x0, y0, x1, y1: [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    if samping:
        t(KULIT, *kotak(23, 14, 26, 20), *kotak(22, 21, 24, 22), (26, 24), (27, 25))
        if rasa == "takut":
            t(G, (23, 15), (24, 14), (25, 14), (26, 13), *kotak(23, 16, 26, 16)); t(PUTIH, *kotak(23, 17, 26, 20)); t(G, *kotak(25, 18, 25, 19))
            t(MULUT, *kotak(26, 24, 28, 24), (26, 25), (25, 25))
        else:
            t(G, (23, 14), (24, 14), (25, 15), (26, 15), (23, 17), (24, 18), (25, 19), (26, 19), (24, 19), (23, 20))
            t(MULUT, *kotak(25, 23, 28, 25)); t(GIGI, *kotak(26, 24, 28, 24))
        pucat(d, .28); t(PELUH, (20, 15), *kotak(20, 16, 21, 17))
    else:
        cermin = lambda *titik: [q for x, y in titik for q in ((x, y), (39 - x, y))]
        t(KULIT, *kotak(12, 16, 27, 22), *cermin(*kotak(12, 23, 13, 24)), *kotak(16, 25, 23, 26))
        if rasa == "takut":
            t(G, *cermin((12, 17), (13, 17), (13, 16), (14, 16), (15, 16), (15, 15), (16, 15), (17, 15), *kotak(13, 18, 16, 18)))
            t(PUTIH, *cermin(*kotak(13, 19, 16, 22))); t(G, *cermin(*kotak(15, 20, 15, 21)))
            t(MULUT, *kotak(18, 24, 21, 24), *kotak(17, 25, 22, 25), (17, 26), (22, 26)); t((196, 74, 78), *kotak(18, 26, 21, 26))
        elif rasa == "sakit":
            t(G, *cermin((12, 16), (13, 16), (14, 17), (15, 17), (16, 18), (17, 18), (13, 19), (14, 20), (15, 21), (16, 21), (14, 22), (13, 22), (15, 20)))
            t(MULUT, *kotak(16, 24, 23, 26)); t(GIGI, *kotak(17, 25, 22, 25)); t(MULUT, (19, 25))
        else:
            t(G, *cermin((12, 17), (13, 17), (14, 16), (15, 16), (16, 15), (17, 15), *kotak(13, 21, 16, 21), (12, 20)))
            t(MULUT, (19, 24), (20, 24), *kotak(18, 25, 21, 25), (17, 26), (22, 26))
        pucat(d, .5 if rasa == "pingsan" else .28); t(PELUH, (26, 15), *kotak(26, 16, 27, 17), (12, 22) if rasa != "takut" else (27, 18))
    if rasa == "sakit":                                # satu tangan mencengkeram dada
        q = dy + 1 if samping else dy
        if samping: lengan(d, (18, 32 + q), (20, 36 + q), (22, 34 + q)); tangan(d, 22, 32 + q)
        else:
            d[33 + q:44 + q, 27:] = 0; d[34 + q:41 + q, 27] = (*G, 255)
            lengan(d, (25, 33 + q), (28, 37 + q), (22, 36 + q)); tangan(d, 19, 34 + q)
    return Image.fromarray(d)


def bingkai(im, w=40, h=50):
    o = Image.new("RGBA", (w, h)); o.paste(im, ((w - im.width) // 2, h - im.height)); return o


def langkah(im, kiri, pinggang=40, angkat=2):
    """Satu langkah tampak depan/belakang: satu kaki diangkat, badan naik satu piksel, lengan lawannya ikut naik."""
    a = np.asarray(im).copy(); h, w = a.shape[:2]; o = np.zeros_like(a); m = w // 2
    o[:pinggang - 1] = a[1:pinggang]; o[pinggang - 1:pinggang + 1] = a[pinggang - 1:pinggang + 1]
    for sisi, naik in ((slice(0, m), angkat if kiri else 0), (slice(m, w), 0 if kiri else angkat)):
        k = a[pinggang:, sisi]; o[pinggang:h - naik, sisi] = k[naik:]
    return Image.fromarray(o)


def asep():
    depan, belakang, samping = buka("asep-depan"), buka("asep-belakang"), buka("asep-samping")
    # Samping: langkah lebar dipakai apa adanya; langkah kedua memakai kaki yang dicerminkan, dan di antaranya kaki dirapatkan.
    s = np.asarray(samping).copy(); d = np.asarray(depan); P = 39
    lebar2 = s.copy(); kaki = s[P:]; isi = np.where(kaki[..., 3].any(0))[0]; lebar2[P:] = 0
    lebar2[P:, isi[0]:isi[-1] + 1] = kaki[:, isi[0]:isi[-1] + 1][:, ::-1]
    rapat = np.zeros_like(s); rapat[:P - 1] = s[1:P]
    # Kaki rapat: satu kaki dari pose depan, tepat di bawah badan.
    kol = np.where(d[-1, :, 3] > 0)[0]; k0 = kol[0]; k1 = kol[np.where(np.diff(kol) > 1)[0][0]] + 1
    satu = d[P + 1:, k0:k1]; celana = d[P + 1:P + 2, k0 + 1:k1]; x0 = 9; y0 = s.shape[0] - 1 - satu.shape[0]
    t = rapat[y0:-1, x0:x0 + satu.shape[1]]; t[satu[..., 3] > 0] = satu[satu[..., 3] > 0]
    rapat[P - 1:y0 + 1, x0 + 1:x0 + 1 + celana.shape[1]] = celana
    L = [depan, langkah(depan, True), langkah(depan, False), belakang, langkah(belakang, True), langkah(belakang, False),
         samping, Image.fromarray(rapat), Image.fromarray(lebar2), buka("asep-panik"), buka("asep-sapa"), buka("asep-duduk"), *minum(rapat)]
    # 14-19 sakit, 20-25 takut (depan x3, samping x3), 26 pingsan. Urutannya dipakai src/game/world.ts.
    for rasa in ("sakit", "takut"): L += [wajah(L[i], rasa, i > 5, -1 if i in (1, 2, 7) else 0) for i in (0, 1, 2, 6, 7, 8)]
    L.append(wajah(depan, "pingsan"))
    o = Image.new("RGBA", (40 * len(L), 50))
    for i, g in enumerate(L): o.paste(bingkai(g), (40 * i, 0))
    o.save(OUT / "asep.png")


def warnai(nama, keluar, warna):
    """Pengunjung klub: sprite yang ada, pakaiannya diganti warna."""
    a = np.asarray(buka(nama)).astype(float).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if nama == "teman2": m = (r > 110) & (g < 75) & (b < 85)
    else: m = (r > 120) & (r - b < 62) & (g > r * .82)
    m &= (a[..., 3] > 0) & (np.arange(a.shape[0])[:, None] > 27) & (np.arange(a.shape[0])[:, None] < a.shape[0] - 5 + (nama != 'teman2'))
    t = (np.maximum(np.maximum(r, g), b) / 240)[..., None]
    a[..., :3] = np.where(m[..., None], np.clip(np.array(warna) * t, 0, 255), a[..., :3])
    if nama != "teman2":  # yang tadinya tanpa alas kaki diberi sepatu gelap
        k = a[-3:]; k[k[..., 3] > 0, :3] = k[k[..., 3] > 0, :3] * .12 + np.array((34, 26, 40))
    orang(Image.fromarray(a.astype(np.uint8)), keluar)


def orang(im, keluar):
    """Dua gambar: diam dan naik satu piksel (bernapas atau bergoyang)."""
    a = np.asarray(im); b = a.copy(); b[:34] = np.concatenate([a[1:35]]); b[34] = a[34]
    o = Image.new("RGBA", (80, 50)); o.paste(bingkai(im), (0, 0)); o.paste(bingkai(Image.fromarray(b)), (40, 0)); o.save(OUT / f"{keluar}.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True); peta(); asep()
    o = Image.new("RGBA", (14, 12)); o.paste(gelas(True), (0, 0)); o.paste(gelas(False), (7, 0)); o.save(OUT / "gelas.png")
    orang(buka("teman"), "teman"); orang(buka("bartender"), "bartender")
    for n, k, w in (("umat2-1", "tamu1", (40, 190, 190)), ("umat2-3", "tamu2", (232, 70, 150)), ("umat2-2", "tamu3", (245, 160, 50)),
                    ("umat2-5", "tamu4", (150, 90, 230)), ("umat2-6", "tamu5", (70, 130, 235)), ("teman2", "tamu6", (60, 170, 110)), ("umat2-4", "dj", (70, 66, 96))): warnai(n, k, w)
