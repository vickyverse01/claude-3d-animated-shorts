# Piper Tamil voice (e.g. ta_IN-rasa_male-medium from Hugging Face tinisoft/piper-ta_IN-rasa_male-medium); pip install piper-tts soundfile
# Use: PIPER_VOICE=/path/ta_IN-rasa_male-medium.onnx python -I piper_tamil.py jobs.json   (jobs: [{"text","out"}, ...])
import os, sys, json, numpy as np, soundfile as sf
from piper import PiperVoice
from piper.config import SynthesisConfig
v = PiperVoice.load(os.environ['PIPER_VOICE'])
cfg = SynthesisConfig(length_scale=float(os.environ.get('PIPER_LENGTH', 1.1)), noise_scale=0.5, noise_w_scale=0.6)
for j in json.load(open(sys.argv[1])):
    a = np.concatenate([c.audio_float_array for c in v.synthesize(j['text'], syn_config=cfg)])
    sf.write(j['out'], a, v.config.sample_rate); print('wrote', j['out'], flush=True)
