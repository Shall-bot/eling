#!/bin/sh
# Buat ulang musik sendiri dan pasang ke game. Kerasnya disamakan sekitar -10 LUFS, puncak di bawah 0 dB.
# Pakai: sh tools/pasang_musik.sh <folder-sementara>   (berkas .wav yang sudah ada di sana dipakai lagi)
set -e
A=public/assets/audio; LIM="alimiter=limit=0.84:attack=8:release=180:level=disabled"
[ -f "$1/kubur.wav" ] || python tools/musik_kubur.py "$1/kubur.wav"
[ -f "$1/seram.wav" ] || python tools/musik_kubur_seram.py "$1/seram.wav"
[ -f "$1/menu.wav" ] || python tools/musik_menu.py "$1/menu.wav"
[ -f "$1/klub.wav" ] || python tools/musik_klub.py "$1/klub.wav"
[ -f "$1/detak.wav" ] || python tools/efek_jantung.py "$1"
[ -f "$1/salah.wav" ] || python tools/efek_salah.py "$1"
[ -f "$1/hujan.wav" ] || python tools/efek_kenangan.py "$1"
[ -f "$1/rapi.wav" ] || python tools/efek_amal.py "$1"
[ -f "$1/baats.wav" ] || python tools/suara_baats.py "$1"
[ -f "$1/mahsyar.wav" ] || python tools/suara_mahsyar.py "$1"
[ -f "$1/hisab.wav" ] || python tools/suara_hisab.py "$1"
[ -f "$1/mizan.wav" ] || python tools/suara_mizan.py "$1"
[ -f "$1/shirath.wav" ] || python tools/suara_shirath.py "$1"
[ -f "$1/tamat.wav" ] || { python tools/penutup_berat.py "$1" tamat; python tools/penutup_berat.py "$1" logo; }
python tools/suara_neraka.py "$1" # menggantikan jatuh dan api dari suara_shirath.py
python tools/efek_hisab.py "$1" # menggantikan efek berdesis dari suara_hisab.py
# Sangkakala harus bunyi paling keras di game.
ffmpeg -v error -y -i "$1/sangkakala.wav" -af "highpass=f=90,highshelf=f=350:g=7,volume=16dB,asoftclip=type=tanh:oversample=4,volume=5dB,alimiter=limit=0.95:attack=3:release=60:level=disabled" -c:a libmp3lame -b:a 160k -metadata artist="Bondowoso Games" $A/sangkakala.mp3
# Tiupan pertama: lebih rendah dan lebih pendek daripada tiupan kebangkitan.
ffmpeg -v error -y -i $A/sangkakala.mp3 -af "asetrate=44100*0.84,aresample=44100,atrim=0:8.5,afade=t=out:st=5.5:d=3" -c:a libmp3lame -b:a 160k -metadata artist="Bondowoso Games" $A/sangkakala1.mp3
for e in rekah rapi kumal detak tiit salah geser cebur hujan terik bening nyala lembar bisik bisu ambil noda taruh miring jatuh terjun kuda api bip click logo; do ffmpeg -v error -y -i "$1/$e.wav" -c:a libmp3lame -b:a 128k -metadata artist="Bondowoso Games" $A/$e.mp3; done
# Nada rendah dikurangi dan nada tengah dinaikkan supaya tetap terdengar di speaker laptop dan HP.
ffmpeg -v error -y -i "$1/kubur.wav" -af "lowshelf=f=140:g=-5,highshelf=f=320:g=5,volume=2.4dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Kubur Lapang" -metadata artist="Bondowoso Games" $A/lapang.mp3
ffmpeg -v error -y -i "$1/seram.wav" -af "lowshelf=f=130:g=-5,highshelf=f=320:g=5,volume=4dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Alam Kubur" -metadata artist="Bondowoso Games" $A/grave.mp3
ffmpeg -v error -y -i "$1/menu.wav" -af "lowshelf=f=140:g=-3,volume=2.2dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Eling (Menu)" -metadata artist="Bondowoso Games" $A/menu.mp3
ffmpeg -v error -y -i "$1/klub.wav" -af "lowshelf=f=130:g=-4,highshelf=f=350:g=5,volume=6dB,$LIM" -c:a libmp3lame -b:a 160k -metadata title="Klub Malam" -metadata artist="Bondowoso Games" $A/club.mp3
ffmpeg -v error -y -i "$1/baats.wav" -af "lowshelf=f=130:g=-4,highshelf=f=320:g=4,volume=1.8dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Alam Ba'ats" -metadata artist="Bondowoso Games" $A/baats.mp3
ffmpeg -v error -y -i "$1/mahsyar.wav" -af "lowshelf=f=130:g=-4,highshelf=f=320:g=4,volume=2.4dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Alam Mahsyar" -metadata artist="Bondowoso Games" $A/mahsyar.mp3
ffmpeg -v error -y -i "$1/hisab.wav" -af "lowshelf=f=130:g=-5,highshelf=f=320:g=5,volume=1.5dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Alam Hisab" -metadata artist="Bondowoso Games" $A/hisab.mp3
ffmpeg -v error -y -i "$1/mizan.wav" -af "lowshelf=f=130:g=-4,highshelf=f=320:g=4,volume=-2dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Alam Mizan" -metadata artist="Bondowoso Games" $A/mizan.mp3
ffmpeg -v error -y -i "$1/shirath.wav" -af "lowshelf=f=130:g=-3,highshelf=f=320:g=3,volume=5dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Shirath" -metadata artist="Bondowoso Games" $A/shirath.mp3
ffmpeg -v error -y -i "$1/neraka.wav" -af "volume=5dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Gua Api" -metadata artist="Bondowoso Games" $A/neraka.mp3
ffmpeg -v error -y -i "$1/pulang.wav" -af "lowshelf=f=130:g=-4,highshelf=f=320:g=5,volume=4.5dB,$LIM" -c:a libmp3lame -b:a 128k -metadata title="Pulang" -metadata artist="Bondowoso Games" $A/pulang.mp3
ffmpeg -v error -y -i "$1/tamat.wav" -af "volume=1dB,alimiter=limit=0.94:attack=3:release=90:level=disabled" -c:a libmp3lame -b:a 192k -metadata title="Masih Ada Waktu" -metadata artist="Bondowoso Games" $A/tamat.mp3
