"""Kamar VVIP yang kalem, meniru gaya RS Dr. Oen Solo: krem, kayu cokelat, sofa penunggu. Sumber mockup/gt/sumber/vvip-oen.jpeg.
Dinding samping yang miring dibuang; lantainya digambar ulang lurus. python tools/aset_kamar_oen.py [keluaran] (menimpa hasil aset_shirath.py dan aset_vvip.py)"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import aset_suite as A
R = Path(__file__).parents[1]; W, H, KX, KY = 1040, 640, 180, 59       # titik (0, 0) gambar sumber di dalam latar
DINDING, UBIN, NAT, KAYU, GELAP = (246, 232, 208), (238, 225, 199), (214, 197, 166), (166, 108, 62), (66, 40, 34)
def halus():
    g = Image.open(R / "mockup/gt/sumber/vvip-oen.jpeg").convert("RGB"); w = 680; h = round(g.height * w / g.width)
    a = np.asarray(g.resize((w * 3, h * 3), Image.BOX)); a = np.median(a.reshape(h, 3, w, 3, 3).transpose(0, 2, 1, 3, 4).reshape(h, w, 9, 3), axis=2); t = a.mean(2)
    s = np.asarray(Image.fromarray(t.astype(np.uint8)).filter(ImageFilter.BoxBlur(3))).astype(float); r = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(3))).astype(float); m = np.abs(t - s) > 9; r[m] = a[m]; r[t < s - 14] *= .74; return np.clip(r, 0, 255), a.mean(2)
S, T = halus()
def banjir(boleh, benih):
    """Meluas dari benih selama masih boleh."""
    b = benih & boleh
    while True:
        n = b.copy(); n[1:] |= b[:-1]; n[:-1] |= b[1:]; n[:, 1:] |= b[:, :-1]; n[:, :-1] |= b[:, 1:]; n &= boleh
        if (n == b).all(): return b
        b = n
def potong(x0, y0, x1, y1, padat=0, batas=112):
    """Benda di lantai tanpa lantainya: latar meluas dari tepi kotak sampai garis tepi benda."""
    q = S[y0:y1, x0:x1]; t = T[y0:y1, x0:x1]; tepi = np.zeros(t.shape, bool); tepi[:, [0, -1]] = True; tepi[-1] = True
    luar = banjir(t > batas, tepi)
    for b in range(max(0, padat - y0)):                             # sampai baris `padat`, isinya utuh dari garis tepi kiri ke kanan
        n = np.nonzero(t[max(0, b - 2):b + 3].min(0) < 124)[0]
        if len(n) > 1: luar[b, n[0]:n[-1] + 1] = False
    g = Image.fromarray(q.astype(np.uint8)).convert("RGBA"); g.putalpha(Image.fromarray(((~luar) * 255).astype(np.uint8))); return g
o = np.empty((H, W, 3), np.uint8); o[:] = (62, 42, 38); y = np.arange(H) - KY; x = np.arange(W) - KX
o[(y >= 8) & (y < 44)] = (222, 206, 178); o[(y >= 40) & (y < 44)] = (198, 178, 148); o[(y >= 52) & (y < 203)] = DINDING; o[(y >= 52) & (y < 55)] = (228, 211, 182)
trim = S[44:52, 80].astype(np.uint8); o[(y >= 44) & (y < 52)] = trim[:, None]
kaki = S[194:204, 216].astype(np.uint8); o[(y >= 194) & (y < 204)] = kaki[:, None]
f = (y >= 204) & (y < 358); o[f] = UBIN; YY, XX = np.meshgrid(y, x, indexing="ij"); nat = f[:, None] & (((XX - 340) % 34 == 0) | ((YY - 204) % 34 == 17)); terang = f[:, None] & (((XX - 340) % 34 == 1) | ((YY - 204) % 34 == 18)) & ~nat; o[terang] = (246, 236, 214); o[nat] = NAT
pantul = f[:, None] & (YY < 236) & ~nat; o[pantul] = (o[pantul] * .965).astype(np.uint8)
o[(y >= 355) & (y < 358)] = (214, 197, 166); o[(y >= 358) & (y < 370)] = np.concatenate([trim, trim[-4:]])[:, None]; o[(y >= 369) & (y < 370)] = GELAP
# Dinding depan yang memang lurus diambil utuh; cat dindingnya diratakan.
x0, x1 = 111, 612; d = S[52:204, x0:x1].copy(); cat = np.abs(d - np.array(DINDING)).sum(-1) < 74; benih = np.zeros(cat.shape, bool); benih[4, :] = True; benih[:, [0, -1]] = True; benih[60:62, 102:106] = True; benih[120, 430:440] = True
cat = banjir(cat, benih); d[cat] = DINDING; d[:16, 318:] = DINDING; d[:8, :141] = DINDING; d[:142, 498:] = DINDING; o[52 + KY:204 + KY, x0 + KX:x1 + KX] = d; o[41 + KY:52 + KY, 252 + KX:429 + KX] = S[41:52, 252:429]
g = o[52 + KY:55 + KY]; g[np.abs(g.astype(int) - DINDING).sum(-1) < 90] = (228, 211, 182)
k = Image.fromarray(o).convert("RGBA")
def bayang(cx, kakiY, w):
    s = np.asarray(k).copy(); yy, xx = np.mgrid[0:7, 0:w]; e = ((xx - w / 2) / (w / 2)) ** 2 + ((yy - 3) / 3.5) ** 2 < 1; q = s[kakiY - 4 + KY:kakiY + 3 + KY, cx - w // 2 + KX:cx - w // 2 + w + KX]; q[e, :3] = (q[e, :3] * .78).astype(np.uint8); k.paste(Image.fromarray(s))
def taruh(g, x, y): k.alpha_composite(g, (x + KX, y + KY))
for (a, b, c, e), w in (((219, 200, 256, 235), 34), ((256, 200, 294, 225), 36), ((290, 200, 390, 285), 92), ((391, 200, 448, 233), 48), ((461, 200, 607, 229), 140), ((499, 221, 589, 269), 84)):
    bayang((a + c) // 2, e - 3, w)
for kotak in ((219, 200, 256, 235), (256, 200, 294, 225, 220), (290, 200, 390, 285, 264), (391, 200, 448, 233), (461, 200, 607, 229, 224), (499, 221, 589, 269, 250)): taruh(potong(*kotak), kotak[0], kotak[1])
p = ImageDraw.Draw(k)
def kotak(x0, y0, x1, y1, isi, garis=GELAP): p.rectangle((x0 + KX, y0 + KY, x1 + KX, y1 + KY), fill=isi, outline=garis)
def lemari(x, y, w, h):
    bayang(x + w // 2, y + h - 1, w + 4); kotak(x, y, x + w, y + h, KAYU); kotak(x - 1, y, x + w + 1, y + 5, (190, 130, 80)); kotak(x + 1, y + h - 5, x + w - 1, y + h, (128, 78, 48)); t = x + w // 2
    for a, b in ((x + 3, t - 1), (t + 1, x + w - 3)): kotak(a, y + 9, b, y + h - 8, (176, 116, 68), (122, 74, 46)); p.line((a + 1 + KX, y + 10 + KY, b - 1 + KX, y + 10 + KY), fill=(204, 146, 94)); p.line((a + 1 + KX, y + 10 + KY, a + 1 + KX, y + h - 9 + KY), fill=(196, 136, 84))
    for a in (t - 5, t + 3): kotak(a, y + h // 2 - 7, a + 2, y + h // 2 + 6, (226, 224, 216), (96, 84, 80))
lemari(58, 96, 46, 112)
bayang(38, 208, 34); kotak(23, 160, 53, 208, (240, 242, 240), (92, 88, 98)); kotak(24, 161, 52, 176, (248, 250, 248), (188, 194, 198)); kotak(24, 178, 52, 206, (248, 250, 248), (188, 194, 198)); kotak(27, 166, 28, 173, (128, 134, 146), (128, 134, 146)); kotak(27, 181, 28, 194, (128, 134, 146), (128, 134, 146))
buah = A.benda("buah", 22); taruh(buah, 27, 161 - buah.height)
kotak(613, 64, 653, 78, (250, 250, 246), (104, 100, 108)); p.line((615 + KX, 74 + KY, 651 + KX, 74 + KY), fill=(188, 192, 196)); p.line((615 + KX, 76 + KY, 651 + KX, 76 + KY), fill=(150, 156, 164)); p.point((648 + KX, 68 + KY), fill=(90, 200, 130))
kotak(612, 100, 656, 128, (30, 28, 38), (18, 16, 24)); kotak(614, 102, 654, 125, (46, 46, 60), (46, 46, 60)); p.polygon([(619 + KX, 102 + KY), (632 + KX, 102 + KY), (621 + KX, 125 + KY), (614 + KX, 125 + KY), (614 + KX, 112 + KY)], fill=(66, 68, 86))
t = np.asarray(potong(618, 200, 668, 278)).copy(); c = t[..., :3].astype(int); hijau = c[..., 1] > c[..., 0] + 4; yy, xx = np.mgrid[0:78, 0:50]
t[(yy < 47) & ~hijau & ~((c.sum(-1) < 200) & (xx > 4) & (xx < 44)), 3] = 0; t[(yy >= 47) & ((xx < 13) | (xx > 39)) & ~hijau, 3] = 0; t[yy > 76, 3] = 0
isi = t[..., 3] > 0; tetangga = sum(np.roll(np.roll(isi, a, 0), b, 1).astype(int) for a in (-1, 0, 1) for b in (-1, 0, 1)); t[isi & (tetangga < 5), 3] = 0; isi = t[..., 3] > 0; pot = np.zeros(isi.shape, bool); pot[60, 20:34] = True; t[~banjir(isi, pot), 3] = 0   # hanya yang tersambung dengan potnya
bayang(632, 226, 26); taruh(Image.fromarray(t), 607, 226 - 77)
if __name__ == "__main__": k.convert("RGB").save(sys.argv[1] if len(sys.argv) > 1 else R / "public/assets/gt/rumahsakit.png", optimize=True)
