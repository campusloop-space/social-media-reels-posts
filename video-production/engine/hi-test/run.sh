#!/usr/bin/env bash
# bash run.sh <candidate> <out>: installs one candidate on a cloud machine and speaks the test lines with it. Versions are pinned; no logins.
set -euo pipefail
candidate=$1 out=$(realpath -m "$2") here=$(cd "$(dirname "$0")" && pwd) room=${ROOM:-/tmp/voice-hi}
mkdir -p "$out" "$room" && cd "$room"
cpu=https://download.pytorch.org/whl/cpu

venv() { python -m venv "$room/env" && . "$room/env/bin/activate" && pip install -q "$@"; }
# get <repository> <commit> <folder> <files...>
get() { local repo=$1 commit=$2 folder=$3; shift 3; for file in "$@"; do mkdir -p "$folder/$(dirname "$file")"; curl -fsSL --retry 4 -o "$folder/$file" "https://huggingface.co/$repo/resolve/$commit/$file"; done; }

case $candidate in
  maya|maya-cast)
    venv torch==2.8.0 --index-url $cpu && pip install -q transformers==5.6.2 safetensors tokenizers numpy soundfile
    get maya-research/maya2-native 87a83efdd6551e038246b6b37836a6264713eec3 maya backbone/config.json backbone/tokenizer.json model.safetensors.index.json model-00001-of-00002.safetensors model-00002-of-00002.safetensors
    get kyutai/mimi 89091b3e466eb6a9d11e537bf26b144f194978f7 maya/mimi config.json model.safetensors preprocessor_config.json
    if [ $candidate = maya ]; then python "$here/gen_maya.py" "$out" maya; else python "$here/gen_cast.py" "$out" maya; fi ;;
  voxcpm)
    venv torch==2.8.0 torchaudio==2.8.0 --index-url $cpu && pip install -q voxcpm==2.0.3
    get openbmb/VoxCPM2 7936080b41163874f38610f46f438e2c0757f9fd vox config.json audiovae.pth model.safetensors special_tokens_map.json tokenizer.json tokenizer_config.json
    python "$here/gen_voxcpm.py" "$out" vox ;;
  zonos)
    venv numpy soundfile
    git clone -q https://github.com/Zyphra/ZONOS3-Mini zonos && cd zonos && git checkout -q 9d9dfaae33f8b8303f22966e7b047fb976f261b2 && git submodule update -q --init servers/ggml/ggml third_party/zyphra-textnorm && cd servers/ggml
    cmake -B build -DCMAKE_BUILD_TYPE=Release > /dev/null && cmake --build build -j "$(nproc)" | tail -5
    get Zyphra/ZONOS3-Mini 8843977b1f3340c2bd8d7082692809ad5189e33c . gguf/backbone-ptq.gguf gguf/zac-keep2.gguf gguf/spk-encoder.gguf gguf/steer.gguf gguf/voices/Hindi/Ananya_hi_F_1.embedding.npy gguf/voices/Hindi/Arjun_hi_M_1.embedding.npy
    python "$here/gen_zonos.py" "$out" gguf build/zonos3-cli gguf/voices/Hindi ;;
  light)
    venv numpy soundfile onnxruntime==1.32.0 supertonic==1.3.1 "libra-tts[onnx] @ git+https://github.com/ekambrar100/Libra-TTS@b5db690a9158d5e83e5f61b359682842f382c0d5"
    python "$here/gen_libra.py" "$out" || echo "Libra failed"
    python "$here/gen_supertonic.py" "$out" || echo "Supertonic failed" ;;
  yardstick)
    venv onnxruntime==1.32.0 tokenizers==0.22.1 soundfile scipy numpy
    get onnx-community/chatterbox-ONNX main english tokenizer.json onnx/{speech_encoder,embed_tokens,language_model_q4,conditional_decoder}.{onnx,onnx_data}
    python "$here/../speak.py" "$here/english.json" "$room/spoken" english
    mkdir -p "$out/english-narrator" && cp "$room"/spoken/takes/*.wav "$out/english-narrator/" ;;
  human)
    venv numpy
    get datasets/google/fleurs 70bb2e84b976b7e960aa89f1c648e09c59f894dd fleurs data/hi_in/dev.tsv data/hi_in/audio/dev.tar.gz
    tar -xzf fleurs/data/hi_in/audio/dev.tar.gz -C fleurs
    python "$here/gen_human.py" "$out" fleurs/data/hi_in/dev.tsv fleurs/dev ;;
  zonos-cast)
    command -v ffmpeg || { sudo apt-get update -q > /dev/null; sudo apt-get install -yq --no-install-recommends ffmpeg > /dev/null; }
    venv numpy soundfile
    bash "$here/../get_zonos.sh" zonos zac-encoder.gguf ssl-teacher.gguf
    python "$here/gen_zonos_cast.py" "$out" zonos "$here/refs" ;;
  final-*)
    command -v ffmpeg || { sudo apt-get update -q > /dev/null; sudo apt-get install -yq --no-install-recommends ffmpeg > /dev/null; }
    venv numpy soundfile scipy faster-whisper==1.2.1
    python "$here/../test_speak_hi.py"
    bash "$here/../get_zonos.sh" zonos
    part=$(python -c "import json,sys; print(*[l['id'] for l in json.load(open(sys.argv[1]))['lines']][int(sys.argv[2])::5])" "$here/cast.json" "${candidate#final-}")
    time python "$here/../speak_hi.py" "$here/cast.json" "$out/voice" zonos $part
    time python "$here/../hear_hi.py" "$here/cast.json" "$out/voice" $part
    mkdir -p "$out/final" && for file in "$out"/voice/*.wav; do name=$(basename "$file" .wav); cp "$file" "$out/final/$name.0.wav"; done
    python -c "import json,sys; s=json.load(open(sys.argv[1])); json.dump({l['id']: l['say'] for l in s['lines']}, open(sys.argv[2],'w'))" "$here/cast.json" "$out/final/texts.json" ;;
  human-studio)
    python "$here/gen_human_studio.py" "$out" ;;
  chatterbox)
    venv torch==2.6.0 torchaudio==2.6.0 --index-url $cpu && pip install -q "chatterbox-tts @ git+https://github.com/resemble-ai/chatterbox@cc812d31d4a9b05452a1b906b086f5417a4cbd4a"
    get ResembleAI/Chatterbox-Multilingual-hi 82ca71273cc2a9ab19efdf8315f865c1a5af0ee7 box grapheme_mtl_merged_expanded_v1.json s3gen_v3.pt t3_hi.safetensors
    get ResembleAI/chatterbox 5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18 box ve.pt Cangjie5_TC.json
    mv box/s3gen_v3.pt box/s3gen.pt
    python "$here/gen_chatterbox.py" "$out" box "$here/refs" ;;
  indicf5)
    venv torch==2.8.0 torchaudio==2.8.0 --index-url $cpu && pip install -q numpy soundfile librosa torchdiffeq x-transformers vocos safetensors 'transformers<5'
    get Tharshan/indicf5_hindi-english_code_switch fb6c08203e1f159960a75c7c70bd46a8fe25d5b9 indicf5 config.json model.py cfm.py dit.py modules.py utils.py vocab.txt model.safetensors
    python "$here/gen_indicf5.py" "$out" indicf5 "$here/refs" ;;
  *) echo "unknown candidate $candidate" && exit 1 ;;
esac
