"""Suite VVIP utuh (mockup/gt/sumber/vvip-suite.jpeg) dijadikan piksel seukuran tokohnya. python tools/aset_suite.py keluaran.png"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image, ImageFilter
R = Path(__file__).parents[1]; W = 680
def suite(nama="vvip-suite"):
    g = Image.open(R / f"mockup/gt/sumber/{nama}.jpeg").convert("RGB"); h = round(g.height * W / g.width)
    a = np.asarray(g.resize((W * 3, h * 3), Image.BOX)); a = np.median(a.reshape(h, 3, W, 3, 3).transpose(0, 2, 1, 3, 4).reshape(h, W, 9, 3), axis=2)
    t = a.mean(2); s = np.asarray(Image.fromarray(t.astype(np.uint8)).filter(ImageFilter.BoxBlur(3))).astype(float); r = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(3))).astype(float)
    m = np.abs(t - s) > 9; r[m] = a[m]; r[t < s - 14] *= .72
    return Image.fromarray(np.clip(r, 0, 255).astype(np.uint8)).quantize(200, method=Image.MAXCOVERAGE, dither=0).convert("RGB")
def benda(nama, lebar):
    """Meminjam pemotong perabot dari aset_vvip.py tanpa menjalankan penataannya."""
    kode = (R / "tools/aset_vvip.py").read_text(encoding="utf8"); ruang = {"__file__": str(R / "tools/aset_vvip.py")}; exec(kode[:kode.index("k = Image.open(DASAR)")], ruang); return ruang["benda"](nama, lebar)
def tanpa_miras(g):
    """Botol dan gelas anggur di mejanya diganti buah, bunga, teko, dan handuk."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(g); buah = benda("buah", 27); bunga = benda("bunga", 40); bunga = bunga.crop((0, 0, 40, round(bunga.height * .64)))
    sumber = g.crop((544, 168, 602, 187)); d.rectangle((475, 187, 517, 196), fill=(236, 226, 212))                       # daun mejanya dikosongkan
    for x in range(474, 518): g.paste(g.crop((522, 214, 523, 215)) if False else g.crop((473, 168, 474, 187)), (x, 168))
    g.paste(buah, (476, 196 - buah.height), buah); g.paste(bunga, (490, 197 - bunga.height), bunga)
    mesin = SEMULA.crop((519, 166, 541, 196)); g.paste(mesin, (519, 166))
    for y0, y1 in ((203, 212), (217, 230)):
        d.rectangle((489, y0, 524, y1), fill=(38, 20, 24))
        for n, x in enumerate(range(490, 522, 9)):
            c = ((244, 240, 232), (44, 112, 84))[n % 2]; t = tuple(int(v * .78) for v in c)
            for y in range(y1 - 3, y0 + 1, -4): d.rectangle((x, y - 1, x + 7, y + 2), fill=c); d.line((x, y + 2, x + 7, y + 2), fill=t); d.point((x + 7, y), fill=t)
    return g
if __name__ == "__main__":
    SEMULA = suite(); tanpa_miras(SEMULA.copy()).save(sys.argv[1])
