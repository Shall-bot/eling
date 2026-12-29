#!/bin/sh
# Bunyi obor Hisab disulut: hentakan kedua dari "Whoosh02.wav" oleh kingsrow, rekaman menyalakan api gas.
# Sumber https://freesound.org/s/181578/ , lisensi Creative Commons 0 (bebas dipakai, tanpa wajib mencantumkan nama).
# Dipotong 1,71-2,56 detik; nada tengah dinaikkan supaya terdengar di speaker HP, ekornya dihaluskan.
cd "$(dirname "$0")/.." || exit 1
ffmpeg -hide_banner -loglevel error -y -i tools/sumber/api-gas-kingsrow-cc0.mp3 -af "atrim=1.71:2.56,asetpts=PTS-STARTPTS,highpass=f=45,equalizer=f=420:t=q:w=0.7:g=7,equalizer=f=1100:t=q:w=0.9:g=4,volume=2dB,alimiter=limit=0.8:level=false,afade=t=in:d=0.012,afade=t=out:st=0.42:d=0.43" -ar 44100 -b:a 160k -metadata artist="kingsrow (CC0)" public/assets/audio/kobar.mp3
