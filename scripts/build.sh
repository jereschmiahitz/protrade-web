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
# Site search index (dist/<site>/search-index.json). Needs Node, which Cloudflare Pages' build image has.
if command -v node >/dev/null 2>&1; then node scripts/search-index.mjs "dist/$site"
else echo "Warning: Node not found, so the site search has no index"; fi
# Add a version to the style and script links so browsers load a fresh copy after every change.
for f in site.css site.js shared/base.css; do
  [ -f "dist/$site/$f" ] || continue
  v=$(cksum "dist/$site/$f" | cut -d' ' -f1)
  find "dist/$site" -name '*.html' -exec sed -i.bak "s#\"/$f\"#\"/$f?v=$v\"#g" {} +
done
find "dist/$site" -name '*.html.bak' -delete
echo "Built dist/$site"
