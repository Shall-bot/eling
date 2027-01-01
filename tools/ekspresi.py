"""Kedip dan ekspresi untuk semua tokoh. Langkah PALING AKHIR, setelah semua alat gambar tokoh; aman dijalankan berulang.
Tiap lembar tokoh ditambah ke bawah: untuk setiap rasa ada blok mata terbuka lalu mata tertutup. Blok pertama = gambar aslinya.
Daftar rasanya ditulis ke src/content/wajah.ts dan dipakai src/game/faces.ts. python tools/ekspresi.py [keluaran]"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).parents[1]; G = R / "public/assets/gt"; OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else G
RASA = ["", "senang", "cemas", "takut", "marah"]
BERASA = ["teman", "bartender", "dj", *[f"tamu{i}" for i in range(1, 7)], "kakek", "anak", "bos", "ibu", "suster", *[f"bangkit{i}" for i in range(1, 13)],
          *[f"{n}-putih" for n in ("teman", "bartender", "kakek", "anak", "bos", "ibu", "tamu1", "tamu3", "tamu5", "tamu6")]]
KEDIP = ["asep", "asep-putih", "menoleh", "amal-rapi", "amal-kumal", "ihram", "sujud", "uang", "makanan", "tengkar1", "tengkar2", "joget", "judi", "setang", "selfie", "ibu-samping", "suster-samping"]
HITAM = np.array((42, 28, 48)); beda = lambda a, b: np.abs(a.astype(int) - np.asarray(b).astype(int)).sum(-1)

def putih(d):
    c = d[..., :3].astype(int); return (d[..., 3] > 200) & (c.min(-1) > 150) & (c.max(-1) - c.min(-1) < 46)

def mata(d, kacamata=False, lebar=False, samping=False):
    """Daftar mata: (y0, y1, x0, x1, topeng, warna kulit). Dicari dari putih matanya."""
    p = putih(d); hasil = []
    for x0, x1 in ((11, 18), (22, 29)) if p[17:25, 11:18].any() and p[17:25, 22:29].any() else ((20, 29),):
        depan = x1 - x0 == 7; ys, xs = np.nonzero(p[15 if not depan else 17:25 if depan else 22, x0:x1]); ys = ys + (17 if depan else 15); xs = xs + x0
        if not len(ys): continue
        # Gugus putih yang bersebelahan dengan piksel gelap (bukan jenggot, alis, atau kain).
        baik = [(y, x) for y, x in zip(ys, xs) if any(d[y, q, 3] and d[y, q, :3].astype(int).sum() < 235 for q in (x - 2, x - 1, x + 1, x + 2) if 0 <= q < 40)]
        if not baik: continue
        if lebar:                                                    # mata Asep yang membelalak: ikutkan semua putih yang tersambung
            semua = set(baik); semua_p = {(y, x) for y, x in zip(*np.nonzero(p[14:26, x0:x1]))}; semua_p = {(y + 14, x + x0) for y, x in semua_p}
            for _ in range(6): semua |= {(y, x) for y, x in semua_p if {(y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)} & semua}
            baik = sorted(semua)
        ys = np.array([y for y, _ in baik]); xs = np.array([x for _, x in baik]); y0 = ys.min(); y1 = min(ys.max(), y0 + 4); xs = xs[(ys <= y1)]
        if depan: kulit = np.median(d[y0:y1 + 2, 19:21, :3].reshape(-1, 3), 0)
        else: kulit = np.median(d[y0:y1 + 1, max(0, xs.min() - 3):xs.min() - 1, :3].reshape(-1, 3), 0)
        a, b = max(x0, xs.min() - 3), min(x1, xs.max() + 4); yb = y1 + (1 if (depan or samping) and not kacamata else 0); ya = y0 - (1 if lebar else 2 if samping and not depan else 0); m = np.zeros(d.shape[:2], bool); m[ya:yb + 1, a:b] = beda(d[ya:yb + 1, a:b, :3], kulit) > 95
        if kacamata: m[:, :13] = m[:, 17:23] = m[:, 27:] = False
        # Hanya yang tersambung dengan putihnya.
        s = np.zeros_like(m); s[ys[ys <= y1], xs] = True
        for _ in range(4): q = s.copy(); q[1:] |= s[:-1]; q[:-1] |= s[1:]; q[:, 1:] |= s[:, :-1]; q[:, :-1] |= s[:, 1:]; s = q & (m | s)
        cols = np.nonzero(s.any(0))[0]
        if len(cols) and s[yb].any(): y1 = yb
        if len(cols) and len(cols) <= 6: hasil.append((y0, y1, cols.min(), cols.max(), s, kulit))
    return hasil if len(hasil) != 1 or hasil[0][2] >= 19 else []

def sepuh(d):
    """Dua kakek tampak samping: jenggot putihnya mengecoh pencari mata, jadi kotak matanya dicatat."""
    ys, xs = np.nonzero(putih(d)[14:20, 22:26])
    if not len(ys): return []
    y1 = ys.max() + 14; k = np.median(d[y1 - 1:y1 + 1, 19:22, :3].reshape(-1, 3), 0); s = np.zeros(d.shape[:2], bool); s[y1 - 3:y1 + 1, 22:28] = beda(d[y1 - 3:y1 + 1, 22:28, :3], k) > 70
    return [(y1 - 3, y1, 23, 26, s, k)]

def duduk(d):
    """Pose duduk memeluk lutut (dipakai di home): wajahnya serong, jadi letak matanya dicatat."""
    M = []
    for y0, y1, x0, x1, kx in ((18, 22, 17, 20, 22), (16, 21, 26, 28, 24)):
        k = np.median(d[y0 + 1:y1, kx:kx + 1, :3].reshape(-1, 3), 0); s = np.zeros(d.shape[:2], bool); s[y0:y1 + 1, x0:x1 + 1] = beda(d[y0:y1 + 1, x0:x1 + 1, :3], k) > 70; M.append((y0, y1 - 1, x0, x1, s, k))
    return M

def pejam(d, M, bulu=False):
    d = d.copy()
    for y0, _, x0, x1, _, k in M if bulu else ():                                    # bulu mata di luar matanya ikut hilang
        for x in range(max(0, x0 - 2), min(40, x1 + 3)):
            for y in (y0 - 1, y0):
                if d[y, x, 3] and d[y, x, :3].astype(int).sum() < 235 and beda(d[y - 1, x, :3], k) < 60: d[y, x, :3] = k
    for y0, y1, x0, x1, s, k in M:
        d[s, :3] = k; d[y1 - 1, x0:x1 + 1, :3] = HITAM * .75 + k * .25
        d[y1 - 1, x0:x1 + 1, 3] = 255
    return d

def rupa(d, M, rasa, berjenggot, alis_tetap):
    """Alis, mulut, dan bukaan mata menurut rasanya; hanya untuk wajah tampak depan."""
    if not rasa or len(M) != 2: return d, M
    d = d.copy(); y0, y1, k = M[0][0], M[0][1], M[0][5]; gelap = k * .52 + np.array((20, 0, 6)); r = y1 + 4
    if not berjenggot:
        area = d[r - 1:r + 2, 16:24]; lain = beda(area[..., :3], k) > 40; baris = np.nonzero(lain[:, 1:7].sum(1) >= 2)[0]
        if len(baris): r = r - 1 + baris.max()
        for y in range(r - 1, min(r + 2, y1 + 6)):
            q = (beda(d[y, 16:24, :3], k) > 26) & (d[y, 16:24, 3] > 0); d[y, 16:24][q, :3] = k
        def g(y, xs, w=gelap): d[y, list(xs), :3] = w
        if rasa == "senang": g(r, range(18, 22)); g(r - 1, (17, 22)); g(r - 1, range(18, 22), np.array((250, 240, 232)) * .9 + k * .1)
        elif rasa == "cemas": g(r - 1, range(18, 22)); g(r, (17, 22))
        elif rasa == "marah": g(r - 1, range(18, 22), HITAM); g(r, (17, 22), HITAM)
        elif rasa == "takut": g(r - 1, range(18, 22), (110, 34, 42)); g(r, range(18, 22), (176, 70, 70)); g(r, (17, 22), (110, 34, 42)); 
    if not alis_tetap:
        for sisi, (a, b) in enumerate(((11, 18), (22, 29))):
            t = d[y0 - 4:y0, a:b].copy(); topeng = (beda(t[..., :3], k) > 95) & (t[..., 3] > 0)
            for c in range(b - a):
                dalam = c if sisi == 0 else b - a - 1 - c            # 0 = luar, 6 = dekat hidung
                geser = {"cemas": -1 if dalam >= 4 else 0, "takut": -1, "marah": 1 if dalam >= 4 else 0, "senang": 0}[rasa]
                ys = [y for y in range(1, 4) if topeng[y, c]]
                if not geser or not ys or topeng[0, c]: continue     # menempel ke rambut: biarkan
                for y in ys: d[y0 - 4 + y, a + c, :3] = k
                for y in ys:
                    z = y + geser
                    if z < 4: d[y0 - 4 + z, a + c, :3] = t[y, c, :3]
    if rasa == "takut":                                              # mata membelalak
        for _, _, x0, x1, s, _ in M:
            d[s, :3] = k; w = min(4, x1 - x0 + 1); p = x0 + (x1 - x0 + 1 - w) // 2; t = max(y0 - 1, y1 - 3); d[t:y1 + 1, p:p + w, :3] = (252, 250, 246); d[t + 1:t + 3, p + 1:p + 3, :3] = HITAM; d[t + 1, p + 1, :3] = (120, 112, 130)
            s[t:y1 + 1, p:p + w] = True
        for y, x in ((y0 - 3, 27), (y0 - 2, 27), (y0 - 2, 28), (y0 - 1, 27)):
            if beda(d[y, x, :3], k) < 60: d[y, x, :3] = (128, 206, 246)
    return d, M

def lembar(nama, rasa):
    asal = (R / "mockup/muka-asli/umat.png") if nama == "umat" else R / f"mockup/muka-asli/{nama}.png" if nama in ("selamat", "gentar") else G / f"{nama}.png"
    a = np.asarray(Image.open(asal).convert("RGBA")); a = a if nama in ("umat", "selamat", "gentar") else a[:50]; baris, kolom = a.shape[0] // 50, a.shape[1] // 40; blok = []; ada = 0
    jenggot = nama.split("-")[0] in ("dj", "kakek", "tamu5", "bangkit10", "bangkit12"); tetap = nama.startswith("bos")
    for rs in rasa:
        buka, tutup = a.copy(), a.copy()
        for i in range(baris * kolom):
            y, x = i // kolom * 50, i % kolom * 40; d = a[y:y + 50, x:x + 40]
            if nama == "umat": jenggot = i // kolom in (9, 11)
            if nama == "umat" and i // kolom >= 16 and i // kolom != 22: alis(buka[y:y + 50, x:x + 40]); d = buka[y:y + 50, x:x + 40]
            balik = nama == "tengkar2"; M = mata(d[:, ::-1] if balik else d, nama.startswith("suster"), nama.startswith("asep"), nama in ("selamat", "gentar") or (nama == "umat" and i // kolom not in (12, 13)))
            if balik: M = [(p, q, 39 - w, 39 - v, t[:, ::-1], k) for p, q, v, w, t, k in M]
            if nama.startswith("asep") and i == 11: M = duduk(d)
            if nama == "umat" and i // kolom in (12, 13): M = sepuh(d)
            e, M2 = rupa(d, M, rs, jenggot, tetap); ada += bool(M)
            buka[y:y + 50, x:x + 40] = e; tutup[y:y + 50, x:x + 40] = pejam(e, M2, nama in ('ibu', 'ibu-putih', 'bangkit4', 'bangkit5', 'bangkit6', 'makanan') or (nama == 'umat' and i // kolom in (3, 4, 5)))
        blok += [buka, tutup]
    Image.fromarray(np.concatenate(blok)).save(OUT / f"{nama}.png", optimize=True)
    return {"n": baris * kolom, "rasa": rasa}, ada // len(rasa)

# Bentuk alis tampak samping: (geser ke atas, kolom dari belakang ke hidung). Tebal di dekat hidung, meruncing ke belakang.
ALIS = {"": ((1, (1, 2, 3, 4)), (0, (0, 3, 4, 5))), "senang": ((2, (1, 2, 3, 4)), (1, (0, 1, 4, 5))), "takut": ((2, (4, 5)), (1, (2, 3, 4, 5)), (0, (0, 1, 2)))}
def alis(d, rasa=""):
    """Mengganti alis garis lurus orang tampak samping dengan alis berbentuk, sewarna rambutnya."""
    for y in range(10, 17):
        gelap = [x for x in range(20, 28) if d[y, x, 3] and d[y, x, :3].astype(int).sum() < 230]
        k = d[y + 1, 24, :3].copy()
        while len(gelap) > 6: gelap = gelap[1:]                                       # ujung kirinya bisa bersambung dengan rambut
        if len(gelap) < 5 or gelap[-1] - gelap[0] > 6 or beda(d[y + 1, 21:27, :3], k).max() > 60 or beda(d[y - 1, 23:26, :3], k).max() > 60: continue
        x0 = gelap[0]; d[y, gelap, :3] = k; w = np.median(d[8:13, 13:18, :3].reshape(-1, 3), 0); w = w * min(1, 150 / max(1, w.sum())) if w.sum() < 260 else w * .72
        for naik, kolom in ALIS[rasa]:
            for x in kolom: d[y - naik, x0 + x, :3] = w
        return

def selamat():
    """Yang selamat di Shirath: tiga orang tampak samping (baris 0-2 = umat 20, 15, 21) dan penunggang kudanya, semuanya tersenyum."""
    A = R / "mockup/muka-asli"; u = np.asarray(Image.open(A / "umat.png").convert("RGBA")); o = np.concatenate([u[r * 50:r * 50 + 50] for r in (20, 15, 21)]).copy()
    for b in range(3):
        for i in range(7):
            d = o[b * 50:b * 50 + 50, i * 40:i * 40 + 40]; M = mata(d)
            if len(M) != 1: continue
            alis(d, "senang"); y1, k = M[0][1], M[0][5]; gelap = k * .5 + np.array((18, 0, 6)); m = y1 + (5 if b != 1 else 4)
            tepi = max(x for x in range(24, 34) if d[m + (b != 1), x, 3] and beda(d[m + (b != 1), x, :3], k) < 60)      # piksel kulit terdepan
            if b != 1: d[m, tepi - 3:tepi + 1, :3] = k; d[m, tepi + 1] = d[m + 1, tepi + 1]                               # garis mulut lamanya dihapus
            d[m - 1, tepi - 4, :3] = gelap; d[m, tepi - 3:tepi + 1, :3] = (250, 242, 234); d[m, tepi - 4, :3] = gelap; d[m + 1, tepi - 3:tepi, :3] = gelap
            d[m - 2, tepi - 6:tepi - 4, :3] = k * .72 + np.array((238, 96, 90)) * .28
    Image.fromarray(o).save(A / "selamat.png")
    h = np.asarray(Image.open(A / "s-kuda.png").convert("RGBA")).copy(); acuan = h[10:30, 62:82].astype(int).copy(); kulit, gelap = (206, 155, 110), (43, 33, 32)
    for i in range(6):
        f = h[:, i * 122:i * 122 + 122]
        dy, dx = min(((y, x) for y in range(-5, 6) for x in range(-5, 6)), key=lambda v: np.abs(f[10 + v[0]:30 + v[0], 62 + v[1]:82 + v[1]].astype(int) - acuan).sum())
        def g(y, a, b, w): f[y + dy, a + dx:b + dx + 1, :3] = w
        g(17, 69, 72, kulit); g(16, 67, 71, gelap); g(17, 76, 77, kulit); g(16, 76, 79, gelap)       # alisnya tidak lagi mengerut
        g(25, 69, 76, kulit); g(26, 70, 75, kulit); g(27, 70, 75, (64, 56, 51)); g(24, 70, 75, (64, 56, 51))
        g(24, 69, 69, gelap); g(24, 76, 76, gelap); g(25, 70, 75, (250, 242, 234)); g(26, 71, 74, (150, 58, 56))
    Image.fromarray(h).save(OUT / "s-kuda.png", optimize=True)

def gentar():
    """Yang gemetar dan yang jatuh di Shirath (baris 0-1 = umat 16, 19), tampak samping: mata membelalak, alis terangkat, mulut menganga, berkeringat."""
    A = R / "mockup/muka-asli"; u = np.asarray(Image.open(A / "umat.png").convert("RGBA")); o = np.concatenate([u[r * 50:r * 50 + 50] for r in (16, 19)]).copy()
    for b in range(2):
        for i in range(7):
            d = o[b * 50:b * 50 + 50, i * 40:i * 40 + 40]; M = mata(d, samping=True)
            if len(M) != 1: continue
            y0, y1, _, _, s, k = M[0]
            d[s, :3] = k
            alis(d, "takut")
            t = y1 - 3; d[t:t + 4, 23:27, :3] = (252, 250, 246); d[t + 1:t + 3, 25:27, :3] = HITAM        # mata bulat, pupil kecil
            m = y1 + 4; mulut = (92, 24, 38); d[m - 1, 26:29, :3] = mulut; d[m:m + 2, 25:29, :3] = mulut; d[m + 1, 26:28, :3] = (190, 78, 80)
            d[t - 1:t + 2, 20, :3] = d[t, 19, :3] = d[t + 1, 19, :3] = (128, 206, 246)
    Image.fromarray(o).save(A / "gentar.png")

daftar = {}
gentar(); daftar["gentar"], c = lembar("gentar", [""]); print("gentar", c)
selamat(); daftar["selamat"], c = lembar("selamat", [""]); print("selamat", c)
for n in BERASA: daftar[n], c = lembar(n, RASA); print(n, c, end="; ")
for n in KEDIP: daftar[n], c = lembar(n, [""]); print(n, c, end="; ")
daftar["umat"], c = lembar("umat", ["cemas"]); print("umat", c)
if OUT == G:
    (R / "src/content/wajah.ts").write_text("// Dibuat oleh tools/ekspresi.py; jangan diubah dengan tangan.\nexport type Rasa = '' | 'senang' | 'cemas' | 'takut' | 'marah';\n/** Lembar tokoh yang bisa berkedip: jumlah bingkai aslinya dan urutan rasanya. */\nexport const WAJAH: Record<string, { n: number; rasa: Rasa[] }> = " + json.dumps(daftar).replace('"', "'") + ";\n", encoding="utf8", newline="\n")
