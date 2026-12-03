# Offline soft Tamil narration: AI4Bharat Indic-TTS Tamil FastPitch + HiFiGAN (speakers: female, male), run with coqui-tts.
# Setup (once):
#   curl -L -o ta.zip https://github.com/AI4Bharat/Indic-TTS/releases/download/v1-checkpoints-release/ta.zip && unzip ta.zip -d $TAMIL_TTS_MODEL
#   python3 -m venv venv && venv/bin/pip install coqui-tts torch torchaudio torchcodec six
# Use:  TAMIL_TTS_MODEL=/path/with/ta venv/bin/python -I tamil_tts.py jobs.json
#   jobs.json = [{"text": "...", "speaker": "female", "out": "/abs/path.wav"}, ...]   (one sentence per job reads most naturally)
import sys, json, os, tempfile
M = os.path.join(os.environ['TAMIL_TTS_MODEL'], 'ta')
from TTS.utils.synthesizer import Synthesizer
cfg = json.load(open(f'{M}/fastpitch/config.json'))
cfg['speakers_file'] = f'{M}/fastpitch/speakers.pth'
if 'model_args' in cfg: cfg['model_args']['speakers_file'] = cfg['speakers_file']
tmp = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(cfg, tmp); tmp.close()
syn = Synthesizer(tts_checkpoint=f'{M}/fastpitch/best_model.pth', tts_config_path=tmp.name,
                  tts_speakers_file=cfg['speakers_file'], vocoder_checkpoint=f'{M}/hifigan/best_model.pth',
                  vocoder_config=f'{M}/hifigan/config.json', use_cuda=False)
for j in json.load(open(sys.argv[1])):
    syn.save_wav(syn.tts(j['text'], speaker_name=j['speaker']), j['out']); print('wrote', j['out'], flush=True)
