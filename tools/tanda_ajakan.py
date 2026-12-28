"""Tanda di atas teman saat kenangan: balon ungu (warna jawaban tengil) berlambang lewati. python tools/tanda_ajakan.py"""
from pathlib import Path
from PIL import Image
P = """
..###############..
.#wwwwwwwwwwwwwww#.
#wuuuuuuuuuuuuuuuu#
#uuuuuuuuuuuuuuuuu#
#uuuu#uuu#uuu#uuuu#
#uuuu##uu##uu#uuuu#
#uuuu###u###u#uuuu#
#uuuu#########uuuu#
#uuuu###u###u#uuuu#
#uuuu##uu##uu#uuuu#
#uuuu#uuu#uuu#uuuu#
#uuuuuuuuuuuuuuuuu#
#ddddddddddddddddd#
.#ddddddddddddddd#.
..######ddd######..
.......#ddd#.......
........#d#........
.........#.........
""".strip().split("\n")
C = {".": (0, 0, 0, 0), "#": (34, 24, 40, 255), "w": (252, 206, 255, 255), "u": (241, 145, 247, 255), "d": (208, 108, 220, 255)}
o = Image.new("RGBA", (19, len(P))); o.putdata([C[c] for r in P for c in r]); o.save(Path(__file__).parent.parent / "public/assets/gt/ajakan.png", optimize=True)
