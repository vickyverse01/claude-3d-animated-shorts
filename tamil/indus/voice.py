# English narration in the Tamil narrator's voice (MeloTTS EN_INDIA -> OpenVoice V2 tone colour of Piper Rasa male).
#   python3 voice.py jobs     -> voice/jobs.json (one line per sentence, spoken spellings in "say")
#   <venv>/bin/python ../tools/english_same_voice.py voice/jobs.json   (env vars: see that file)
#   python3 voice.py build    -> voice/sNN.wav + timing.json + voice/narration.wav
import os, re, sys, json, subprocess
from story import SCENES, say
LEAD, TAIL, GAP, QGAP = 1.0, 1.5, 0.55, 1.1
SLOW_END = {'s01', 's13', 's22', 's24'}   # owner: slow down on the emotional last lines
SOFT = ('highpass=f=70,highshelf=f=6000:g=-2,acompressor=threshold=-20dB:ratio=2:attack=15:release=200,'
        'loudnorm=I=-17:TP=-2:LRA=8,aresample=48000')
def sentences(t):
    return [s for s in re.split(r'(?<=[.!?])\s+(?=[A-Z"“])', t.strip()) if s]
def gap_after(s): return QGAP if s.rstrip('"”').endswith('?') else GAP
def dur_of(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))
if len(sys.argv) > 1 and sys.argv[1] == 'jobs':
    os.makedirs('voice/raw', exist_ok=True)
    jobs = []
    for sid, cap, txt, d in SCENES:
        ss = sentences(txt)
        for i, s in enumerate(ss):
            j = {'text': s, 'say': say(s), 'out': os.path.abspath(f'voice/raw/{sid}_{i:02d}.wav')}
            if sid in SLOW_END and i == len(ss) - 1: j['speed'] = 0.8
            jobs.append(j)
    json.dump(jobs, open('voice/jobs.json', 'w'), ensure_ascii=False, indent=0); print(len(jobs), 'lines')
elif len(sys.argv) > 1 and sys.argv[1] == 'build':
    T, t0, parts = {}, 0.0, []
    for g in (GAP, QGAP):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono', '-t', str(g), f'voice/gap_{g}.wav'], check=True)
    for sid, cap, txt, d in SCENES:
        ss = sentences(txt); lst = f'voice/{sid}_list.txt'
        open(lst, 'w').write(''.join(f"file 'raw/{sid}_{i:02d}.wav'\n" + (f"file 'gap_{gap_after(s)}.wav'\n" if i < len(ss) - 1 else '') for i, s in enumerate(ss)))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-af', SOFT, '-ac', '1', f'voice/{sid}.wav'], check=True)
        a = dur_of(f'voice/{sid}.wav')
        sd = round(max(a + LEAD + TAIL, 8), 2)
        T[sid] = {'start': round(t0, 2), 'dur': sd, 'voice': round(a, 2)}
        parts.append((t0 + LEAD, f'voice/{sid}.wav')); t0 += sd
    json.dump(T, open('timing.json', 'w'), indent=1)
    ins = sum((['-i', p] for _, p in parts), [])
    fc = ''.join(f'[{k}]adelay={int(st*1000)}:all=1[a{k}];' for k, (st, _) in enumerate(parts))
    fc += ''.join(f'[a{k}]' for k in range(len(parts))) + f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={t0:.2f}[out]'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-filter_complex', fc, '-map', '[out]', '-ac', '2', '-ar', '48000', 'voice/narration.wav'], check=True)
    print('total', f'{int(t0//60)}:{t0%60:04.1f}')
