"""Asep mendorong benda. Keluaran dorong.png: 12 bingkai 40x50 per baris (0-3 samping, 4-7 ke depan, 8-11 ke belakang); baris 1 baju biasa, baris 2 baju putih.
Tangan samping berhenti di x 28 supaya menempel di tepi bendanya. Dijalankan setelah langkah_asep.py. python tools/dorong_asep.py [keluaran]"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image
import langkah_asep as J
H, W = 50, 40; J.W, J.H = W, H; J.Y0 = np.arange(H)[:, None]

def tempel(d, k):
    q = k[..., 3] > 0; d[q] = k[q]

def samping(f, b, i):
    """Badan condong ke depan, kedua tangan lurus ke benda, kaki belakang menolak tanah."""
    g = b["garis"]; d = np.zeros((H, W, 4), np.uint8); F = i / 4 * 2 * np.pi; tekan = i % 2; pinggul = (13.6, 38.4); bahu = (19 + .4 * tekan, 32.6 + tekan * .6)
    def kaki(fase, celana, sepatu):
        a = .5 * np.cos(fase) - .3; naik = max(0, -np.sin(fase)); lutut = (pinggul[0] + 5 * np.sin(a + .5 * naik + .25), pinggul[1] + 5 * np.cos(a + .5 * naik + .25)); t = (pinggul[0] + 10.4 * np.sin(a), 47.2 - 2.4 * naik)
        m = tuple(p + (q - p) * .62 for p, q in zip(lutut, t)); J.bagian(d, [t, (t[0] + 2.4, t[1])], (3.4, 3), sepatu, g); J.bagian(d, [pinggul, lutut, m], (7, 6, 5), celana, g, b["lipat2"])
    def lengan(p, t, baju, kulit):
        siku = ((p[0] + t[0]) / 2 - .4, (p[1] + t[1]) / 2 + 1.7); J.bagian(d, [t, (t[0] + .5, t[1] - 1.2)], (3.8, 3.2), kulit, g); J.bagian(d, [p, siku, (t[0] - 2, t[1] + .2)], (5, 4.6, 4.2), baju, g, b["lipat"])
    lengan((bahu[0] + 1.4, bahu[1]), (27.6, 33.8), b["jauh"], J.KULIT2)
    kaki(F + np.pi, b["celanajauh"], b["kakijauh"]); kaki(F, b["celana"], b["kaki"])
    J.bagian(d, [bahu, ((bahu[0] + pinggul[0]) / 2, 35), (14.2, 37.6)], (9.8, 9.8, 9), b["baju"], g, b["lipat2"]); lengan(bahu, (27.2, 37), b["baju"], J.KULIT)
    # Dagunya langsung bertemu kerah, sama seperti saat berjalan: tidak ada leher yang terlihat di antaranya.
    k = np.zeros_like(d); k[:28] = f(7)[:28]; tempel(d, np.roll(k, 1 + tekan, 0)); return d

def tegak(f, b, i, belakang):
    """Ke depan: menunduk ke benda di bawah, tangan di atasnya. Ke belakang: punggung condong, tangan lurus ke benda di depannya."""
    g = b["garis"]; asal = f((4 if belakang else 1) + (i // 2) if i % 2 == 0 and not belakang else (4 + i // 2 if i % 2 == 0 else 3 if belakang else 0)).copy(); tekan = i % 2; turun = 1 + tekan
    asal[30:45, :13] = 0; asal[30:45, 27:] = 0
    d = np.zeros((H, W, 4), np.uint8); d[43:] = asal[43:]; badan = np.zeros_like(d); badan[28:43] = asal[28:43]; kepala = np.zeros_like(d); kepala[:30] = asal[:30]
    if belakang:
        # Kedua tangan lurus ke benda di depannya: dari belakang yang tampak hanya lengan bajunya, telapaknya tertutup kepala.
        for s in (-1, 1): J.bagian(d, [(19.5 + s * 5.6, 33.6 + turun), (19.5 + s * 8.4, 35 + turun - tekan * .6), (19.5 + s * 8, 28 + turun)], (4.8, 4.4, 3.8), b["baju"], g, b["lipat"])
        tempel(d, np.roll(badan, turun, 0)); tempel(d, np.roll(kepala, turun, 0)); return d
    tempel(d, np.roll(badan, turun, 0))
    for s in (-1, 1): p, e, t = (19.5 + s * 7, 33.4 + turun), (19.5 + s * 9.6, 38 + turun), (19.5 + s * 6, 43.2 + tekan * .6); J.bagian(d, [t, (t[0] - s * .8, t[1] + .6)], (4, 3.6), J.KULIT, g); J.bagian(d, [p, e, (t[0] + s * 1.2, t[1] - 1.8)], (5.2, 5, 4.4), b["baju"], g, b["lipat"])
    tempel(d, np.roll(kepala, turun + 1, 0)); return d

if __name__ == "__main__":
    B = []
    for n in ("asep", "asep-putih"):
        L = np.asarray(Image.open(J.GT / f"{n}.png").convert("RGBA")); f = lambda i: L[:50, i * 40:i * 40 + 40]; b = J.BAJU[n]
        B.append(np.concatenate([samping(f, b, i) for i in range(4)] + [tegak(f, b, i, False) for i in range(4)] + [tegak(f, b, i, True) for i in range(4)], 1))
    Image.fromarray(np.concatenate(B, 0)).save(Path(sys.argv[1]) if len(sys.argv) > 1 else J.GT / "dorong.png", optimize=True)
