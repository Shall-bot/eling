"""Kamar VVIP: perabot dari satu lembar (mockup/gt/sumber/vvip.jpeg) ditata di kamar rumah sakit. Jalankan setelah aset_shirath.py. python tools/aset_vvip.py [keluaran]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
R = Path(__file__).parents[1]; DASAR = R / "mockup/gt/lama/rumahsakit-biasa.png"; OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else R / "public/assets/gt/rumahsakit.png"
KIRI, ATAS = 140, 60                                                # titik (0, 0) dunia di dalam gambar
NAMA = [["sofa", "kursi", "meja", "tv"], ["kulkas", "buah", "bunga", "balon"], ["lampu", "kristal", "lukisan", "udara"]]
S = np.asarray(Image.open(R / "mockup/gt/sumber/vvip.jpeg").convert("RGB")).astype(int); H, W = S.shape[:2]
def benda(nama, lebar):
    """Satu benda dari lembarnya, tanpa latar magenta, dikecilkan ke kisi piksel kamar dengan garis tepi gelap."""
    b, k = next((b, k) for b in range(3) for k in range(4) if NAMA[b][k] == nama)
    q = S[H * b // 3:H * (b + 1) // 3, W * k // 4:W * (k + 1) // 4]; r, g, c = q[..., 0], q[..., 1], q[..., 2]
    ada = ~((np.minimum(r, c) - g > 70) & (np.abs(r - c) < 90)); ys = np.nonzero(ada.sum(1) > 6)[0]; xs = np.nonzero(ada.sum(0) > 6)[0]
    q = q[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]; m = ada[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]; tinggi = round(q.shape[0] * lebar / q.shape[1])
    kecil = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((lebar, tinggi), Image.BOX))
    a = kecil(m); o = np.stack([kecil(q[..., i] * m) / np.maximum(a, .01) for i in range(3)], -1); t = o.mean(2)
    lunak = np.asarray(Image.fromarray(t.astype(np.float32)).resize((max(1, lebar // 4), max(1, tinggi // 4)), Image.BOX).resize((lebar, tinggi), Image.BILINEAR))
    o[t < lunak - 14] *= .74; abu = o.mean(2, keepdims=True); o = abu + (o - abu) * 1.12
    penuh = a > .5; tepi = penuh & ~(np.roll(penuh, 1, 0) & np.roll(penuh, -1, 0) & np.roll(penuh, 1, 1) & np.roll(penuh, -1, 1)); tepi[[0, -1]] |= penuh[[0, -1]]; tepi[:, [0, -1]] |= penuh[:, [0, -1]]
    o[tepi] = o[tepi] * .35 + np.array((58, 36, 40)) * .65
    g = Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).quantize(28, method=Image.MAXCOVERAGE, dither=0).convert("RGBA"); g.putalpha(Image.fromarray((penuh * 255).astype(np.uint8))); return g

k = Image.open(DASAR).convert("RGBA"); p = np.asarray(k).copy()
def polos(x0, x1, y0, y1):
    """Benda lama di dinding kanan dihapus: dinding dan lantainya diteruskan dari bagian yang kosong."""
    for x in range(x0 + KIRI, x1 + KIRI): p[y0 + ATAS:184 + ATAS, x] = p[y0 + ATAS:184 + ATAS, 660 + KIRI + (x - 135 - KIRI) % 16]
    for y in range(184 + ATAS, y1 + ATAS):
        for x in range(x0 + KIRI, x1 + KIRI): p[y, x] = p[y + 31 * 4, x]
polos(517, 629, 118, 202)
def permadani(cx, y0, w, h, isi, tepi, emas=(206, 164, 84)):
    y, x = np.mgrid[0:h, 0:w]; sudut = np.minimum(x, w - 1 - x) + np.minimum(y, h - 1 - y); d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)); ada = sudut >= 4; q = p[y0 + ATAS:y0 + ATAS + h, cx + KIRI - w // 2:cx + KIRI - w // 2 + w]
    c = np.empty((h, w, 3), int); c[:] = isi; c[(d >= 9) & ((x - w // 2 + y - h // 2) % 14 == 0) & ((x - w // 2 - y + h // 2) % 14 == 0)] = emas; c[d < 8] = tepi; c[(d == 3) | (d == 8)] = emas; c[(d == 0) | (sudut == 4)] = np.array(tepi) * .62
    q[ada, :3] = c[ada]
permadani(380, 222, 180, 100, (226, 238, 222), (126, 176, 158)); permadani(104, 214, 150, 74, (240, 226, 200), (150, 92, 72))
# Ranjang, tiang infus, monitor, kursi, dan meja kecilnya kembali di atas permadani.
asli = np.asarray(Image.open(DASAR).convert("RGBA")); lantai = asli[300 + ATAS:362 + ATAS, 60:122].reshape(-1, 4)[:, :3].astype(int); warna = np.unique(np.concatenate([lantai, asli[290 + ATAS:300 + ATAS, 330 + KIRI:430 + KIRI].reshape(-1, 4)[:, :3]]), axis=0)
kotak = asli[222 + ATAS:266 + ATAS, 342 + KIRI:420 + KIRI, :3].astype(int); beda = np.abs(kotak[:, :, None] - warna[None, None]).sum(-1).min(-1) > 26
# Isi ranjang tertutup rapat: dari piksel pertama sampai terakhir tiap baris.
for i, b in enumerate(beda):
    n = np.nonzero(b)[0]
    if len(n) > 8: b[n[0]:n[-1] + 1] = True if i < 34 else b[n[0]:n[-1] + 1]
p[222 + ATAS:266 + ATAS, 342 + KIRI:420 + KIRI][beda] = asli[222 + ATAS:266 + ATAS, 342 + KIRI:420 + KIRI][beda]
k = Image.fromarray(p)
def tali():
    """Tali balonnya terlalu tipis untuk ikut mengecil, jadi digambar."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(k)
    for x, y in ((482, 184), (490, 188), (498, 186), (506, 186), (511, 182)): d.line([(x + KIRI, y + ATAS), (497 + KIRI, 212 + ATAS)], fill=(150, 126, 112))
BAWAH = 350
def sisi_bawah():
    """Ruangannya diakhiri lis kayu di bawah, supaya lantainya tidak kosong memanjang."""
    s = np.asarray(k).copy(); y = BAWAH + ATAS; s[y - 3:y, :, :3] = (s[y - 3:y, :, :3] * .82).astype(np.uint8); lis = s[65 + ATAS:79 + ATAS, 200 + KIRI].copy(); s[y:y + 14] = lis[::-1][:, None]; s[y + 14:, :, :3] = (62, 42, 38); return Image.fromarray(s)
def taruh(nama, lebar, cx, kaki, bayang=True):
    g = benda(nama, lebar)
    if bayang:
        s = np.asarray(k).copy(); w = int(lebar * .94); y, x = np.mgrid[0:7, 0:w]; e = ((x - w / 2) / (w / 2)) ** 2 + ((y - 3) / 3.5) ** 2 < 1; q = s[kaki - 4 + ATAS:kaki + 3 + ATAS, cx - w // 2 + KIRI:cx - w // 2 + w + KIRI]; q[e, :3] = (q[e, :3] * .72).astype(np.uint8); k.paste(Image.fromarray(s))
    k.alpha_composite(g, (cx - lebar // 2 + KIRI, kaki - g.height + ATAS)); return g.height
taruh("lukisan", 40, 80, 128, False); taruh("sofa", 96, 104, 222); taruh("lampu", 28, 162, 212); taruh("meja", 66, 104, 262); taruh("buah", 24, 104, 244, False)
taruh("udara", 20, 239, 204); taruh("kristal", 40, 380, 128, False); tali(); taruh("balon", 38, 497, 226)
taruh("kulkas", 32, 526, 204); taruh("tv", 80, 586, 204); taruh("bunga", 42, 650, 214); taruh("kursi", 48, 640, 268)
k = sisi_bawah(); k.convert("RGB").save(OUT, optimize=True)
