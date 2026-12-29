#!/usr/bin/env bash
set -euo pipefail
export ASTRO_TELEMETRY_DISABLED=1
export PATH="$PWD/node_modules/.bin:$PATH"
astro build
mkdir -p dist/{public/assets,server}
cp src/private/*.php dist/server/
cp src/public/assets/language.js dist/public/assets/
cp src/public/{.htaccess,*.php} .compiled/index.html dist/public/
cp src/public/assets/{*.js,*.woff2} dist/public/assets/
cp node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2 dist/public/assets/serif-1.woff2
node localize.mjs
cd src
cat public/assets/leaflet.css public/assets/MarkerCluster.css details.css usability.css accessibility.css theme.css journal.css | sed -E 's@url\(images/(layers(-2x)?\.png)\)@url(https://cdn.jsdelivr.net/npm/leaflet\@1.9.4/dist/images/\1)@g; s@url\(images/marker-icon.png\)@none@g' | esbuild --loader=css --minify >../dist/public/assets/site.css
