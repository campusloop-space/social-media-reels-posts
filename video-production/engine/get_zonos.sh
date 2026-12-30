#!/usr/bin/env bash
# bash get_zonos.sh <zonos dir> [more gguf files]: builds the ZONOS3-Mini program (needs cmake, a C++ compiler, cargo and ffmpeg) and downloads its
# files, 0.8 GB. speak_hi.py reads <zonos dir>. What is there already is kept, so the folder can be cached.
set -euo pipefail
mkdir -p "$1/gguf" && folder=$(realpath "$1") && shift
code=9d9dfaae33f8b8303f22966e7b047fb976f261b2 weights=8843977b1f3340c2bd8d7082692809ad5189e33c
if [ ! -x "$folder/zonos3-cli" ]; then
  room=$(mktemp -d)
  git clone -q https://github.com/Zyphra/ZONOS3-Mini "$room" && cd "$room" && git checkout -q $code
  git submodule update -q --init servers/ggml/ggml third_party/zyphra-textnorm && cd servers/ggml
  # Built for the processor of this machine, which is much faster: keep one folder per processor type.
  cmake -B build -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF > /dev/null
  cmake --build build -j "$(nproc)" --target zonos3-cli 2>&1 | tail -3
  cp build/zonos3-cli "$folder/"
fi
for file in backbone-ptq.gguf zac-keep2.gguf spk-encoder.gguf steer.gguf "$@"; do
  [ -s "$folder/gguf/$file" ] || { curl -fsSL --retry 4 -o "$folder/gguf/$file.part" "https://huggingface.co/Zyphra/ZONOS3-Mini/resolve/$weights/gguf/$file" && mv "$folder/gguf/$file.part" "$folder/gguf/$file"; }
done
