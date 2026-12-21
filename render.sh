#!/usr/bin/env bash
# Linux build. Requires g++ with OpenMP, libwebp.so.7 and ImageMagick.
set -eu
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p dist/assets/{turn,small}
sed -e 's/M=864,N=1080/M=544,N=680/' -e 's/assets\/turn/assets\/small/' -e 's/M\*4,86/M*4,83/' render.cpp > "$work/small.cpp"
for mode in render.cpp "$work/small.cpp"; do
  g++ -O3 -fopenmp "$mode" -l:libwebp.so.7 -o "$work/portrait"
  "$work/portrait" $(seq -32 32)
done
# The sprite sheet supplies immediate intermediate poses during first interaction.
montage $(printf 'dist/assets/small/%02d.webp ' $(seq 0 4 64)) -background none -tile 5x4 -geometry 448x560+0+0 -quality 84 dist/assets/poses.webp
