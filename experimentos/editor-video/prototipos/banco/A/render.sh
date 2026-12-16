#!/bin/sh
# Copia los recursos al banco, renderiza con HyperFrames y saca fotogramas de cada recurso.
set -e
A="$(cd "$(dirname "$0")" && pwd)"
R="$A/../../recursos"
HF="/c/Users/Usuario/.editor-video/hyperframes"
mkdir -p "$A/recursos/img" "$A/fot"
cp "$R"/*.js "$A/recursos/"
cp "$R"/img/*.png "$A/recursos/img/"
cd "$A"
HYPERFRAMES_NO_TELEMETRY=1 "/c/Program Files/nodejs/node.exe" "$HF/node_modules/hyperframes/bin/hyperframes.mjs" render -o banco.mp4
