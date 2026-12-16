#!/bin/sh
# Uso: sh tira.sh salida.png t1 t2 ... -> tira horizontal de fotogramas a 360 px de ancho
out=$1; shift; i=0; inputs=""
for t in "$@"; do /c/ffmpeg/bin/ffmpeg -loglevel error -y -ss $t -i banco.mp4 -frames:v 1 -vf "scale=360:-1,drawtext=fontfile=fonts/Outfit-Variable.ttf:text='$t':x=10:y=10:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.5" fot/_$i.png; inputs="$inputs -i fot/_$i.png"; i=$((i+1)); done
/c/ffmpeg/bin/ffmpeg -loglevel error -y $inputs -filter_complex "hstack=inputs=$i" $out
