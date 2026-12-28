"""Orang-orang yang mendahului Asep di Shirath (dipakai src/game/passers.ts) dan halaman contohnya.
Hasil: public/assets/gt/s-*.png, mockup/shirath-gerak/*.png dan satu halaman mockup/shirath-gerak.html. python tools/contoh_gerak_shirath.py"""
import base64
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
AKAR = Path(__file__).resolve().parent.parent; OUT = AKAR / "mockup/shirath-gerak"; GT = AKAR / "public/assets/gt"
def cabang(d, g, p, q, acak, lapis, dalam=5):
    """Kilat bercabang dari p ke q, dipatahkan di tengah berulang kali."""
    T = [p, q]
    for n in range(dalam):
        U = [T[0]]
        for a, b in zip(T, T[1:]): U += [((a[0] + b[0]) / 2 + g.normal(0, acak[0] / 1.75 ** n), (a[1] + b[1]) / 2 + g.normal(0, acak[1] / 1.75 ** n)), b]
        T = U
    T = [(round(x), round(y)) for x, y in T]
    for w, c in lapis: d.line(T, fill=c, width=w)
    return T
def petir():
    """Sambaran di langit: tiga bentuk, masing-masing dengan dua ranting."""
    o = Image.new("RGBA", (3 * 130, 256)); g = np.random.default_rng(12); L = ((5, (112, 96, 200, 90)), (3, (196, 190, 255, 200)), (1, (255, 255, 250, 255)))
    for f in range(3):
        a = Image.new("RGBA", (130, 256)); d = ImageDraw.Draw(a); T = cabang(d, g, (40 + f * 22, -4), (64, 254), (15, 5), L)
        for k, arah in ((9, 1), (17, -1)): p = T[k]; cabang(d, g, p, (p[0] + arah * 44, p[1] + 66), (7, 4), L[1:], 4)
        o.paste(a, (f * 130, 0))
    o.save(OUT / "s-petir.png", optimize=True)
def kilat():
    """Jejak listrik di belakang orang secepat kilat; kepalanya di kanan."""
    o = Image.new("RGBA", (4 * 340, 56)); g = np.random.default_rng(5)
    for f in range(4):
        a = Image.new("RGBA", (340, 56)); d = ImageDraw.Draw(a)
        for y0, w in ((g.integers(8, 18), 0), (g.integers(38, 48), 0), (28, 1)):
            cabang(d, g, (g.integers(0, 60), y0), (326, 28), (6, 9), (((7, (104, 88, 196, 70)),) if w else ()) + ((3, (186, 184, 255, 190)), (1, (255, 255, 246, 255))), 5)
        o.paste(a, (f * 340, 0))
    o.save(OUT / "s-kilat.png", optimize=True)
def angin():
    """Pita angin yang membungkus orangnya dari depan, menyapu ke belakang, lalu bergulung di ujung. Lembar depan dan belakang, delapan bingkai menyambung."""
    w, h = 210, 84; O = [Image.new("RGBA", (8 * w, h)) for _ in range(2)]
    PITA = ((-27, 0, 5, 0), (-9, 26, 3.4, 1), (11, 10, 4.4, 0), (25, 40, 3, 1), (-18, 54, 2.4, 0))   # tinggi, mundur, tebal, lembar
    for f in range(8):
        A = [Image.new("RGBA", (w, h)) for _ in range(2)]; D = [ImageDraw.Draw(a) for a in A]; F = f / 8 * 2 * np.pi
        for n, (tinggi, mundur, tebal, k) in enumerate(PITA):
            P = [(186 - mundur * .35 - t * (118 - mundur * .5), h / 2 + 2 + tinggi * np.sin(min(1, t * 2.4) * np.pi / 2) + 3.2 * t * np.sin(t * 7 + F + n * 1.7)) for t in np.linspace(0, 1, 260)]
            x, y = P[-1]; arah = -1 if tinggi < 0 else 1; r0 = 6 + tebal
            G = [(x - np.sin(q) * r0 * (1 - q / 9), y + arah * (r0 - np.cos(q) * r0 * (1 - q / 9)) * .8) for q in np.linspace(0, 5.2, 130)]
            J = P + G; N = len(J)
            for m, (x, y) in enumerate(J):
                t = m / N; b = max(1, tebal * np.sin(np.pi * min(1, t * 1.02 + .02)) ** .8)
                if (t * 3 - f / 8 * 1.0 + n * .37) % 1 > .86: continue   # celah kecil yang berlari ke belakang
                D[k].rectangle([round(x), round(y - b / 2), round(x) + 1, round(y + b / 2)], fill=(238, 244, 255, 255) if k == 0 else (156, 166, 202, 255))
                if k == 0 and b > 2.6: D[0].line([(round(x), round(y + b / 2)), (round(x) + 1, round(y + b / 2))], fill=(172, 188, 224, 255))
        for a, o in zip(A, O): o.paste(a, (f * w, 0))
    O[0].save(OUT / "s-angin.png", optimize=True); O[1].save(OUT / "s-angin-belakang.png", optimize=True)
def kuda():
    """Kuda dan penunggangnya dari Gemini (sumber/kuda-penunggang.jpeg, enam bingkai 3x2 di latar hijau): dikecilkan sampai kepala penunggangnya seukuran kepala Asep."""
    a = Image.open(AKAR / "mockup/gt/sumber/kuda-penunggang.jpeg").convert("RGB"); LS, TS = a.width // 3, a.height // 2; w, h = 122, 94; K = []
    for f in range(6):
        g = a.crop((f % 3 * LS, f // 3 * TS + 104, f % 3 * LS + LS, f // 3 * TS + 104 + round(LS * h / w))); n = np.asarray(g.resize((w * 5, h * 5), Image.LANCZOS)).astype(int)
        hijau = (n[..., 1] > n[..., 0] + 34) & (n[..., 1] > n[..., 2] + 34); q = np.where(hijau[..., None], np.nan, n).reshape(h, 5, w, 5, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, 25, 3)
        isi = (~np.isnan(q[..., 0])).sum(2) > 12
        import warnings
        with warnings.catch_warnings(): warnings.simplefilter("ignore"); c = np.nan_to_num(np.nanmedian(q, axis=2))
        c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) + 6)   # sisa pantulan hijau di tepi
        d = np.zeros((h, w, 4), np.uint8); d[..., :3] = c; d[..., 3] = isi * 255; K.append(d)
    o = np.concatenate(K, 1); m = o[..., 3] > 0; r = Image.fromarray(o[..., :3][m][None]).quantize(30, method=Image.MEDIANCUT, dither=0).convert("RGB"); o[..., :3][m] = np.asarray(r)[0]
    t = (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & ~m; o[t] = (44, 28, 40, 255); o[~(m | t)] = 0
    Image.fromarray(o).save(OUT / "s-kuda.png", optimize=True)
def burung():
    """Burung putih tampak samping, enam bingkai kepakan."""
    o = Image.new("RGBA", (6 * 22, 20)); G, P, B = (58, 48, 74), (255, 252, 242), (200, 196, 214)
    for f, (s1, s2) in enumerate(((-8, -5), (-6, -5), (-1, -2), (5, 3), (6, 5), (0, -1))):
        a = Image.new("RGBA", (22, 20)); d = ImageDraw.Draw(a)
        d.polygon([(9, 10), (5, 10 + s2), (12, 10)], fill=B); d.polygon([(1, 9), (5, 10), (3, 12)], fill=B); d.ellipse([5, 8, 15, 12], fill=P); d.ellipse([13, 6, 17, 10], fill=P); d.point([(18, 8), (19, 8)], fill=(236, 160, 70)); d.point((16, 7), fill=G)
        d.polygon([(7, 10), (6, 10 + s1), (9, 10 + s1), (13, 10)], fill=P); d.line([(6, 10 + s1), (9, 10 + s1)], fill=B)
        q = np.asarray(a).copy(); m = q[..., 3] > 0; t = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1); q[t & ~m] = (*G, 255); o.paste(Image.fromarray(q), (f * 22, 0))
    o.save(OUT / "s-burung.png", optimize=True)

def jalan():
    """Asep berjalan ke samping, delapan bingkai: kaki kiri dan kanan bergantian, tangan berlawanan dengan kaki, badan naik saat kedua kaki berpapasan.
    Satu putaran = 28 piksel jarak, jadi telapaknya tidak meluncur."""
    W, H, Z = 40, 50, 8; asal = Image.open(GT / "asep-putih.png").convert("RGBA").crop((280, 0, 320, 50)); kepala = np.asarray(asal)[:28]; o = Image.new("RGBA", (8 * W, H)); GARIS = (58, 34, 52)
    BAJU, CELANA, JAUH, KULIT, KULIT2 = ((250, 243, 224), (240, 230, 208), (208, 192, 164)), ((232, 220, 196), (220, 206, 180), (190, 172, 146)), ((190, 174, 152), (176, 160, 140), (152, 136, 122)), ((244, 178, 124), (232, 160, 108), (196, 118, 80)), ((190, 128, 92), (176, 114, 82), (146, 90, 68))
    y0 = np.arange(H)[:, None]
    def bagian(d, T, tebal, warna, halus=None):
        m = Image.new("L", (W * Z, H * Z)); D = ImageDraw.Draw(m)
        for (p, q), (a, b) in zip(zip(T, T[1:]), zip(tebal, tebal[1:])):
            for t in np.linspace(0, 1, 16): x, y, r = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (a + (b - a) * t) / 2; D.ellipse([(x - r) * Z, (y - r) * Z, (x + r) * Z, (y + r) * Z], fill=255)
        q = np.asarray(m.resize((W, H), Image.BOX)) > 124
        t = (q | np.roll(q, 1, 0) | np.roll(q, -1, 0) | np.roll(q, 1, 1) | np.roll(q, -1, 1)) & ~q; isi = d[..., 3] > 0; isi &= d[..., 0] > 100; d[t] = (*GARIS, 255)
        if halus: d[t & isi] = (*halus, 255)   # garis di atas badan sendiri cukup bayangan lembut, seperti gambar aslinya
        atas = np.where(q.any(0), np.argmax(q, 0), 999); bawah = np.where(q.any(0), H - 1 - np.argmax(q[::-1], 0), -1); d[q] = (*warna[1], 255); d[q & (y0 == atas[None])] = (*warna[0], 255); d[q & (y0 == bawah[None])] = (*warna[2], 255)
    for i in range(8):
        d = np.zeros((H, W, 4), np.uint8); F = i / 8 * 2 * np.pi; naik = round(.9 * abs(np.sin(F)) ** 1.5); pinggul = (17.5, 38 - naik)
        def kaki(fase, warna, kulit):
            a = .62 * np.cos(fase); angkat = max(0, -np.sin(fase)); lutut = (pinggul[0] + 5 * np.sin(a + .45 * angkat), pinggul[1] + 5 * np.cos(a + .45 * angkat)); telapak = (pinggul[0] + 10.6 * np.sin(a) - 1.5 * angkat, 47.2 - 3.4 * angkat)
            mata = (lutut[0] + (telapak[0] - lutut[0]) * .62, lutut[1] + (telapak[1] - lutut[1]) * .62); bagian(d, [telapak, (telapak[0] + 2.4, telapak[1] + 1.2 * angkat)], (3.4, 3), kulit); bagian(d, [pinggul, lutut, mata], (7, 6, 5), warna, (176, 158, 134))
        def lengan(fase, warna, kulit):
            a = -.75 * np.cos(fase); b = (18, 31 - naik); siku = (b[0] + 4.6 * np.sin(a), b[1] + 4.6 * np.cos(a)); c = a + .35; ujung = (siku[0] + 4.4 * np.sin(c), siku[1] + 4.4 * np.cos(c))
            bagian(d, [ujung, (ujung[0] + .9 * np.sin(c), ujung[1] + .9 * np.cos(c))], (3.6, 3.4), kulit); bagian(d, [b, siku, (siku[0] + 1.6 * np.sin(c), siku[1] + 1.6 * np.cos(c))], (5, 4.6, 4.4), warna, (196, 176, 148))
        lengan(F + np.pi, JAUH, KULIT2); kaki(F + np.pi, JAUH, KULIT2); kaki(F, CELANA, KULIT)
        bagian(d, [(17.8, 31 - naik), (17.6, 38 - naik)], (10, 11), BAJU, (176, 158, 134)); lengan(F, BAJU, KULIT)
        k = np.zeros_like(d); k[:28] = kepala; k = np.roll(k, 1 - naik, 0); q = k[..., 3] > 0; d[q] = k[q]; o.paste(Image.fromarray(d), (i * W, 0))
    o.save(OUT / "asep-jalan.png", optimize=True)

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True); petir(); kilat(); angin(); kuda(); burung(); jalan()
    for n in ("petir", "kilat", "angin", "angin-belakang", "kuda", "burung"): (GT / f"s-{n}.png").write_bytes((OUT / f"s-{n}.png").read_bytes())
    uri = lambda p: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()
    G = {n: uri(GT / f"{n}.png") for n in ("s-langit", "s-jurang", "s-bilah", "umat", "asep-putih")} | {n: uri(OUT / f"{n}.png") for n in ("s-petir", "s-kilat", "s-angin", "s-angin-belakang", "s-kuda", "s-burung", "asep-jalan")}
    h = (AKAR / "tools/contoh_gerak_shirath.html").read_text(encoding="utf8"); import json
    (AKAR / "mockup/shirath-gerak.html").write_text(h.replace("/*GAMBAR*/{}", json.dumps(G)), encoding="utf8")
