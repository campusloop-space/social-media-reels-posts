#!/bin/bash
# Installs everything the reel engine needs. Needs node 22+, uv and ffmpeg.
set -euo pipefail
cd "$(dirname "$0")"
for tool in node uv ffmpeg curl; do command -v "$tool" >/dev/null || { echo "missing: $tool" >&2; exit 1; }; done

(cd engine && npm ci && npx playwright install --only-shell chromium)

[ -d .venv ] || uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python numpy scipy soundfile kokoro-onnx demucs "torch==2.5.1" "torchaudio==2.5.1" \
  --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match

mkdir -p models
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || { curl -fL --retry 3 -o "models/$f.part" "$base/$f" && mv "models/$f.part" "models/$f"; }
done

./install-skills.sh
echo "ready"
