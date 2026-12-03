# Tamil narration, one job per sentence. Chosen voice: Piper "Rasa" male (ta_IN-rasa_male-medium, Hugging Face tinisoft/piper-ta_IN-rasa_male-medium).
#   python3 voice.py jobs male      -> voice/jobs.json (one line per sentence)
#   PIPER_VOICE=<dir>/ta_IN-rasa_male-medium.onnx <venv>/bin/python -I ../tools/piper_tamil.py voice/jobs.json   (synthesise)
#   (older AI4Bharat FastPitch voice: ../tools/tamil_tts.py, then use the atempo/echo chain from git history)
#   python3 voice.py build          -> voice/sNN.wav (joined, cleaned) + timing.json + narration.wav
import os, re, sys, json, subprocess
from story import SCENES
LEAD, TAIL, GAP, TEMPO = 1.0, 1.6, 0.7, 1.0
SOFT = ('highpass=f=70,highshelf=f=6000:g=-2,acompressor=threshold=-20dB:ratio=2:attack=15:release=200,'
        'loudnorm=I=-17:TP=-2:LRA=8,aresample=48000')
def sentences(t):
    t = t.replace('"', '').replace('“', '').replace('”', '')
    return [s for s in re.split(r'(?<=[.!?])\s+', t.strip()) if s]
def dur_of(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))
if len(sys.argv) > 1 and sys.argv[1] == 'jobs':
    sp = sys.argv[2] if len(sys.argv) > 2 else 'female'
    os.makedirs('voice/raw', exist_ok=True)
    jobs = [{'text': s, 'speaker': sp, 'out': os.path.abspath(f'voice/raw/{sid}_{i:02d}.wav')}
            for sid, cap, txt, d in SCENES for i, s in enumerate(sentences(txt))]
    json.dump(jobs, open('voice/jobs.json', 'w'), ensure_ascii=False, indent=0); print(len(jobs), 'lines')
elif len(sys.argv) > 1 and sys.argv[1] == 'build':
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
