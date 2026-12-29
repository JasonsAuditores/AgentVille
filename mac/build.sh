#!/bin/bash
# Run from the project root with Python 3.10+, PyInstaller 6 and Xcode CLT.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
out="${OUTPUT_DIR:-$root/dist}"
mkdir -p "$out"
out="$(cd "$out" && pwd -P)"
dest="$out/AgentVille.app"
if [[ -e "$dest" || -L "$dest" ]]; then
  echo "Destination exists. Move the old build or set OUTPUT_DIR to an empty directory." >&2
  exit 1
fi
tmp="$(mktemp -d "${TMPDIR:-/tmp}/agentville-build.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
sparkle="${SPARKLE_DIR:?Set SPARKLE_DIR to the verified Sparkle 2.11.1 distribution}"
codesign --verify --deep --strict "$sparkle/Sparkle.framework"
export PYINSTALLER_CONFIG_DIR="$tmp/cache"
export PYTHONDONTWRITEBYTECODE=1
python3 -B -m PyInstaller --noconfirm --log-level WARN --onedir --noupx \
  --name AgentVilleService --paths "$root" --add-data "$root/web:web" \
  --distpath "$tmp/dist" --specpath "$tmp" --workpath "$tmp/build" "$root/office.py"
app="$tmp/AgentVille.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp mac/Info.plist "$app/Contents/Info.plist"
mkdir "$tmp/Office.iconset"
clang -fobjc-arc -framework AppKit mac/Icon.m -o "$tmp/icon"
"$tmp/icon" "$tmp/Office.iconset"
iconutil -c icns "$tmp/Office.iconset" -o "$app/Contents/Resources/Office.icns"
ditto "$tmp/dist/AgentVilleService" "$app/Contents/Resources/Runtime"
mkdir -p "$app/Contents/Frameworks"
ditto "$sparkle/Sparkle.framework" "$app/Contents/Frameworks/Sparkle.framework"
cp "$sparkle/LICENSE" "$app/Contents/Resources/Sparkle-LICENSE"
clang -F"$sparkle" -framework Sparkle -Wl,-rpath,@executable_path/../Frameworks -fobjc-arc -mmacosx-version-min=13.0 -O2 -framework Cocoa -framework WebKit \
  -framework UniformTypeIdentifiers mac/AgentVille.m -o "$app/Contents/MacOS/AgentVille"
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --deep --strict "$app"
ditto "$app" "$dest"
codesign --verify --deep --strict "$dest"
printf 'Built %s\n' "$dest"
