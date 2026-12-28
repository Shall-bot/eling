"""Contoh Shirath dan rumah sakit dari gambar Gemini + tokoh yang ada (belum dipakai game). python tools/contoh_shirath.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
AKAR = Path(__file__).resolve().parent.parent; GT = AKAR / "public/assets/gt"; SUMBER = AKAR / "mockup/gt/sumber"; W, H, ATAS = 555, 312, 155
def latar(n, warna=96):
    a = Image.open(SUMBER / f"{n}.jpeg").convert("RGB").resize((W, H), Image.LANCZOS); return a.quantize(warna, dither=0).convert("RGBA")
def orang(n, f, baris=0): return Image.open(GT / f"{n}.png").convert("RGBA").crop((f * 40, baris * 50, f * 40 + 40, baris * 50 + 50))
def terang(o, x, y, r, warna, k):
    yy, xx = np.mgrid[0:H, 0:W]; d = np.clip(1 - np.hypot((xx - x) / r, (yy - y) / r), 0, 1) ** 1.6 * k
    return Image.fromarray(np.clip(np.asarray(o.convert("RGB")) + d[..., None] * np.array(warna), 0, 255).astype(np.uint8)).convert("RGBA")
def jembatan():
    """Jembatan Gemini masih setebal 19 piksel; ditipiskan jadi 7, jurangnya ditarik naik."""
    a = np.asarray(latar("shirath-jembatan")).copy(); bilah = np.concatenate([a[ATAS:ATAS + 2], a[162:163], a[166:167], a[170:173]])
    bawah = np.asarray(Image.fromarray(a[175:232]).resize((W, 232 - ATAS - 7), 0)); a[ATAS + 7:232] = bawah; a[ATAS:ATAS + 7] = bilah
    b = a[ATAS:ATAS + 1, :, :3].astype(int); a[ATAS:ATAS + 1, :, :3] = np.clip(b * 1.5 + 30, 0, 255); return Image.fromarray(a)
def pijak(o, g, x): ImageDraw.Draw(o).ellipse([x - 12, ATAS, x + 12, ATAS + 3], fill=(24, 18, 24, 255)); o.alpha_composite(g, (x - 20, ATAS - 46))
def redup(g, warna, k):
    a = np.asarray(g).astype(float).copy(); m = a[..., 3] > 0; a[m, :3] = a[m, :3] * (1 - k) + np.array(warna) * (a[m, :3].mean(1, keepdims=True) / 255 * .8 + .2) * k; return Image.fromarray(a.astype(np.uint8))
def seberang():
    o = jembatan(); k = Image.new("RGBA", o.size); d = ImageDraw.Draw(k)
    for i in range(120): t = i / 120; d.line([(352 + i, ATAS - 21 - 7 * t), (352 + i, ATAS - 21 + 7 * t)], fill=(255, 240, 200, int(200 * t ** 1.6)))
    o.alpha_composite(k); o = terang(o, 474, ATAS - 22, 44, (255, 226, 160), .7); pijak(o, redup(orang("umat", 0, 15), (255, 248, 220), .7), 474)
    for r, x in ((12, 62), (14, 104), (18, 388)): pijak(o, redup(orang("umat", 0, r), (120, 98, 128), .5), x)
    pijak(o, orang("asep-putih", 6), 232); return o
def jatuh():
    o = latar("shirath-api", 128); g = orang("asep-putih", 9).rotate(-152, Image.NEAREST, expand=True); k = Image.new("RGBA", o.size); d = ImageDraw.Draw(k)
    for i, t in enumerate((62, 88, 76, 94, 58)): d.line([(262 + i * 8, 0), (262 + i * 8, t)], fill=(255, 226, 180, 110))
    o.alpha_composite(k); o.alpha_composite(g, (278 - g.width // 2, 130 - g.height // 2)); return o
def sampai():
    o = jembatan(); pijak(o, orang("asep-putih", 6), 330); a = np.asarray(o.convert("RGB")).astype(float); y, x = np.mgrid[0:H, 0:W]
    k = np.clip((x - 250 - np.abs(y - ATAS + 24) * .3) / 230, 0, 1)[..., None] ** 1.3; return Image.fromarray((a * (1 - k) + np.array((255, 250, 230)) * k).astype(np.uint8)).convert("RGBA")
def suster():
    a = np.asarray(orang("umat", 0, 4)).astype(float).copy(); t = a[..., :3].mean(2); r, g, b = a[..., 0], a[..., 1], a[..., 2]; y = np.mgrid[0:50, 0:40][0]
    kain = (a[..., 3] > 0) & (t > 95) & (r - b < 72)
    for m, w in ((kain & (y < 32), (250, 252, 255)), (kain & (y >= 32), (150, 214, 208))): a[m, :3] = np.array(w) * np.clip(t[m] / (190 if w[0] > 200 else 225), .5, 1)[:, None]
    return Image.fromarray(a.astype(np.uint8))
def kamar():
    o = latar("rumah-sakit", 160); kepala = orang("asep", 0).crop((0, 0, 40, 29)); o.alpha_composite(kepala, (258, 106)); d = ImageDraw.Draw(o)
    for g, x, y in ((suster(), 168, 212), (orang("ibu", 0), 338, 206)): k = Image.new("RGBA", o.size); ImageDraw.Draw(k).ellipse([x - 13, y - 4, x + 13, y + 4], fill=(70, 50, 40, 90)); o.alpha_composite(k); o.alpha_composite(g, (x - 20, y - 48))
    return o
if __name__ == "__main__":
    F = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 26); L = ((seberang(), "1. Menyeberang, tinggal jalan"), (sampai(), "2. Sampai: cahaya"), (jatuh(), "3. Jatuh, sebatas ini saja"), (kamar(), "4. Bangun: Ibu dan suster"))
    o = Image.new("RGB", (W * 4 + 60, 2 * (H * 2 + 60) + 10), (30, 26, 32)); d = ImageDraw.Draw(o)
    for i, (g, t) in enumerate(L): x, y = 20 + (i % 2) * (W * 2 + 20), 10 + (i // 2) * (H * 2 + 60); d.text((x + 2, y + 4), t, font=F, fill=(250, 236, 206)); o.paste(g.convert("RGB").resize((W * 2, H * 2), 0), (x, y + 46))
    o.save(AKAR / "mockup/gt/contoh-shirath-gemini.png"); print(o.size)
