#!/usr/bin/env bash
# Render one scene at a time so the graphics card is never overloaded.
# Usage: tools/modeling/render.sh <year/folder/scene> [key=value ...]     a scene of one year: 2027/road/art
#        tools/modeling/render.sh <folder/scene> [key=value ...]          a scene for all years: letter/seal
set -euo pipefail
cd "$(dirname "$0")/../.."
lock="tools/modeling/out/.render-lock"
mkdir -p tools/modeling/out
tries=0
until mkdir "$lock" 2>/dev/null; do
  sleep 1
  tries=$((tries + 1))
  if [ "$tries" -gt 540 ]; then echo "Render queue is stuck: remove $lock"; exit 1; fi
done
trap 'rmdir "$lock"' EXIT
# Blender for Windows, Linux or macOS, or one that is installed on this computer.
blender="$(command -v blender || true)"
for place in tools/vendor/blender/blender-*/blender.exe tools/vendor/blender/blender-*/blender /Applications/Blender.app/Contents/MacOS/Blender; do
  if [ -x "$place" ]; then blender="$place"; break; fi
done
if [ -z "$blender" ]; then echo "Blender is missing: node tools/downloads/fetch-vendor.mjs"; exit 1; fi
"$blender" -b --factory-startup -P tools/modeling/run.py -- "$@" 2>&1 | grep -E 'DONE|Error|error|Traceback|File "|line [0-9]|Warning: .*denois|Time: .*Saving' || true
