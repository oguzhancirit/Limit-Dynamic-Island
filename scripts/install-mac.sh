#!/usr/bin/env bash
# Limit Dynamic Island'ı bu Mac'te derleyip Uygulamalar klasörüne kurar ve açar.
set -euo pipefail
cd "$(dirname "$0")/.."

APP_NAME="Limit Dynamic Island.app"

echo "› Bağımlılıklar kuruluyor"
npm install --no-audit --no-fund

echo "› Uygulama derleniyor"
rm -rf dist
CSC_IDENTITY_AUTO_DISCOVERY=false npx electron-builder --mac dir --publish never

BUILT="$(find dist -maxdepth 2 -name "$APP_NAME" -type d | head -n 1)"
if [ -z "$BUILT" ]; then
  echo "Derlenen uygulama bulunamadı" >&2
  exit 1
fi

TARGET="/Applications"
if [ ! -w "$TARGET" ]; then
  TARGET="$HOME/Applications"
  mkdir -p "$TARGET"
fi

echo "› $TARGET klasörüne kopyalanıyor"
osascript -e 'tell application "Limit Dynamic Island" to quit' >/dev/null 2>&1 || true
rm -rf "$TARGET/$APP_NAME"
ditto "$BUILT" "$TARGET/$APP_NAME"
xattr -dr com.apple.quarantine "$TARGET/$APP_NAME" 2>/dev/null || true

echo "› Claude Code durum satırı betiği kuruluyor"
mkdir -p "$HOME/.claude/limit-island"
cp scripts/statusline.sh "$HOME/.claude/limit-island/statusline.sh"
chmod +x "$HOME/.claude/limit-island/statusline.sh"

echo "› Açılıyor"
open "$TARGET/$APP_NAME"
echo "Kuruldu: $TARGET/$APP_NAME (ekranın sağ kenarındaki beyaz noktaya bak)"
