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
blender="$(ls -d tools/vendor/blender/blender-*/blender.exe | head -1)"
"$blender" -b --factory-startup -P tools/modeling/run.py -- "$@" 2>&1 | grep -E 'DONE|Error|error|Traceback|File "|line [0-9]|Warning: .*denois|Time: .*Saving' || true
