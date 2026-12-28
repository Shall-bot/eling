"""Lembar pilihan: alas cermin (1-4) dan pola susunan (P-S). python tools/pilihan_susunan.py -> mockup/gt/pilihan-alas-dan-pola.png"""
from PIL import Image, ImageDraw, ImageFont
from varian_cermin import logam, OUT, AKAR

F = lambda n: ImageFont.truetype("arialbd.ttf", n); GELAP = (60, 30, 40)
W, H = 1500, 1290; o = Image.new("RGB", (W, H), (226, 160, 106)); t = ImageDraw.Draw(o)
t.text((30, 18), "ALAS CERMIN", font=F(34), fill=GELAP)
for i, (alas, nama) in enumerate((("tiang", "1  Tiang emas"), ("kaki", "2  Kaki kayu"), ("batu", "3  Tumpuan batu"), ("polos", "4  Tanpa alas"))):
    X = 30 + i * 368; t.rounded_rectangle([X, 70, X + 350, 360], 16, fill=(216, 146, 94))
    for k, nyala in enumerate((0, 1)):
        g = logam(nyala, alas); g = (g if k == 0 else g.transpose(0)).resize((160, 176), 0); t.ellipse([X + 38 + k * 160, 262, X + 146 + k * 160, 286], fill=(190, 120, 78)); o.paste(g, (X + 12 + k * 164, 104), g)
    t.text((X + 20, 312), nama, font=F(26), fill=GELAP)
t.text((30, 392), "POLA SUSUNAN", font=F(34), fill=GELAP)
pelita = Image.open(OUT / "pelita.png").convert("RGBA"); kristal = Image.open(OUT / "kristal.png").convert("RGBA")
POLA = (("P  Kotak 3 x 3 (sekarang)", 2, 4, ["./.o.\\...\\.", "...........", "./...\\.o./.", "...........", ".\\.o./...\\."], []),
        ("Q  Gelombang", 2, 2, ["./.o.\\.....", "...........", "./...o.../.", "...........", ".....\\.o./."], [(-1, 2), (1, 2), (1, 0), (5, 0), (5, 4), (9, 4), (9, 2), (11, 2)]),
        ("R  Tangga", 0, 2, [".\\.........", "...........", ".\\.o.\\.../.", ".....o.....", ".....\\.o./."], [(-1, 0), (1, 0), (1, 2), (5, 2), (5, 4), (9, 4), (9, 2), (11, 2)]),
        ("S  Simpul", 2, 2, ["./.o.\\.....", "...........", "...../.../.", "...........", ".\\.o...o./."], [(-1, 2), (5, 2), (5, 0), (1, 0), (1, 4), (9, 4), (9, 2), (11, 2)]))
for i, (nama, dari, ke, peta, jalur) in enumerate(POLA):
    X, Y = 30 + (i % 2) * 735, 444 + (i // 2) * 420; t.rounded_rectangle([X, Y, X + 705, Y + 400], 16, fill=(222, 152, 98)); p = Image.new("RGBA", (352, 170)); q = ImageDraw.Draw(p); m = lambda c, r: (47 + c * 24, 26 + r * 29)
    if not jalur: garis = [[(-1, 2), (9, 2)], [(1, 0), (9, 0)], [(1, 4), (11, 4)], [(1, 0), (1, 4)], [(5, 0), (5, 4)], [(9, 0), (9, 4)]]
    else: garis = [jalur]
    for g in garis: q.line([(m(*a)[0], m(*a)[1] + 14) for a in g], fill=(182, 112, 70, 255), width=7, joint="curve")
    for r, baris in enumerate(peta):
        for c, ch in enumerate(baris):
            x, y = m(c, r)
            if ch in "/\\": g = logam(0); g = g if ch == "/" else g.transpose(0); g = g.resize((30, 33), 0); p.paste(g, (x - 15, y - 14), g)
            if ch == "o": g = pelita.crop((0, 0, 24, 40)).resize((18, 30), 0); p.paste(g, (x - 9, y - 11), g)
    x, y = m(-1, dari); g = kristal.crop((0, 0, 38, 48)).resize((26, 33), 0); p.paste(g, (x - 13, y - 14), g)
    x, y = m(11, ke); q.polygon([(x - 6, y + 8), (x + 8, y + 15), (x - 6, y + 22)], fill=(255, 214, 104, 255), outline=(60, 30, 40, 255))
    p = p.resize((704, 340), 0); o.paste(p, (X, Y + 4), p); t.text((X + 24, Y + 352), nama, font=F(28), fill=GELAP)
o.save(AKAR / "mockup/gt/pilihan-alas-dan-pola.png")
