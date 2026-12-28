"""Contoh home ala lobi Guardian Tales: tanah makam yang sudah ada + api unggun. python tools/contoh_home_gt.py -> mockup/ui-gt/"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).parents[1]; G = R / "public/assets/gt"; O = R / "mockup/ui-gt"
buka = lambda n: Image.open(G / f"{n}.png").convert("RGBA")
latar = buka("makam"); W, H = latar.size
CX, CY = 240, 168
# Tanah hangat di sekitar api, bertingkat supaya tetap terasa piksel.
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5)); px = latar.load()
for y in range(H):
    for x in range(W):
        r = math.hypot((x - CX) / 1.35, (y - CY) / .78) / 118; n = (BAYER[y % 4][x % 4] / 16 - .5) / 7
        k = max(0, min(1, 1 - r)) ** 1.3; k = round((k + n) * 7) / 7; gelap = .5 + .5 * max(0, min(1, 1.62 - r * .85 + n))
        p = px[x, y]; k = max(0, k) * .42
        px[x, y] = tuple(round(c * gelap * (1 - k) + w * k) for c, w in zip(p[:3], (255, 170, 66))) + (255,)
d = ImageDraw.Draw(latar)
def batu(x, y, w, h):
    d.ellipse([x, y + 1, x + w, y + h + 2], fill=(10, 34, 34)); d.ellipse([x, y, x + w, y + h], fill=(70, 92, 92)); d.ellipse([x + 1, y, x + w - 2, y + h - 3], fill=(122, 146, 138)); d.line([x + 3, y + 1, x + w - 5, y + 1], fill=(236, 206, 150))
for i in range(12):
    a = i / 12 * math.tau
    batu(round(CX + math.cos(a) * 22) - 5, round(CY + math.sin(a) * 10) - 3, 9 + i % 3, 7)
d.ellipse([CX - 16, CY - 7, CX + 16, CY + 7], fill=(38, 26, 24))
def kayu(p, q):
    d.line([p, q], fill=(38, 20, 14), width=8); d.line([p, q], fill=(112, 64, 34), width=5); d.line([(p[0], p[1] - 1), (q[0], q[1] - 1)], fill=(170, 106, 54), width=1)
kayu((CX - 14, CY + 4), (CX + 10, CY - 5)); kayu((CX + 14, CY + 4), (CX - 10, CY - 5))
def tunggul(x, y):  # tempat duduk
    d.ellipse([x - 17, y + 1, x + 17, y + 13], fill=(8, 50, 44)); d.rectangle([x - 14, y - 5, x + 14, y + 5], fill=(92, 52, 30)); d.ellipse([x - 14, y, x + 14, y + 10], fill=(92, 52, 30))
    d.ellipse([x - 14, y - 11, x + 14, y + 1], fill=(44, 24, 16)); d.ellipse([x - 13, y - 10, x + 13, y], fill=(196, 138, 82)); d.ellipse([x - 7, y - 8, x + 7, y - 2], outline=(150, 96, 54))
tunggul(170, 196); tunggul(310, 196)
kecil = buka("api").crop((0, 0, 14, 22))
for x in (203, 276): latar.alpha_composite(kecil, (x - 6, 73))
latar.convert("RGB").save(O / "latar.png")
# Api: 8 bingkai, tiga lapis lidah api yang meliuk.
F, fw, fh = 8, 40, 48; api = Image.new("RGBA", (F * fw, fh)); random.seed(4)
bunga = [(random.uniform(-9, 9), random.random()) for _ in range(6)]
for f in range(F):
    t = f / F * math.tau; g = ImageDraw.Draw(api)
    for warna, lebar, tinggi, fase in (((206, 66, 26), 13, 34, 0), ((246, 132, 34), 10, 27, 1.1), ((255, 206, 70), 7, 19, 2.2), ((255, 248, 196), 4, 10, 3)):
        for y in range(tinggi):
            k = y / tinggi; w = lebar * (math.sin(min(1, (1 - k) * 1.25) * math.pi / 2)) * (1 - k * .35); geser = math.sin(t + fase + k * 4.2) * k * 5
            lidah = 1 + .28 * math.sin(t * 2 + fase + y * .8) * k
            g.line([f * fw + 20 + geser - w * lidah, fh - 4 - y, f * fw + 20 + geser + w * lidah, fh - 4 - y], fill=warna)
    for x, p in bunga:
        q = (p + f / F) % 1; g.point([(f * fw + 20 + x + math.sin(t + x) * 2, 16 - q * 15)], fill=(255, 190, 80, 255))
api.save(O / "api.png")
for n in ("asep", "ibu"): buka(n).crop((0, 0, 40, 50)).save(O / f"{n}.png")
buka("asep").crop((0, 0, 40, 32)).save(O / "wajah.png")
def ramping(g, n):
    """Buang n kolom di tiap sisi badan (mulai bahu, y >= 31); kepala, tinggi, dan tangan tetap."""
    o = g.copy(); o.paste((0, 0, 0, 0), (0, 31, 40, 50)); kiri = range(16 - n + 1, 17); kanan = range(23, 23 + n)
    simpan = [x for x in range(40) if x not in kiri and x not in kanan]
    for i, x in enumerate(simpan): o.paste(g.crop((x, 31, x + 1, 50)), (i + n, 31))
    return o
asli = buka("asep").crop((0, 0, 40, 50))
for n in (1, 2): ramping(asli, n).save(O / f"asep-ramping{n}.png")
ramping(asli, 2).save(O / "asep.png")
lembar = Image.new("RGB", (1000, 480), (38, 74, 68))
for i, g in enumerate((asli, ramping(asli, 1), ramping(asli, 2))): z = g.resize((320, 400), 0); lembar.paste(z, (i * 330 + 10, 40), z)
lembar.save(O / "asep-banding.png")
# Badan baru Asep dari depan: leher pendek ramping, pinggang menyempit, celana lurus. Kepala (y < 30) tetap.
BADAN = """......KKnnnnKK......
.....KWWsnnsWWK.....
....KWWWWssWWWWK....
...KWWWWWWWWWWWWK...
...KWWsWWWWWWsWWK...
..KWWWsWWWWWWsWWWK..
..KWWWsWWWWWWsWWWK..
..KWwKsWWWWWWsKwWK..
..KWwKswWWWWwsKwWK..
..KwdKKdwwwwdKKdwK..
..KhhKKdwwwwdKKhhK..
..KhhKKddddddKKhhK..
...KK.KppppppK.KK...
......KPPPPPPK......
......KPPppPPK......
......KPPKKPPK......
......KPPKKPPK......
......KpPKKPpK......
.....KRRRKKRRRK.....
.....KKKKKKKKKK.....""".split("\n")
WARNA = dict(K="291b32", W="f3dfb6", w="ecd5b0", s="c3977a", d="cba787", n="a86150", h="de8674", P="604138", p="46292f", R="9a2e3f")
def badan(lebar):
    g = asli.copy(); g.paste((0, 0, 0, 0), (0, 30, 40, 50))
    for y, b in enumerate(BADAN):
        assert len(b) == 20, (y, len(b))
        if lebar: b = b[:8] + b[7] + b[8:12] + b[12] + b[12:]
        for x, c in enumerate(b):
            if c != ".": g.putpixel((10 - (lebar // 2 if lebar else 0) + x, 30 + y), tuple(bytes.fromhex(WARNA[c])) + (255,))
    return g
A, B = badan(0), badan(2); B.save(O / "asep.png")
lembar = Image.new("RGB", (1330, 440), (38, 74, 68))
for i, g in enumerate((asli, B, A, buka("tamu5").crop((0, 0, 40, 50)))): z = g.resize((320, 400), 0); lembar.paste(z, (i * 330 + 10, 20), z)
lembar.save(O / "asep-banding.png")
def badan_npc():
    """Badan Asep dari cetakan NPC (tamu5): bahu, lengan, dan lebar badan sama persis; sweter krem, celana cokelat, sepatu merah."""
    n = buka("tamu5").crop((0, 0, 40, 50)); g = asli.copy(); g.paste((0, 0, 0, 0), (0, 30, 40, 50)); h = lambda s: tuple(bytes.fromhex(s)) + (255,)
    for y in range(30, 43):
        for x in range(40):
            r, gg, b, a = n.getpixel((x, y))
            if not a: continue
            if b > r + 40 and b > 140: c = h("f3dfb6" if b > 225 else "d9bb90")
            elif r > 175: c = h("e29e71" if r > 225 else "c9805c")
            elif r > 110 and r > b + 30: c = h("a86150" if y < 33 else "7c3f3a")
            else: c = h("291b32")
            g.putpixel((x, y), c)
    for x in range(17, 23): g.putpixel((x, 30), h("a86150"))  # bayangan di bawah dagu
    P, p, K, R = map(h, ("604138", "46292f", "291b32", "9a2e3f"))
    for y in range(41, 50):
        for x in range(13, 27):
            kaki = x - 13 if x < 20 else 26 - x  # 0 = tepi luar, 6 = tengah
            if y == 41: c = K if kaki == 0 else h("cba787")
            elif y == 42: c = K if kaki == 0 else p
            elif y < 45: c = K if kaki == 0 else p if kaki == 6 else P
            elif y < 48: c = K if kaki in (0, 5) else P if kaki < 5 else None
            else: c = (K if y == 49 or kaki in (0, 5) else R) if kaki < 6 else None
            g.putpixel((x, y), c or (0, 0, 0, 0))
    # Garis tepi: satu piksel gelap yang utuh mengelilingi badan; bagian kulit dan baju tidak pernah menyentuh latar.
    K = h("291b32"); isi = {(x, y) for y in range(50) for x in range(40) if g.getpixel((x, y))[3]}
    for x, y in isi:
        if y >= 30 and any(q not in isi for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))): g.putpixel((x, y), K)
    return g
N = badan_npc(); N.save(O / "asep.png")
lembar = Image.new("RGB", (1660, 440), (38, 74, 68))
for i, g in enumerate((asli, N, buka("teman").crop((0, 0, 40, 50)), buka("tamu5").crop((0, 0, 40, 50)), buka("ibu").crop((0, 0, 40, 50)))): z = g.resize((320, 400), 0); lembar.paste(z, (i * 330 + 10, 20), z)
lembar.save(O / "asep-banding.png")
