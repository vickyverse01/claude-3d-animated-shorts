# English narration in the same voice as the Tamil narrator (Piper "Rasa" male).
#   1. MeloTTS English, Indian-accent speaker EN_INDIA (MIT; Hugging Face myshell-ai/MeloTTS-English)
#   2. OpenVoice V2 tone-colour converter (MIT; Hugging Face myshell-ai/OpenVoiceV2) -> Rasa-male timbre
# Setup (in the TTS venv): pip install g2p_en inflect unidecode librosa soundfile transformers torch
#   + MeloTTS source (pip download melotts; English-only patch of melo/text/cleaner.py, english.py, __init__.py)
#   + OpenVoice code from the openvoice-cli wheel (openvoice_cli/{api,models,modules,...}.py)
#   + NLTK data averaged_perceptron_tagger_eng, cmudict (NLTK_ALLOW_PROXIED_URLOPEN=1 behind the agent proxy)
# Env: MELO_SRC (dir holding melo/), OV_SRC (dir holding openvoice_cli/), MELO_DIR (config.json+checkpoint.pth),
#      OV_DIR (converter/, base_speakers/ses/en-india.pth), REF_WAV (~30 s of the Rasa-male Tamil voice, raw)
# Use: python english_same_voice.py jobs.json      jobs: [{"text": "...", "out": "x.wav", optional "say" (spoken spelling), "speed"}, ...]
# The reference voice is a synthetic TTS voice (Piper Rasa, CC-BY-4.0), not a real person. OpenVoice watermark stays on.
# Optional env: EN_SPEED (default 0.9), OV_TAU (default 0.5, clearest words in tests)
import os, sys, json, tempfile
sys.path[:0] = [os.environ['MELO_SRC'], os.environ['OV_SRC']]
import torch
import melo.api as mapi
from melo import utils as mutils
MELO_DIR, OV_DIR = os.environ['MELO_DIR'], os.environ['OV_DIR']
mapi.load_or_download_config = lambda lang, **k: mutils.get_hparams_from_file(f'{MELO_DIR}/config.json')
mapi.load_or_download_model = lambda lang, dev, **k: torch.load(f'{MELO_DIR}/checkpoint.pth', map_location=dev)
from openvoice_cli.api import ToneColorConverter

torch.set_num_threads(os.cpu_count() or 4)
tts = mapi.TTS(language='EN', device='cpu')
spk = tts.hps.data.spk2id['EN_INDIA']
conv = ToneColorConverter(f'{OV_DIR}/converter/config.json', device='cpu')  # keeps OpenVoice's built-in AI-audio watermark on
conv.load_ckpt(f'{OV_DIR}/converter/checkpoint.pth')
src_se = torch.load(f'{OV_DIR}/base_speakers/ses/en-india.pth', map_location='cpu')
tgt_se = conv.extract_se([os.environ['REF_WAV']])
speed, tau = float(os.environ.get('EN_SPEED', 0.9)), float(os.environ.get('OV_TAU', 0.5))
tmp = tempfile.mkdtemp()
for j in json.load(open(sys.argv[1])):
    base = os.path.join(tmp, 'base.wav')
    tts.tts_to_file(j.get('say', j['text']), spk, base, speed=j.get('speed', speed), quiet=True)
    conv.convert(base, src_se, tgt_se, output_path=j['out'], tau=tau)
    print('wrote', j['out'], flush=True)
