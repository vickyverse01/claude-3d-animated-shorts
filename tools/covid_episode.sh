#!/usr/bin/env bash
# Build one episode of "The Year the World Stopped" (engine/covid.js).
#   bash tools/covid_episode.sh 1                 # full episode -> engine/out/covid/ep01-final.mp4 + -yt.mp4 (1440p master)
#   T0=0 T1=5.5 bash tools/covid_episode.sh 1     # a sample cut (frames T0..T1 only)
# Needs films/covid/epNN/{voice.wav,timing.json} (tools/tts_free.py + tools/fit.py --max 1.0 in that folder). RES=720 default render height 1280.
set -euo pipefail
EP=$(printf %02d "$1"); ROOT=$(cd "$(dirname "$0")/.." && pwd); E=$ROOT/engine; W=$E/films/covid/ep$EP; O=$E/out/covid; mkdir -p $O
RW=${RW:-720}; RH=${RH:-1280}; FPS=${FPS:-30}; JOBS=${JOBS:-3}
DUR=$(python3 -c "import json;T=json.load(open('$W/timing.json'));print(T['lines'][-1]['end']+1.6)")
T0=${T0:-0}; T1=${T1:-$DUR}; F0=$(python3 -c "print(round($T0*$FPS))"); F1=$(python3 -c "print(round($T1*$FPS))"); TAG=${TAG:-$([ "$T0" = 0 ] && [ "$T1" = "$DUR" ] && echo final || echo sample)}
# 1. captions overlay (word by word, lower third)
( cd $W && python3 $ROOT/tools/cap_digits.py >/dev/null && CAP_Y=${CAP_Y:-0.74} CAP_SIZE=${CAP_SIZE:-96} CAP_SHADOW=1 python3 $ROOT/tools/captions.py >/dev/null )
# 2. frames in resumable chunks (CHUNK frames each, JOBS at a time); a finished chunk leaves a .done file and is skipped on a re-run
CHUNK=${CHUNK:-90}; CD=$O/chunks-ep$EP; mkdir -p $CD; : > $CD/list.txt; Q=()
for ((a=F0;a<F1;a+=CHUNK)); do b=$((a+CHUNK)); [ $b -gt $F1 ] && b=$F1; echo "file 'f$a-$b.mp4'" >> $CD/list.txt; [ -f $CD/f$a-$b.done ] || Q+=("$a $b"); done
printf '%s\n' "${Q[@]}" | grep . | xargs -P $JOBS -L 1 bash -c 'cd '"$E"' && PAGE='"${PAGE:-covid.html}"' XQ="&ep='"$1"'" F0=$0 F1=$1 node render.cjs out/covid/chunks-ep'"$EP"'/f$0-$1.mp4 '"$RW $RH $FPS"' > /tmp/covid-f$0.log 2>&1 && touch '"$CD"'/f$0-$1.done' || true
for l in $(sed "s/file '\(.*\).mp4'/\1/" $CD/list.txt); do [ -f $CD/$l.done ] || { echo "chunk $l missing: re-run to resume"; exit 1; }; done
ffmpeg -v error -y -f concat -safe 0 -i $CD/list.txt -c copy $O/ep$EP-video.mp4
# 3. overlay captions + voice (with a little room tone)
LEN=$(python3 -c "print($T1-$T0)")
ffmpeg -v error -y -i $O/ep$EP-video.mp4 -ss $T0 -i $W/cap/overlay.mov -ss $T0 -i $W/voice.wav -filter_complex \
 "[1:v]scale=${RW}:${RH}[c];[0:v][c]overlay=0:0:eof_action=pass,format=yuv420p[v];[2:a]apad,atrim=0:$LEN,afade=t=out:st=$(python3 -c "print(max(0,$LEN-0.4))"):d=0.4,loudnorm=I=-14:TP=-1.5[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -crf 16 -preset medium -tune animation -c:a aac -b:a 256k -t $LEN $O/ep$EP-$TAG.mp4
RES=${YT:-1440} bash $ROOT/tools/youtube.sh $O/ep$EP-$TAG.mp4 $O/ep$EP-$TAG-yt.mp4
echo "-> $O/ep$EP-$TAG-yt.mp4"
