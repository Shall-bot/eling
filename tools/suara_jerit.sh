#!/bin/sh
# Jeritan dari kubur lain: teriakan asli game lama (tools/sumber/teriak-asli.mp3, asalnya BELUM diketahui), tiga suara berbeda nada, jauh, redam, dan bergema. sh tools/suara_jerit.sh
A=tools/sumber/teriak-asli.mp3
v() { echo "[$1:a]aresample=44100,aformat=channel_layouts=mono,asetrate=$2,aresample=44100,highpass=f=180,lowpass=f=$3,volume=$4,adelay=$5[v$1]"; }
ffmpeg -v error -y -i $A -i $A -i $A -filter_complex "$(v 0 38500 4200 1 0);$(v 1 33000 2600 0.75 1100);$(v 2 42000 2200 0.55 2000);[v0][v1][v2]amix=inputs=3:duration=longest:normalize=0,aecho=0.8:0.75:130|290|520:0.3|0.2|0.13,apad=whole_dur=5.4,atrim=0:5.4,afade=t=in:d=0.05,afade=t=out:st=4.1:d=1.3,acompressor=threshold=-22dB:ratio=3.5:attack=4:release=120,loudnorm=I=-12:TP=-3:LRA=9,aresample=44100" -ac 1 -c:a libmp3lame -b:a 128k public/assets/audio/jerit.mp3
