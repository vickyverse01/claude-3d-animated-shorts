# Soft Tamil narration with the AI4Bharat Indic-TTS Tamil FastPitch + HiFiGAN voice (run offline through coqui-tts).
#   python3 voice.py jobs  SPEAKER  -> voice/jobs.json (one line per sentence)
#   TAMIL_TTS_MODEL=<dir> <venv>/bin/python -I ../tools/tamil_tts.py voice/jobs.json   (synthesise)
#   python3 voice.py build          -> voice/sNN.wav (joined, softened) + timing.json + narration.wav
import os, re, sys, json, subprocess
from story import SCENES
LEAD, TAIL, GAP = 0.8, 1.2, 0.45
SOFT = ('atempo=0.94,highpass=f=70,equalizer=f=250:t=q:w=1:g=2,highshelf=f=5000:g=-4,lowpass=f=9500,'
        'acompressor=threshold=-20dB:ratio=2.5:attack=15:release=200,aecho=0.8:0.6:45|90:0.12|0.06,'
        'loudnorm=I=-17:TP=-2:LRA=9,aresample=48000')
def sentences(t):
    t = t.replace('"', '').replace('“', '').replace('”', '')
    return [s for s in re.split(r'(?<=[.!?])\s+', t.strip()) if s]
def dur_of(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))
if sys.argv[1] == 'jobs':
    sp = sys.argv[2] if len(sys.argv) > 2 else 'female'
    os.makedirs('voice/raw', exist_ok=True)
    jobs = [{'text': s, 'speaker': sp, 'out': os.path.abspath(f'voice/raw/{sid}_{i:02d}.wav')}
            for sid, cap, txt, d in SCENES for i, s in enumerate(sentences(txt))]
    json.dump(jobs, open('voice/jobs.json', 'w'), ensure_ascii=False, indent=0); print(len(jobs), 'lines')
elif sys.argv[1] == 'build':
    T, t0, parts = {}, 0.0, []
    for sid, cap, txt, d in SCENES:
        n = len(sentences(txt))
        lst = f'voice/{sid}_list.txt'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', f'anullsrc=r=22050:cl=mono', '-t', str(GAP), 'voice/gap.wav'], check=True)
        open(lst, 'w').write(''.join(f"file 'raw/{sid}_{i:02d}.wav'\n" + ("file 'gap.wav'\n" if i < n - 1 else '') for i in range(n)))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-af', SOFT, '-ac', '1', f'voice/{sid}.wav'], check=True)
        a = dur_of(f'voice/{sid}.wav')
        sd = round(max(a + LEAD + TAIL, 10 if sid in ('s01', 's17') else 8), 2)
        T[sid] = {'start': round(t0, 2), 'dur': sd, 'voice': round(a, 2)}
        parts.append((t0 + LEAD, f'voice/{sid}.wav')); t0 += sd
    json.dump(T, open('timing.json', 'w'), indent=1)
    ins = sum((['-i', p] for _, p in parts), [])
    fc = ''.join(f'[{k}]adelay={int(st*1000)}:all=1[a{k}];' for k, (st, _) in enumerate(parts))
    fc += ''.join(f'[a{k}]' for k in range(len(parts))) + f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={t0:.2f}[out]'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-filter_complex', fc, '-map', '[out]', '-ac', '2', '-ar', '48000', 'voice/narration.wav'], check=True)
    print('total', f'{int(t0//60)}:{t0%60:04.1f}')
