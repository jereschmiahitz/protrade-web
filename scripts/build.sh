#!/bin/sh
# Builds one site into dist/<site>/: the site's own folder plus shared/ served at /shared/.
# Usage: sh scripts/build.sh protrade      (Cloudflare Pages: build command, output dist/protrade)
set -eu
site="${1:?Which site? e.g. sh scripts/build.sh protrade}"
cd "$(dirname "$0")/.."
[ -d "sites/$site" ] || { echo "No folder sites/$site"; exit 1; }
rm -rf "dist/$site"
mkdir -p "dist/$site"
cp -R "sites/$site/." "dist/$site/"
cp -R shared "dist/$site/shared"
find "dist/$site" -name .gitkeep -delete
# A site may keep its name and addresses in sites/<name>/site.conf (KEY=value lines). Each {{KEY}} in the site's
# pages, styles, scripts and text files is replaced with its value, so a name lives in one place.
if [ -f "dist/$site/site.conf" ]; then
  grep -E '^[A-Z0-9_]+=' "dist/$site/site.conf" | while IFS='=' read -r k v; do
    v=$(printf '%s' "$v" | sed 's/[&|\\]/\\&/g')
    find "dist/$site" -type f \( -name '*.html' -o -name '*.css' -o -name '*.js' -o -name '*.txt' -o -name '*.xml' -o -name '_headers' -o -name '*.webmanifest' \) \
      -exec sed -i.bak "s|{{$k}}|$v|g" {} +
  done
  find "dist/$site" -name '*.bak' -delete
  rm "dist/$site/site.conf"
fi
# Add a version to the style and script links so browsers load a fresh copy after every change.
for f in site.css site.js shared/base.css; do
  [ -f "dist/$site/$f" ] || continue
  v=$(cksum "dist/$site/$f" | cut -d' ' -f1)
  find "dist/$site" -name '*.html' -exec sed -i.bak "s#\"/$f\"#\"/$f?v=$v\"#g" {} +
done
find "dist/$site" -name '*.html.bak' -delete
echo "Built dist/$site"
