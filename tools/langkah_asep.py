"""Jalan ke samping Asep, delapan bingkai per rasa: kaki kiri dan kanan bergantian, tangan berlawanan dengan kaki, badan naik saat kakinya berpapasan.
Ditempel setelah bingkai 32 di asep.png dan asep-putih.png: 33 biasa, 41 takut, 49 senang, 57 sakit (tangan tetap di dada). Urutannya dipakai src/game/world.ts.
Badannya tegak lurus di bawah kepala dan wajahnya sedikit terangkat, supaya tidak terlihat menunduk.
Dijalankan setelah wajah_asep.py, lalu ekspresi.py (baris kedipnya dibuat ulang di sana). Aman dijalankan berulang. python tools/langkah_asep.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
GT = Path(__file__).resolve().parent.parent / "public/assets/gt"; W, H, Z = 40, 50, 8; Y0 = np.arange(H)[:, None]
KULIT, KULIT2 = ((244, 178, 124), (232, 160, 108), (196, 118, 80)), ((190, 128, 92), (176, 114, 82), (146, 90, 68))
BAJU = {
    "asep-putih": dict(garis=(58, 34, 52), baju=((250, 243, 224), (240, 230, 208), (208, 192, 164)), celana=((232, 220, 196), (220, 206, 180), (190, 172, 146)), jauh=((190, 174, 152), (176, 160, 140), (152, 136, 122)), celanajauh=((190, 174, 152), (176, 160, 140), (152, 136, 122)), kaki=KULIT, kakijauh=KULIT2, lipat=(196, 176, 148), lipat2=(176, 158, 134)),
    "asep": dict(garis=(41, 27, 50), baju=((248, 230, 192), (243, 222, 178), (222, 186, 146)), celana=((108, 76, 62), (95, 65, 54), (76, 47, 50)), jauh=((196, 164, 130), (182, 150, 118), (158, 126, 102)), celanajauh=((76, 52, 50), (68, 45, 47), (56, 36, 44)), kaki=((178, 54, 72), (156, 43, 66), (112, 32, 54)), kakijauh=((122, 40, 58), (108, 34, 54), (84, 28, 48)), lipat=(196, 164, 124), lipat2=(66, 43, 48)),
}

def bagian(d, T, tebal, warna, garis, halus=None):
    """Satu anggota badan: garis tepi gelap di luar badan, dan bayangan lembut di atas badan sendiri."""
    m = Image.new("L", (W * Z, H * Z)); D = ImageDraw.Draw(m)
    for (p, q), (a, b) in zip(zip(T, T[1:]), zip(tebal, tebal[1:])):
        for t in np.linspace(0, 1, 16): x, y, r = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (a + (b - a) * t) / 2; D.ellipse([(x - r) * Z, (y - r) * Z, (x + r) * Z, (y + r) * Z], fill=255)
    q = np.asarray(m.resize((W, H), Image.BOX)) > 124; t = (q | np.roll(q, 1, 0) | np.roll(q, -1, 0) | np.roll(q, 1, 1) | np.roll(q, -1, 1)) & ~q
    isi = (d[..., 3] > 0) & (d[..., :3].astype(int).sum(2) > sum(garis) + 40); d[t] = (*garis, 255)
    if halus: d[t & isi] = (*halus, 255)
    atas = np.where(q.any(0), np.argmax(q, 0), 999); bawah = np.where(q.any(0), H - 1 - np.argmax(q[::-1], 0), -1)
    d[q] = (*warna[1], 255); d[q & (Y0 == atas[None])] = (*warna[0], 255); d[q & (Y0 == bawah[None])] = (*warna[2], 255)

def putaran(b, asal, atas):
    """`asal` = bingkai tegak samping dengan wajah yang dipakai; `atas` = berapa baris teratasnya dipakai apa adanya (28 = kepala saja)."""
    B = []; g = b["garis"]; tegak = atas == 28; asal = asal.copy()
    if tegak: k = np.zeros_like(asal); k[:atas] = asal[:atas]; k[:, 21:] = np.roll(k[:, 21:], -1, 0); asal = np.roll(k, -1, 1)   # wajah terangkat satu piksel, kepala mundur satu piksel
    for i in range(8):
        d = np.zeros((H, W, 4), np.uint8); F = i / 8 * 2 * np.pi; naik = round(.9 * abs(np.sin(F)) ** 1.5); pinggul = (19.3 if tegak else 17.5, 38 - naik)
        def kaki(fase, warna, telapak_):
            a = .62 * np.cos(fase); angkat = max(0, -np.sin(fase)); lutut = (pinggul[0] + 5 * np.sin(a + .45 * angkat), pinggul[1] + 5 * np.cos(a + .45 * angkat)); telapak = (pinggul[0] + 10.6 * np.sin(a) - 1.5 * angkat, 47.2 - 3.4 * angkat)
            mata = (lutut[0] + (telapak[0] - lutut[0]) * .62, lutut[1] + (telapak[1] - lutut[1]) * .62)
            bagian(d, [telapak, (telapak[0] + 2.4, telapak[1] + 1.2 * angkat)], (3.4, 3), telapak_, g); bagian(d, [pinggul, lutut, mata], (7, 6, 5), warna, g, b["lipat2"])
        def lengan(fase, warna, kulit):
            a = -.75 * np.cos(fase); p = (19.4, 31 - naik); siku = (p[0] + 4.6 * np.sin(a), p[1] + 4.6 * np.cos(a)); c = a + .35; ujung = (siku[0] + 4.4 * np.sin(c), siku[1] + 4.4 * np.cos(c))
            bagian(d, [ujung, (ujung[0] + .9 * np.sin(c), ujung[1] + .9 * np.cos(c))], (3.6, 3.4), kulit, g); bagian(d, [p, siku, (siku[0] + 1.6 * np.sin(c), siku[1] + 1.6 * np.cos(c))], (5, 4.6, 4.4), warna, g, b["lipat"])
        if tegak: lengan(F + np.pi, b["jauh"], KULIT2)
        kaki(F + np.pi, b["celanajauh"], b["kakijauh"]); kaki(F, b["celana"], b["kaki"])
        if tegak: bagian(d, [(19.8, 31 - naik), (19.3, 36.4 - naik)], (10, 9.6), b["baju"], g, b["lipat2"]); lengan(F, b["baju"], KULIT)
        k = np.zeros_like(d); k[:atas] = asal[:atas]; k = np.roll(k, 1 - naik, 0); q = k[..., 3] > 0; d[q] = k[q]; B.append(d)
    return B

if __name__ == "__main__":
    for n, b in BAJU.items():
        d = np.asarray(Image.open(GT / f"{n}.png").convert("RGBA"))[:50, :33 * 40].copy(); f = lambda i: d[:, i * 40:i * 40 + 40]
        L = [q for i, atas in ((7, 28), (24, 28), (31, 28), (18, 38)) for q in putaran(b, f(i), atas)]
        o = np.concatenate([d, *L], 1); Image.fromarray(o).save(GT / f"{n}.png", optimize=True); print(n, o.shape[1] // 40, "bingkai")
