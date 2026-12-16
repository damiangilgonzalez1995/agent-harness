#!/bin/sh
# Copia los recursos y las miniaturas al banco C, renderiza con HyperFrames y saca la hoja de contacto.
set -e
C="$(cd "$(dirname "$0")" && pwd)"
R="$C/../../recursos"
HF="/c/Users/Usuario/.editor-video/hyperframes"
FF=/c/ffmpeg/bin/ffmpeg
mkdir -p "$C/recursos/img/reels" "$C/fot"
cp "$R"/reels-muro.js "$R"/vistas.js "$R"/campana.js "$R"/personas.js "$R"/movil-feed.js "$C/recursos/"
cp "$R"/img/reels/*.jpg "$C/recursos/img/reels/"
cd "$C"
HYPERFRAMES_NO_TELEMETRY=1 "/c/Program Files/nodejs/node.exe" "$HF/node_modules/hyperframes/bin/hyperframes.mjs" render -o banco.mp4 --quiet
# hoja: 2 fotogramas por recurso (mitad y final de la entrada)
i=0; ins=""
for t in 1.5 5 8 11.5 15 19.5 22.2 25.5 28.6 30.4; do
  $FF -loglevel error -y -ss $t -i banco.mp4 -frames:v 1 -vf "scale=360:-1,drawtext=fontfile=fonts/Outfit-Variable.ttf:text='$t':x=10:y=10:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.5" fot/_$i.png
  ins="$ins -i fot/_$i.png"; i=$((i+1))
done
$FF -loglevel error -y $ins -filter_complex "hstack=inputs=$i" hoja.png
