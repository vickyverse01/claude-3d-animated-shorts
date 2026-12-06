#!/bin/bash
# background driver: depth for new stills, then render any scene whose stills are ready (v2)
cd /home/user/work; mkdir -p out_v2; cp out_real/s00.mp4 out_v2/s00.mp4; cp out_real/s14.mp4 out_v2/s14.mp4
while true; do
  miss=$(for f in real2/*.jpg; do [ -f "${f%.jpg}_depth.png" ] || echo $f; done)
  [ -n "$miss" ] && nice python3 depth.py hf/depth $miss >> depth2.log 2>&1
  r=$(python3 ready.py | awk '{print $1}')
  if [ -n "$r" ]; then GEO=geo REAL=real2 nice python3 render_real_all.py $r >> render_v2.log 2>&1; fi
  [ $(ls out_v2/*.mp4 2>/dev/null | wc -l) -ge 28 ] && break
  [ -z "$r" ] && sleep 30
done
echo ALLDONE >> render_v2.log
