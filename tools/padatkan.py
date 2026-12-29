"""Versi ringan gambar dan suara game untuk situs. Gambar: tanpa mengubah satu piksel pun (WebP lossless, termasuk warna di balik piksel tembus pandang).
PNG di public/assets/gt tetap sumbernya; hasilnya di ringan/gt dan dipakai saat `npm run build` (vite.config.ts). Suara: MP3 di public/assets/audio jadi Opus di ringan/audio; MP3-nya tetap ikut tayang untuk browser yang tidak bisa Opus.
Jalankan ini setiap kali ada PNG atau MP3 yang berubah. Foto kredit (JPG) tidak disentuh.
python tools/padatkan.py"""
import hashlib, io, json, subprocess
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
from PIL import Image
AKAR = Path(__file__).parent.parent; ASAL, HASIL = AKAR / "public/assets/gt", AKAR / "ringan/gt"
SUARA, OPUS = AKAR / "public/assets/audio", AKAR / "ringan/audio"
# kbps; bawaannya 56. Yang berisi banyak nada tipis atau hentakan pendek diberi lebih supaya bedanya tidak terdengar.
LAJU = {"menu": 72, "lapang": 72, "grave": 64, "kobar": 96, "dialog": 96, "terjun": 96, "click": 72}
LEWAT = {"intro1", "hover"}  # intro diputar langsung oleh entrance; hover tidak dipakai
sidik = lambda p: hashlib.sha1(p.read_bytes()).hexdigest()


def gambar(p):
    a = Image.open(p).convert("RGBA"); b = io.BytesIO(); (a.convert("RGB") if a.getextrema()[3][0] == 255 else a).save(b, "WEBP", lossless=True, quality=100, method=6, exact=True)
    assert Image.open(io.BytesIO(b.getvalue())).convert("RGBA").tobytes() == a.tobytes(), p
    (HASIL / (p.stem + ".webp")).write_bytes(b.getvalue()); return p.name, sidik(p)


def suara(p):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(p), "-map", "0:a", "-map_metadata", "-1", "-c:a", "libopus", "-b:a", f"{LAJU.get(p.stem, 56)}k", "-vbr", "on", "-compression_level", "10", str(OPUS / (p.stem + ".opus"))], check=True)
    return p.name, sidik(p)


def semua_suara():
    OPUS.mkdir(parents=True, exist_ok=True); daftar = AKAR / "ringan/daftar-suara.json"; lama = json.loads(daftar.read_text()) if daftar.exists() else {}
    semua = [p for p in sorted(SUARA.glob("*.mp3")) if p.stem not in LEWAT]; baru = [p for p in semua if lama.get(p.name) != sidik(p) or not (OPUS / (p.stem + ".opus")).exists()]
    with ThreadPoolExecutor(6) as e: lama.update(e.map(suara, baru))
    ada = {p.name for p in semua}; daftar.write_text(json.dumps({k: v for k, v in sorted(lama.items()) if k in ada}, indent=0) + "\n")
    print(len(baru), "suara baru; MP3 %d KB -> Opus %d KB" % (sum(p.stat().st_size for p in semua) // 1024, sum(p.stat().st_size for p in OPUS.glob("*.opus")) // 1024))


if __name__ == "__main__":
    semua_suara()
    HASIL.mkdir(parents=True, exist_ok=True); daftar = HASIL.parent / "daftar.json"; lama = json.loads(daftar.read_text()) if daftar.exists() else {}
    semua = sorted(ASAL.glob("*.png")); baru = [p for p in semua if lama.get(p.name) != sidik(p) or not (HASIL / (p.stem + ".webp")).exists()]
    with ProcessPoolExecutor(8) as e: lama.update(e.map(gambar, baru))
    ada = {p.name for p in semua}; lama = {k: v for k, v in sorted(lama.items()) if k in ada}; daftar.write_text(json.dumps(lama, indent=0) + "\n")
    for p in HASIL.glob("*.webp"):
        if p.stem + ".png" not in ada: p.unlink()
    print(len(baru), "gambar baru; PNG %d KB -> WebP %d KB" % (sum(p.stat().st_size for p in semua) // 1024, sum(p.stat().st_size for p in HASIL.glob("*.webp")) // 1024))
