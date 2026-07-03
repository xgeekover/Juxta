#!/usr/bin/env bash
# electron의 JS 추출기(extract-zip)가 일부 머신에서 조용히 실패해 dist가 256K 스텁이
# 되는 문제를 우회한다. 캐시된 zip을 시스템 unzip으로 정상 추출하고 path.txt를 재작성한다.
# 사용: pnpm fix:electron   (electron 실행이 "Electron uninstall"로 깨질 때)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
EL="$(cd "$ROOT/apps/desktop" && node -p "require('path').dirname(require.resolve('electron/package.json'))")"
VER="$(node -p "require('$EL/package.json').version")"

OS="$(uname -s)"
ARCH="$(uname -m)"
case "$ARCH" in
  arm64 | aarch64) EARCH=arm64 ;;
  x86_64) EARCH=x64 ;;
  *) EARCH="$ARCH" ;;
esac
case "$OS" in
  Darwin) EPLAT=darwin; CACHE="$HOME/Library/Caches/electron"; BINREL="Electron.app/Contents/MacOS/Electron" ;;
  Linux) EPLAT=linux; CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/electron"; BINREL="electron" ;;
  *) echo "지원하지 않는 OS: $OS — 수동으로 처리하세요"; exit 1 ;;
esac

ZIP="$(find "$CACHE" -name "electron-v${VER}-${EPLAT}-${EARCH}.zip" 2>/dev/null | head -1)"
if [ -z "$ZIP" ]; then
  echo "캐시에 electron-v${VER}-${EPLAT}-${EARCH}.zip 없음."
  echo "먼저 'pnpm rebuild electron'으로 zip을 내려받은 뒤 다시 실행하세요."
  exit 1
fi

echo "extracting: $ZIP"
echo "        ->: $EL/dist"
rm -rf "$EL/dist"
mkdir -p "$EL/dist"
unzip -q "$ZIP" -d "$EL/dist"
printf '%s' "$BINREL" > "$EL/path.txt"

RESOLVED="$(cd "$ROOT/apps/desktop" && node -p "require('electron')")"
if [ -x "$RESOLVED" ]; then
  echo "OK: electron -> $RESOLVED"
  "$RESOLVED" --version
else
  echo "실패: $RESOLVED (실행 불가)"; exit 1
fi
