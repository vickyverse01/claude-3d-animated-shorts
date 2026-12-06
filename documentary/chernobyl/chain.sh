#!/bin/bash
cd /home/user/work
while pgrep -f "gen_detail.py jobs_v2" >/dev/null; do sleep 20; done
for f in fix2.json fix3.json fix4.json; do [ -f $f ] && python3 gen_detail.py $f >> gfix.log 2>&1; done
echo CHAINDONE >> gfix.log
