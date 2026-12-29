"""Versi ringan gambar game untuk situs, tanpa mengubah satu piksel pun (WebP lossless, termasuk warna di balik piksel tembus pandang).
PNG di public/assets/gt tetap sumbernya; hasilnya di ringan/gt dan dipakai saat `npm run build` (vite.config.ts). Jalankan ini setiap kali ada PNG yang berubah.
Musik dan foto kredit (JPG) tidak disentuh, karena mengompresnya lagi menurunkan kualitas.
python tools/padatkan.py"""
import hashlib, io, json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image
AKAR = Path(__file__).parent.parent; ASAL, HASIL = AKAR / "public/assets/gt", AKAR / "ringan/gt"
sidik = lambda p: hashlib.sha1(p.read_bytes()).hexdigest()


def gambar(p):
    a = Image.open(p).convert("RGBA"); b = io.BytesIO(); (a.convert("RGB") if a.getextrema()[3][0] == 255 else a).save(b, "WEBP", lossless=True, quality=100, method=6, exact=True)
    assert Image.open(io.BytesIO(b.getvalue())).convert("RGBA").tobytes() == a.tobytes(), p
    (HASIL / (p.stem + ".webp")).write_bytes(b.getvalue()); return p.name, sidik(p)


if __name__ == "__main__":
    HASIL.mkdir(parents=True, exist_ok=True); daftar = HASIL.parent / "daftar.json"; lama = json.loads(daftar.read_text()) if daftar.exists() else {}
    semua = sorted(ASAL.glob("*.png")); baru = [p for p in semua if lama.get(p.name) != sidik(p) or not (HASIL / (p.stem + ".webp")).exists()]
    with ProcessPoolExecutor(8) as e: lama.update(e.map(gambar, baru))
    ada = {p.name for p in semua}; lama = {k: v for k, v in sorted(lama.items()) if k in ada}; daftar.write_text(json.dumps(lama, indent=0) + "\n")
    for p in HASIL.glob("*.webp"):
        if p.stem + ".png" not in ada: p.unlink()
    print(len(baru), "gambar baru; PNG %d KB -> WebP %d KB" % (sum(p.stat().st_size for p in semua) // 1024, sum(p.stat().st_size for p in HASIL.glob("*.webp")) // 1024))
