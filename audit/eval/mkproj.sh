#!/bin/sh
# mkproj.sh <dest> <taskId>: a fresh project for one run
set -e
dest=$1; task=$2; here=$(cd "$(dirname "$0")" && pwd)
rm -rf "$dest"; mkdir -p "$dest"
cp -R "$here/template/." "$dest/"
cp -R "$here/app" "$dest/app"
ln -s "$here/deps/node_modules" "$dest/node_modules"
seed=$(node -e "const t=require('$here/tasks.json').find(x=>x.id==='$task'); if(t.seed) console.log(t.seed+' '+t.seedAs)")
if [ -n "$seed" ]; then set -- $seed; cp "$here/$1" "$dest/$2"; fi
