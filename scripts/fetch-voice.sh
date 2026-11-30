#!/usr/bin/env bash
# Free offline voice for tools/tts_local.py: Piper + the "ryan-high" US male voice (MIT, ~120 MB).
# Used automatically by tools/tts.mjs when no ElevenLabs key is set.
set -euo pipefail
DIR="${PIPER_DIR:-$HOME/.local/share/piper}"
mkdir -p "$DIR"
python3 -m pip install --quiet piper-tts
if [ ! -f "$DIR/en-us-ryan-high.onnx" ]; then
  curl -fsSL https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-ryan-high.tar.gz | tar xz -C "$DIR"
fi
echo "voice ok: $DIR/en-us-ryan-high.onnx"
