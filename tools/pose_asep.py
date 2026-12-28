"""Pose Asep menyapa dan berteriak, disusun dari badan pose berdirinya sendiri supaya bentuk, baju, dan garis tepinya sama.
Dijalankan setelah aset_klub.py dan aset_baats.py; menulis ulang bingkai 9 dan 10 di lembar yang sudah jadi."""
from pathlib import Path
import numpy as np
from PIL import Image
from lengan_atas import angkat, tepi

GT = Path(__file__).parent.parent / "public/assets/gt"
KULIT, KULIT2 = (236, 168, 116), (205, 128, 88)

def sapa(diam, kain, teduh, garis):
    d = diam.copy()
    # Mulut terbuka menggantikan senyumnya.
    d[25:28, 16:23] = d[27, 15]
    d[25, 17:23] = (104, 42, 48, 255); d[26, 17:23] = (152, 48, 52, 255); d[27, 18:22] = (234, 98, 98, 255)
    return angkat(d, kain, teduh, garis, KULIT, KULIT2)


def teriak(diam, lama, garis):
    """Badan berkain putih dari pose berdiri, kepala dan lengan dari pose berteriak."""
    d = diam.copy()
    d[:30] = 0
    d[30:44, :12] = 0
    d[30:44, 28:] = 0
    atas = lama[:36]
    d[:36][atas[..., 3] > 0] = atas[atas[..., 3] > 0]
    for y in range(23, 36):
        for x in [*range(4, 11), *range(28, 36)]:
            r, g, b, a = (int(v) for v in d[y, x])
            if a and r > 200 and g > 165 and b < 212: d[y, x] = (238, 231, 214, 255) if g > 195 else (214, 200, 178, 255)
    tepi(d, garis, 4, 36, 34, 43)
    return d


for nama, kain, teduh, garis in (("asep", (243, 222, 178), (222, 186, 146), (44, 28, 46)), ("asep-putih", (240, 233, 217), (212, 192, 170), (48, 42, 72))):
    p = GT / f"{nama}.png"; d = np.asarray(Image.open(p).convert("RGBA")).copy()
    f = lambda k: d[:, k * 40:k * 40 + 40].copy()
    if nama == "asep-putih": d[:, 360:400] = teriak(f(0), f(9), garis)
    d[:, 400:440] = sapa(f(0), kain, teduh, garis)
    Image.fromarray(d).save(p, optimize=True)
