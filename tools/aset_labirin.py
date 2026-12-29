"""Labirin Mizan: dinding per baris, tombol permata, gerbang, balok dorong, dan tiang berapi, dari lembar Gemini
mockup/gt/sumber/labirin-benda.jpeg. Petanya dibaca dari src/game/gerbang.ts. python tools/aset_labirin.py"""
import sys, re, pathlib, colorsys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from aset_mizan import OUT
AKAR = pathlib.Path(__file__).resolve().parents[1]
S, NAIK, KIRI, LEBAR, HITAM = 44, 10, 178, 1280, (30, 20, 14, 255)
WARNA = [.585, None, .28]   # biru, merah (aslinya), hijau
simpan = lambda g, n: g.save(OUT / f"{n}.png", optimize=True)
def lembar(n): a = Image.open(AKAR / f"mockup/gt/sumber/{n}.jpeg").convert("RGB"); b = np.asarray(a).astype(int); return a, (b[..., 0] - b[..., 1] > 70) & (b[..., 2] - b[..., 1] > 70)


BANGUNAN, GT = lembar("labirin-benda"), lembar("labirin-batu")   # dinding dan tiang api; balok, tombol, dan gerbang bergaya Guardian Tales


def kotak(r, c, dari=BANGUNAN, kolom=3):
    LATAR = dari[1]; H, W = LATAR.shape; y0, x0 = r * H // 2, c * W // kolom; m = ~LATAR[y0:y0 + H // 2, x0:x0 + W // kolom]
    ys, xs = np.where(m.sum(1) > 8)[0], np.where(m.sum(0) > 8)[0]; return x0 + xs[0], y0 + ys[0], x0 + xs[-1] + 1, y0 + ys[-1] + 1


def kecil(k, w, h, tepi=True, warna=40, dari=BANGUNAN):
    """Kecilkan potongan ke piksel game; tepinya digelapkan seperti aset lain."""
    LEMBAR, LATAR = dari; t = Image.fromarray((~LATAR * 255).astype(np.uint8)).crop(k); g = np.asarray(LEMBAR.crop(k)).astype(float) * (np.asarray(t)[..., None] / 255)
    p = np.asarray(t.resize((w, h), Image.BOX)).astype(float) / 255
    o = np.dstack([np.asarray(Image.fromarray(g[..., q].astype(np.float32)).resize((w, h), Image.BOX)) for q in range(3)]) / np.maximum(p, .01)[..., None]
    o = np.clip((o - 128) * 1.12 + 128, 0, 255); o = np.asarray(Image.fromarray(o.astype(np.uint8)).quantize(warna, dither=0).convert("RGB")).astype(int).copy(); isi = p > .5
    if tepi: n = np.pad(isi, 1); garis = isi & ~(n[:-2, 1:-1] & n[2:, 1:-1] & n[1:-1, :-2] & n[1:-1, 2:]); o[garis] = o[garis] * .42
    return Image.fromarray(np.dstack([o, isi * 255]).astype(np.uint8), "RGBA")


def rona(g, h):
    """Ganti bagian merahnya saja, dibuat pucat supaya menyatu dengan batu pasirnya."""
    h = .005 if h is None else h
    a = np.asarray(g).copy(); q = a.astype(int)
    for y, x in zip(*np.where((q[..., 0] - q[..., 1] > 2 * (q[..., 1] - q[..., 2]) + 18) & (q[..., 0] > q[..., 1] + 30) & (a[..., 3] > 0))):
        _, s, v = colorsys.rgb_to_hsv(*(a[y, x, :3] / 255)); a[y, x, :3] = [int(c * 255) for c in colorsys.hsv_to_rgb(h, min(.52, s * .72), min(.8, v * .94))]
    return Image.fromarray(a)


CELAH = 5   # sela antara daun gerbang dan tembok: sisi batu yang makin tenggelam dalam bayangan
MUKA = 54   # tinggi muka bata; tebal bidang atas semua dinding = satu petak (44)


def derau(h, w, sel, rng):
    """Noda acak berpetak kasar, 0 sampai 1."""
    return np.asarray(Image.fromarray((rng.random((h // sel + 3, w // sel + 3)) * 255).astype(np.uint8)).resize(((w // sel + 3) * sel, (h // sel + 3) * sel), Image.BICUBIC))[:h, :w] / 255


def bidang(m, benih=3):
    """Bidang atas tembok dari batu tua: deretan batu penutup tebal menyusuri tepinya, tengahnya batu kasar bernoda, berlubang, dan retak. Tanpa pola bata. `m` = bagian yang termasuk bidang atas."""
    h, w = m.shape; rng = np.random.default_rng(benih); o = np.zeros((h, w, 3)); BIBIR = 10
    jarak = []                                                                              # jarak ke tepi dari atas, bawah, kiri, kanan
    for sumbu, arah in ((0, 1), (0, -1), (1, 1), (1, -1)):
        p = m.astype(int); t = np.zeros((h, w), int)
        for _ in range(16): t += p; geser = np.roll(p, arah, sumbu); tepi = [slice(None)] * 2; tepi[sumbu] = 0 if arah == 1 else -1; geser[tuple(tepi)] = p[tuple(tepi)]; p = p * geser
        jarak.append(t - 1)
    q = np.stack(jarak); d = q.min(0); sisi = q.argmin(0); isi = m
    for _ in range(BIBIR):                                                                  # sudut dalam ikut punya bibir
        n = np.pad(isi, 1, mode="edge"); isi = isi & n[:-2, :-2] & n[:-2, 2:] & n[2:, :-2] & n[2:, 2:] & n[:-2, 1:-1] & n[2:, 1:-1] & n[1:-1, :-2] & n[1:-1, 2:]
    bibir = m & ~isi; kasar = np.floor((derau(h, w, 5, rng) * .6 + derau(h, w, 2, rng) * .4) * 5) / 5
    # Tengah: batu gelap, tiga lapis noda.
    luas = np.floor(derau(h, w, 23, rng) * 5) / 5; o[:] = np.array((84, 66, 49)) * (.78 + .26 * luas + .34 * kasar)[..., None]
    n = np.pad(isi, 1, mode="edge"); redup = isi.copy()
    for k in range(4): r = redup; n = np.pad(r, 1, mode="edge"); redup = r & n[:-2, 1:-1] & n[2:, 1:-1] & n[1:-1, :-2] & n[1:-1, 2:]; o[r & ~redup] *= (.52, .72, .84, .93)[k]
    # Batu penutup: panjangnya tidak sama, tiap batu beda nada sedikit, terang di sisi atas dan kiri.
    def potong(n):
        batas, nada, x = np.zeros(n, bool), np.zeros(n), 0
        while x < n: p = int(rng.integers(17, 34)); batas[x] = True; nada[x:x + p] = rng.uniform(.88, 1.08); x += p
        return batas, nada
    (bx, nx), (by, ny) = potong(w), potong(h); datar = np.where(np.minimum(q[0], q[1]) <= np.minimum(q[2], q[3]), True, False)
    batas, nada = np.where(datar, bx[None], by[:, None]), np.where(datar, nx[None], ny[:, None]); c = np.array((166, 132, 90)) * (nada * (.82 + .3 * kasar))[..., None]
    muka = np.where((sisi == 0) | (sisi == 2), 1.22, .9); c[d <= 2] *= muka[d <= 2][:, None]; c[(d >= BIBIR - 2)] *= .8
    c[batas & (d > 0)] *= .5; c[np.roll(batas, 1, 1) & datar] *= 1.12
    gompal = (rng.random((h, w)) < .035) & (d <= 3); c[gompal | (np.roll(gompal, 1, 1) & (d <= 3))] *= .62
    o[bibir] = c[bibir]
    # Lubang kecil dan retak di tengah.
    for _ in range(int(isi.sum() / 420)):
        y, x = int(rng.integers(1, h - 2)), int(rng.integers(1, w - 4)); p = int(rng.integers(1, 4))
        if isi[y - 1:y + 2, x:x + p].all(): o[y, x:x + p] *= .6; o[y + 1, x:x + p] *= 1.28
    for _ in range(int(isi.sum() / 1500)):
        y, x = int(rng.integers(0, h)), int(rng.integers(0, w)); arah = 1 if rng.random() < .5 else -1
        for _ in range(int(rng.integers(8, 26))):
            if not (0 <= y < h and 0 <= x < w - 1 and isi[y, x]): break
            o[y, x] *= .5; o[y, x + 1] *= 1.14; y += int(rng.random() < .75); x += arah * int(rng.random() < .55)
    return Image.fromarray(np.dstack([np.clip(o, 0, 255), m * 255]).astype(np.uint8), "RGBA")


def dinding():
    peta = [re.findall(r"'([^']+)'", b) for b in re.findall(r"map: \[([^\]]+)\]", (AKAR / "src/game/gerbang.ts").read_text(encoding="utf8"))]
    # Muka batanya sepanjang dua petak supaya batanya besar.
    x0, y0, x1, y1 = kotak(1, 1); batas = y0 + round((y1 - y0) * .4); H = S + NAIK; muka = kecil((x0 + 5, batas, x1 - 5, y1 - 2), S * 2, MUKA, False, 48)
    baris = [(m, r) for m in peta for r in range(len(m))]; o = Image.new("RGBA", (LEBAR, H * len(baris))); atas = None
    for i, (m, r) in enumerate(baris):
        g = Image.new("RGBA", (LEBAR, H)); d = ImageDraw.Draw(g); n = len(m)
        padat = lambda c, q: not 0 <= c < 21 or m[q][c] == "#"
        sendiri = lambda c, q: 0 < c < 20 and 0 < q < n - 1 and padat(c, q) and not any(padat(c + a, q + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        w = lambda c, q: 0 <= q < n and padat(c, q) and not sendiri(c, q)
        puncak = lambda c, q: w(c, q) and w(c, q + 1)   # petak terbawah tiap dinding seluruhnya muka bata
        if r == 0:
            k = np.zeros((n * S, LEBAR), bool)
            for q in range(n):
                for c in range(-5, 26):
                    if puncak(c, q): x = KIRI + c * S; k[q * S:q * S + S, max(0, x):x + S] = True
            atas = bidang(np.vstack([np.zeros((1, LEBAR), bool), k])).crop((0, 1, LEBAR, n * S + 1))   # tepi utaranya ikut berbingkai
        for c in range(-5, 26):
            if not w(c, r): continue
            x = KIRI + c * S; k0, k1 = max(0, x), min(LEBAR, x + S); a, b = x, x + S - 1
            if puncak(c, r):
                g.paste(atas.crop((k0, r * S, k1, r * S + S)), (k0, 0)); kiri, kanan, utara, selatan = not w(c - 1, r), not w(c + 1, r), not w(c, r - 1), not puncak(c, r + 1)
                if puncak(c, r + 1): g.paste(atas.crop((k0, r * S + S, k1, r * S + S + NAIK)), (k0, S))
                kiri, kanan = kiri or not puncak(c - 1, r), kanan or not puncak(c + 1, r)
                if utara: d.line([a, 0, b, 0], fill=HITAM)
                if kiri: d.line([a, 0, a, S - 1 if selatan else H - 1], fill=HITAM)
                if kanan: d.line([b, 0, b, S - 1 if selatan else H - 1], fill=HITAM)
            else:
                g.paste(muka.crop((c % 2 * S, 0, c % 2 * S + S, MUKA)), (x, 0)); d.line([a, 0, b, 0], fill=(228, 188, 118, 255)); d.line([a, 1, b, 1], fill=HITAM); d.line([a, H - 1, b, H - 1], fill=HITAM)
                if not w(c - 1, r) or puncak(c - 1, r): d.line([a, 0, a, H - 1], fill=HITAM)
                if not w(c + 1, r) or puncak(c + 1, r): d.line([b, 0, b, H - 1], fill=HITAM)
        o.paste(g, (0, i * H))
    o = Image.merge("RGBA", (*o.convert("RGB").quantize(72, dither=0).convert("RGB").split(), o.getchannel("A"))); simpan(o, "labirin")


def benda():
    gt = lambda r, c, w, h: kecil(kotak(r, c, GT, 2), w, h, True, 28, GT)
    # Balok lebih kecil dari pemicunya, dengan bayangan yang menempel di kakinya: pemicu di bawahnya selalu kelihatan.
    o = Image.new("RGBA", (44, 48)); d = ImageDraw.Draw(o)
    for k, alfa in ((0, 60), (3, 105)): d.rounded_rectangle([4 + k, 34, 39 - k, 47 - k], 5, fill=(16, 10, 6, alfa))
    b = gt(0, 0, 30, 36); o.alpha_composite(b, (7, 7)); simpan(o, "batu-dorong")
    x0, y0, x1, y1 = kotak(1, 2); api = y1 - round((x1 - x0) * 1.2); simpan(kecil((x0, api, x1, y1), 40, 48), "tiang-api")
    o = Image.new("RGBA", (S * 6, S)); naik, turun = gt(0, 1, S, S), gt(1, 0, S, S)   # tepat satu ubin, supaya tidak menimpa tembok di sebelahnya
    for i, h in enumerate(WARNA): a, b = rona(naik, h), rona(turun, h); o.paste(a, (i * S * 2, 0), a); o.paste(b, (i * S * 2 + S, 0), b)
    simpan(o, "tombol")


PINTU, PILIHAN = lembar("pintu-kayu"), 0


def papan(n):
    """Kotak pintu ke-`n` (0-2) di lembar pintu."""
    m = ~PINTU[1]; m = m & (np.asarray(PINTU[0]).astype(int).sum(2) < 640); b, k = m.shape[1] // 3, n * (m.shape[1] // 3); q = m[:, k:k + b]
    ys, xs = np.where(q.sum(1) > 60)[0], np.where(q.sum(0) > 60)[0]; return k + int(xs[0]), int(ys[0]), k + int(xs[-1]) + 1, int(ys[-1]) + 1


def gerbang():
    """Enam gambar tiap warna: satu balok kayu selebar dua ubin yang turun masuk ke lantai. Tanpa bingkai, diberi sela dari tembok. Mukanya pintu kayu biasa; warnanya hanya terlihat dari atas."""
    H, L = S + MUKA, S * 2; w = L - CELAH * 2; o = Image.new("RGBA", (L * 18, H)); rng = np.random.default_rng(8)
    # Pintunya dari lembar Gemini yang sepasang dengan gambar temboknya; nadanya ditarik sedikit ke batu pasir.
    x0, y0, x1, y1 = kotak(1, 1); batas = y0 + round((y1 - y0) * .4)
    kayu = np.asarray(kecil(papan(PILIHAN), w, MUKA, False, 40, PINTU).convert("RGB")).astype(float) * np.array((1.0, 1.17, 1.1))
    # Sela: bata dan batu penutup temboknya diteruskan ke dalam, makin gelap ke arah pintu.
    bata = np.asarray(kecil((x0 + 5, batas, x1 - 5, y1 - 2), S * 2, MUKA, False, 48).convert("RGB")).astype(float)
    sela = np.zeros((H, CELAH, 3)); sela[S:] = bata[:, 20:20 + CELAH]; sela[:S] = np.array((166, 132, 90)) * (.82 + .3 * derau(S, CELAH, 3, rng))[..., None]
    for b in (15, 33): sela[b] *= .6
    sela *= np.array((.66, .5, .38, .29, .22))[None, :, None]; sela[S - 1:S + 1] *= .55; sela[S + 1] *= 1.35; sela[0] = sela[-1] = HITAM[:3]; sela[1:4] *= np.array((1.25, 1.15, 1.05))[:, None, None]
    sela = Image.fromarray(np.clip(sela, 0, 255).astype(np.uint8))
    for i, h in enumerate(WARNA):
        warna = np.array(colorsys.hsv_to_rgb(.005 if h is None else h, .46, .74)) * 255
        a = np.asarray(bidang(np.pad(np.ones((S - 2, w - 2), bool), 1))).astype(float).copy(); t = a[11:S - 11, 11:w - 11, :3]; t[:] = t.mean(2, keepdims=True) / 66 * (warna * .62 + np.array((150, 116, 78)) * .3) * .9   # atasnya batu berwarna, senada pemicunya
        balok = Image.new("RGBA", (w, H)); d = ImageDraw.Draw(balok); J = lambda v: Image.fromarray(np.clip(v, 0, 255).astype(np.uint8))
        balok.paste(J(a), (0, 0)); balok.paste(J(kayu), (0, S)); d.rectangle([0, 0, w - 1, S - 1], outline=HITAM); d.rectangle([0, S, w - 1, H - 1], outline=HITAM)
        for k in range(5):
            turun = round(H * k / 5); f = Image.new("RGBA", (L, H))
            for a0, g in ((0, sela), (L - CELAH, sela.transpose(Image.FLIP_LEFT_RIGHT))): f.paste(g.crop((0, turun, CELAH, H)), (a0, turun))
            f.paste(balok.crop((0, 0, w, H - turun)), (CELAH, turun)); o.paste(f, ((i * 6 + k) * L, 0))
    simpan(o, "gerbang")


if __name__ == "__main__":
    dinding(); benda(); gerbang()
