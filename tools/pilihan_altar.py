"""Lembar pilihan altar kitab Hisab, dipasang di ruangnya bersama Asep. python tools/pilihan_altar.py"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import aset_teka as T
A = Image.open(T.OUT.parents[2] / "mockup/gt/sumber/altar-kitab.jpeg").convert("RGB")


def kotak(n):
    """Batas altar ke-n (0-3) di lembar Gemini 2x2."""
    W, H = A.size; x0, y0 = n % 2 * W // 2, n // 2 * H // 2; b = np.asarray(A.crop((x0, y0, x0 + W // 2, y0 + H // 2))).astype(int)
    m = ~((b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70)); y, x = np.where(m.sum(1) > 8)[0], np.where(m.sum(0) > 8)[0]
    return (int(x0 + x[0]), int(y0 + y[0]), int(x0 + x[-1] + 1), int(y0 + y[-1] + 1))


def altar(n, skala=.158):
    k = kotak(n); return T.potong(k, round((k[2] - k[0]) * skala), round((k[3] - k[1]) * skala), 40, a=A)


if __name__ == "__main__":
    lantai = Image.open(T.OUT / "hisab1.png").convert("RGBA"); asep = Image.open(T.OUT / "asep-putih.png").convert("RGBA").crop((0, 0, 40, 50)); Z, w, h = 4, 230, 165; o = Image.new("RGB", (w * 2 * Z + 24, (h * Z + 74) * 2), (250, 242, 222))
    f = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 38); nama = ("A. Altar bertingkat", "B. Meja batu berpilar", "C. Altar bundar, dua pelita", "D. Penyangga kayu, kain biru")
    for n in range(4):
        g = lantai.crop((400 + n * 60, 420 + n * 90, 400 + n * 60 + w, 420 + n * 90 + h)); a = altar(n); x, y = 100 - a.width // 2, 142 - a.height; b = Image.new("RGBA", g.size); ImageDraw.Draw(b).ellipse([x - 4, 130, x + a.width + 4, 148], fill=(4, 8, 18, 130)); g.alpha_composite(b); g.alpha_composite(a, (x, y)); g.alpha_composite(asep, (188, 98))
        yy, xx = np.mgrid[:h, :w]; r = np.clip((np.hypot(xx - 105, (yy - 88) * 1.15) - 60) / 90, 0, 1)[..., None] * .5; q = np.asarray(g.convert("RGB")) * (1 - r) + np.array((3, 6, 16)) * r
        X, Y = n % 2 * (w * Z + 24), n // 2 * (h * Z + 74); o.paste(Image.fromarray(q.astype(np.uint8)).resize((w * Z, h * Z), 0), (X, Y)); ImageDraw.Draw(o).text((X + 16, Y + h * Z + 10), nama[n], fill=(48, 32, 20), font=f); print(a.size)
    o.save(T.OUT.parents[2] / "mockup/gt/pilihan-altar-kitab.png")
