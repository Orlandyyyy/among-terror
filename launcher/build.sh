#!/bin/sh
# Construye Among Launcher para Windows y su instalador (desde Linux, sin wine)
set -e
cd "$(dirname "$0")"
rm -rf dist
npx electron-builder --win dir --x64
N="${NSIS:-$HOME/.cache/electron-builder/nsis/nsis-3.0.4.1}"
V=$(node -p "require('./package.json').version")
(cd build && NSISDIR="$N" "$N/linux/makensis" -V2 -DVERSION="$V" installer.nsi)
ls -la dist/AmongLauncherSetup.exe
