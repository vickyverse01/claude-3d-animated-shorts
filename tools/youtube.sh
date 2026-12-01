#!/usr/bin/env bash
# YouTube Shorts master (2026-12-01): sharp upscale + high-bitrate encode, so the upload stays crisp after YouTube re-compresses it.
#   bash tools/youtube.sh in.mp4 out.mp4            # 1440x2560 (default): YouTube streams 1440p uploads at a higher bitrate than 1080p
#   RES=1080 bash tools/youtube.sh in.mp4 out.mp4   # 1080x1920
#   RES=2160 bash tools/youtube.sh in.mp4 out.mp4   # 2160x3840 (largest file, sharpest playback on big phones)
# Works on renders made at any size (e.g. 720x1280 or 864x1536 on a CPU-only machine): lanczos upscale + a light unsharp mask
# restores edge contrast on the outlines; -tune animation keeps flat colours free of blocking. Audio: AAC 320k, 48 kHz.
set -euo pipefail
IN=${1:?input.mp4}; OUT=${2:?output.mp4}; RES=${RES:-1440}
case "$RES" in 1080) W=1080; H=1920;; 1440) W=1440; H=2560;; 2160) W=2160; H=3840;; *) echo "RES must be 1080, 1440 or 2160"; exit 1;; esac
FPS=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$IN")
ffmpeg -v error -stats -y -i "$IN" \
  -vf "scale=${W}:${H}:flags=lanczos,unsharp=5:5:0.55:5:5:0.0,format=yuv420p" \
  -c:v libx264 -preset slow -crf ${CRF:-17} -maxrate 30M -bufsize 60M -tune animation -profile:v high -level 5.1 -bf 2 -g $(python3 -c "print(round(eval('$FPS')/2))") \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart "$OUT"
echo "-> $OUT ($(du -h "$OUT" | cut -f1)), ${W}x${H} @ ${FPS} fps"
