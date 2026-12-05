# Chernobyl narration: Adam only (VDIR=voice_adam python3 voice.py adam; then build). Copied from tamil/indus/voice.py.
# English narration in the Tamil narrator's voice (MeloTTS EN_INDIA -> OpenVoice V2 tone colour of Piper Rasa male).
#   python3 voice.py jobs     -> voice/jobs.json (one line per sentence, spoken spellings in "say")
#   <venv>/bin/python ../tools/english_same_voice.py voice/jobs.json   (env vars: see that file)
#   python3 voice.py build    -> voice/sNN.wav + timing.json + voice/narration.wav
#   Adam narrator (owner's pick, Dec 2026; same as the COVID series: Kokoro am_adam, speed 0.92, pitch 0.95, bold polish):
#   VDIR=voice_adam python3 voice.py adam   -> voice_adam/raw/*.wav ;  VDIR=voice_adam python3 voice.py build
import os, re, sys, json, subprocess
from story import SCENES, say
VD = os.environ.get('VDIR', 'voice')
ADAM_FX = ("asetrate=24000*0.95,aresample=44100,atempo=1.05263,highpass=f=60,bass=g=4:f=130:w=0.8,equalizer=f=3000:t=q:w=1:g=2,"
           "acompressor=threshold=-20dB:ratio=3:attack=10:release=150:makeup=3,aecho=0.8:0.5:40:0.12")
LEAD, TAIL, GAP, QGAP = 1.2, 2.2, 0.8, 1.2   # slower, unhurried (doc: let silence carry the tension); 8+ min for mid-rolls
SLOW_END = {'s01', 's13', 's17', 's26'}   # owner: slow down on the emotional last lines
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
elif len(sys.argv) > 1 and sys.argv[1] == 'adam':
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    C = os.path.expanduser('~/.cache/kokoro'); K = Kokoro(f'{C}/kokoro-v1.0.onnx', f'{C}/voices-v1.0.bin')
    os.makedirs(f'{VD}/raw', exist_ok=True)
    for sid, cap, txt, d in SCENES:
        ss = sentences(txt)
        for i, s_ in enumerate(ss):
            out = f'{VD}/raw/{sid}_{i:02d}.wav'
            if os.path.exists(out): continue
            sp = 0.92 * (0.9 if sid in SLOW_END and i == len(ss) - 1 else 1.0)
            a, sr = K.create(say(s_), voice='am_adam', speed=sp, lang='en-us')
            idx = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, idx[0] - 480): idx[-1] + 1200]
            sf.write('/tmp/_k.wav', a, sr)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/_k.wav', '-af', ADAM_FX, '-ar', '22050', '-ac', '1', out], check=True)
            print(out, flush=True)
elif len(sys.argv) > 1 and sys.argv[1] == 'build':
    T, t0, parts = {}, 0.0, []
    for g in (GAP, QGAP):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono', '-t', str(g), f'{VD}/gap_{g}.wav'], check=True)
    for sid, cap, txt, d in SCENES:
        ss = sentences(txt); lst = f'{VD}/{sid}_list.txt'
        if not ss:   # silent card scene
            T[sid] = {'start': round(t0, 2), 'dur': float(d), 'voice': 0.0}; t0 += d; continue
        open(lst, 'w').write(''.join(f"file 'raw/{sid}_{i:02d}.wav'\n" + (f"file 'gap_{gap_after(s)}.wav'\n" if i < len(ss) - 1 else '') for i, s in enumerate(ss)))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-af', SOFT if VD == 'voice' else 'loudnorm=I=-14:TP=-1.5,aresample=48000', '-ac', '1', f'{VD}/{sid}.wav'], check=True)
        a = dur_of(f'{VD}/{sid}.wav')
        sd = round(max(a + LEAD + TAIL, 8), 2)
        T[sid] = {'start': round(t0, 2), 'dur': sd, 'voice': round(a, 2)}
        parts.append((t0 + LEAD, f'{VD}/{sid}.wav')); t0 += sd
    json.dump(T, open('timing.json' if VD == 'voice' else f'timing_{VD}.json', 'w'), indent=1)
    ins = sum((['-i', p] for _, p in parts), [])
    fc = ''.join(f'[{k}]adelay={int(st*1000)}:all=1[a{k}];' for k, (st, _) in enumerate(parts))
    fc += ''.join(f'[a{k}]' for k in range(len(parts))) + f'amix=inputs={len(parts)}:normalize=0,apad=whole_dur={t0:.2f}[out]'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-filter_complex', fc, '-map', '[out]', '-ac', '2', '-ar', '48000', f'{VD}/narration.wav'], check=True)
    print('total', f'{int(t0//60)}:{t0%60:04.1f}')
