"""Logo kecil di kiri pilihan jawaban: siluet halus satu warna (24x24), ditulis sebagai topeng CSS (src/ui/ikon.css).
Bagian yang bolong memakai fill-rule evenodd; "garis" digambar dengan stroke."""
from pathlib import Path

isi = lambda d: f"<path fill-rule='evenodd' d='{d}'/>"
garis = lambda d, w=3: f"<path d='{d}' fill='none' stroke='#000' stroke-width='{w}' stroke-linecap='round' stroke-linejoin='round'/>"
bulat = lambda x, y, r: f"M{x - r} {y}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0z"

IKON = {
    "bicara": isi("M6 3h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6l-5 5v-5H6a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z"),
    "heran": garis("M7.5 8a4.5 4.5 0 1 1 6.6 4c-1.500.8-2.100 1.700-2.100 3.200", 3.4) + isi(bulat(12, 20.4, 2)),
    "tengkorak": isi("M12 2a9 9 0 0 0-9 9c0 3.300 1.700 5.700 4 7v2.500A1.500 1.500 0 0 0 8.500 22h7a1.500 1.500 0 0 0 1.500-1.500V18c2.300-1.300 4-3.700 4-7a9 9 0 0 0-9-9z" + bulat(8.4, 11.5, 2.3) + bulat(15.6, 11.5, 2.3) + "M12 14.500l1.300 2.500h-2.600z"),
    # Celetukan: dua wajah tertawa, mata di sepertiga atas dan mulut lebar di bawahnya.
    "sinis": "<mask id='m'><path d='M0 0h24v24H0z' fill='#fff'/><path d='M5.400 6.200l4 2.200-4 2.200M18.600 6.200l-4 2.200 4 2.200' fill='none' stroke='#000' stroke-width='2.100' stroke-linecap='round' stroke-linejoin='round'/><path d='M5.300 13.200h13.400a6.700 6.700 0 0 1-13.400 0z' stroke='#000' stroke-width='.8' stroke-linejoin='round'/></mask><circle cx='12' cy='12' r='11.500' mask='url(#m)'/>",
    "tawa": "<mask id='m'><path d='M0 0h24v24H0z' fill='#fff'/><path d='M5 9.600q2.300-3.800 4.600 0M14.400 9.600q2.300-3.800 4.600 0' fill='none' stroke='#000' stroke-width='2.100' stroke-linecap='round' stroke-linejoin='round'/><path d='M5.300 13.200h13.400a6.700 6.700 0 0 1-13.400 0z' stroke='#000' stroke-width='.8' stroke-linejoin='round'/></mask><circle cx='12' cy='12' r='11.500' mask='url(#m)'/>",
    "hati": isi("M12 21.500C5 16.300 2 12.700 2 8.600A5.300 5.300 0 0 1 7.300 3.200c1.900 0 3.700 1 4.700 2.700 1-1.700 2.800-2.700 4.700-2.700A5.300 5.300 0 0 1 22 8.600c0 4.100-3 7.700-10 12.900z"),
    "silang": garis("M5 5l14 14M19 5L5 19", 4),
    "tetes": isi("M12 1.500c4.400 5.500 7 9.300 7 13a7 7 0 0 1-14 0c0-3.700 2.600-7.500 7-13z"),
    "koin": isi(bulat(12, 12, 10) + bulat(12, 12, 7.4)) + garis("M12 8.500v7", 3),
    "gelas": isi("M3 3h13v4h2a4 4 0 0 1 4 4v3a4 4 0 0 1-4 4h-2v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM16 9.500v6h2a1.500 1.500 0 0 0 1.500-1.500v-3A1.500 1.500 0 0 0 18 9.500z"),
    "hp": isi("M8 1.500h8A2.500 2.500 0 0 1 18.500 4v16a2.500 2.500 0 0 1-2.500 2.500H8A2.500 2.500 0 0 1 5.500 20V4A2.500 2.500 0 0 1 8 1.500zM8 4.500v12.500h8V4.500z"),
    "piala": isi("M6 2h12v2h4v3a5 5 0 0 1-5 5 6 6 0 0 1-3.500 2.700V18H17a1 1 0 0 1 1 1v3H6v-3a1 1 0 0 1 1-1h3.500v-3.300A6 6 0 0 1 7 12a5 5 0 0 1-5-5V4h4zM4 6v1a3 3 0 0 0 2 2.800V6zM20 6h-2v3.800A3 3 0 0 0 20 7z"),
    "bendera": isi("M4 2a1.500 1.500 0 0 1 1.500 1.500C9 2 12 2.200 14 3.300c2 1 4 1 7 0V14c-3.500 1.400-6 1.200-8 .1s-4.500-1-7.500.2v7.200a1.500 1.500 0 0 1-3 0v-18A1.500 1.500 0 0 1 4 2z"),
    "kamera": isi("M9 3h6l1.800 3H20a2.500 2.500 0 0 1 2.500 2.500v9A2.500 2.500 0 0 1 20 20H4a2.500 2.500 0 0 1-2.500-2.500v-9A2.500 2.500 0 0 1 4 6h3.200z" + bulat(12, 12.8, 4.6)) + isi(bulat(12, 12.8, 2.4)),
    "rumah": isi("M12 2l10.500 9.500H20V20a2 2 0 0 1-2 2h-4v-6h-4v6H6a2 2 0 0 1-2-2v-8.500H1.500z"),
}
baris = ["/* Dibuat oleh tools/ikon.py. Jangan diubah langsung. */"]
for nama, g in IKON.items():
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>{g}</svg>".replace("#", "%23").replace("<", "%3C").replace(">", "%3E")
    baris.append(f'.ik.{nama} {{ mask-image: url("data:image/svg+xml,{svg}"); }}')
Path(__file__).parent.parent.joinpath("src/ui/ikon.css").write_text("\n".join(baris) + "\n", encoding="utf8", newline="\n")
