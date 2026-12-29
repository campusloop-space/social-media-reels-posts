#!/bin/bash
# Downloads the Kokoro voice model once.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p models
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || { curl -fL --retry 3 -o "models/$f.part" "$base/$f" && mv "models/$f.part" "models/$f"; }
done
