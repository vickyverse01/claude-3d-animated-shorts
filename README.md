# Claude 3D Animated Shorts

A Claude skill for vertical animated story Shorts with **real 3D characters**, built with three.js and rendered frame by frame on your own machine. No AI video generator is involved.

It started as a copy of [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT). That skill uses 2D billboard characters in a 3D world. This one keeps the workflow and moves everything to 3D: every character is a rigged 3D model you can orbit around, pose and animate.

The look and the story formula follow the **RicksClips** YouTube channel ([@RicksClips3000](https://www.youtube.com/@RicksClips3000/shorts)). That means white-headed cartoon people with deadpan faces, a lit 3D world in a darker, warmer, cinematic key, word-by-word captions, and the "odd act → mockery → disaster → science + analogy → loop" script. This project is not affiliated with RicksClips. Only the style is studied. No frames or content from the channel are included.

![office set](references/images/office-set.png)

| | |
|---|---|
| ![skit](references/images/skit-tra-loi-tat-ca.jpg) | ![close-up](references/images/character-closeup.png) |

## Storybook style (new, December 2026)
Big readable faces, slim robe and tube bodies with hats and hair, a detailed procedural castle hall, slapstick acting, 2D action effects (speed lines, impact bursts, steam, motion lines), short dissolves, word-pop captions, and procedural SFX plus a music bed. It comes from a frame-by-frame study of reference Shorts (see `references/STYLE-STUDY-2026-12.md`). Demo short: `engine/story.html`.
```bash
cd engine && PAGE=story.html node render.cjs out/story.mp4 1080 1920 30          # 14.6 s demo, "The Royal Taster"
python3 ../tools/sfx.py film/story-cues.json out/sfx.wav 14.6                     # sound bed + hits
ffmpeg -i out/story.mp4 -i out/sfx.wav -c:v copy -c:a aac -shortest out/story-sound.mp4
```

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: pipeline, character rules, look values, QA |
| `engine/stickrig.js` | Character builder on a Mixamo rig. Includes white flat-shaded heads with a brush outline in screen pixels, pear/bean bodies, outfits (hoodie, vest, polo, tunic), fabric patterns, ties and bow ties, hats, noodle limbs, mitten hands, IK and drawn faces |
| `engine/main.js` | Scenes: the rail film, the office/home review page (`?viewer=1`), a 10 s office skit (`?viewer=1&skit=1`) and a Wild West chase test (`?chase=1&dur=10`) |
| `engine/world.js`, `engine/post.js` | World and train builder; post chain with ACES grade, bloom, DOF, SMAA and n8ao ambient occlusion |
| `engine/assets/props/` | Kenney Furniture Kit and KayKit Furniture Bits (both CC0), used for the office and home sets |
| `tools/` | Free bold Adam narrator (`tts_free.py`, Kokoro, offline) or ElevenLabs voice, with word timings, tempo fit, word-by-word captions, contact sheets |
| `engine/story.js`, `engine/toon/` | Storybook style: faces, acting, FX, the great hall set, and the demo short |
| `upstream-2d/` | The original 2D skill, audio and scripts from mromidev (MIT), for reference |

## Install
```bash
git clone https://github.com/thuann-vn/claude-3d-animated-shorts ~/.claude/skills/claude-3d-animated-shorts
cd ~/.claude/skills/claude-3d-animated-shorts
bash scripts/fetch-assets.sh          # Xbot rig, horse, fonts (not redistributed here)
cd engine && npm install
```
You need Node 18+, Python 3 with Pillow, ffmpeg, and Chrome or Chromium. If render.cjs can't find the browser, set `CHROME=/path/to/chrome`.

### Narrator voice
The default narrator is a bold, deep **Adam** voice made for free with Kokoro. No API key needed:
```bash
pip install kokoro-onnx soundfile            # once; the ~350 MB model downloads on first run
python3 tools/tts_free.py                    # in the work dir: script.json -> voice_raw.mp3 + timing_raw.json
```
Other bold voices: `VOICE=am_onyx`, `am_fenrir`, `am_michael`, `bm_george`, `bm_lewis`. `PITCH=0.88` makes any of them deeper, `SPEED` sets the pace.

### ElevenLabs or Piper (optional)
`tools/tts.mjs` uses the ElevenLabs **Adam** voice in English by default. Give it your key in one of two ways (never commit it):
```bash
export ELEVENLABS_API_KEY=sk_...                                    # this shell only
# or
mkdir -p ~/.config/elevenlabs && echo sk_... > ~/.config/elevenlabs/key
```
To use another voice, set `VOICE` to `ninhdon` (the original Vietnamese narrator) or to any ElevenLabs voice id, and `LANG_CODE` to match (for example `VOICE=ninhdon LANG_CODE=vi`).

**Free, no API:** without a key, `tools/tts.mjs` switches to `tools/tts_local.py`, which runs [Piper](https://github.com/rhasspy/piper) offline with the deep US male "ryan-high" voice. It is not Adam, but it is the closest free match. Set it up once:
```bash
bash scripts/fetch-voice.sh          # pip install piper-tts + the voice (~120 MB) into ~/.local/share/piper
python3 tools/tts_local.py           # or just: node tools/tts.mjs with no key set
PITCH=0.93 python3 tools/tts_local.py    # a little deeper; LENGTH_SCALE=0.9 speaks faster
```

## Try it
```bash
cd engine
npx http-server -p 5310 -c-1 .
# open http://localhost:5310/viewer.html               → orbit/zoom the cast in the office
#      http://localhost:5310/viewer.html?set=home      (append to the redirected URL) → living room + kitchen
XQ="&viewer=1&skit=1" node render.cjs out/skit.mp4 1080 1920 30   # the 10 s office skit
```
Then in Claude Code say: *"Use the 3D animated shorts skill and make a 40 s short about …"*.

## Credits
- Workflow and audio tools: [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT)
- Style reference: the RicksClips YouTube channel (style only, not affiliated)
- Furniture: [Poly Haven](https://polyhaven.com) scans (CC0, fetched by the script), [Kenney](https://kenney.nl) Furniture Kit and [KayKit](https://kaylousberg.itch.io/furniture-bits) Furniture Bits (CC0)
- Rig: Xbot from the three.js examples (Mixamo). Horse from the three.js examples. Both are downloaded by the fetch script, not included here.

## Support

If this skill saved you some time, you can [buy me a coffee](https://buymeacoffee.com/thua9678) ☕

## License
MIT for the code and docs (see `LICENSE`). Third-party assets keep their own licenses.

## Example film: "The Last Passenger on the Night Bus" (`engine/bus.html`)
A ~1:53 vertical ghost story built on the same rig, faces and post chain, with its own night sets made from primitives: the Route 47 bus (seats, numbered plates, folding door, steering wheel, CCTV domes), a lamp-lit road, the banyan-tree stop, a depot with a CRT that shows the bus camera live (render target), and a sepia river-bridge flashback.
```bash
cd work/night-bus && cp ../../engine/films/night-bus/script.json . && python3 ../../tools/tts_local.py   # voice + timing (Piper, offline)
cp timing_raw.json ../../engine/films/night-bus/timing.json
cd ../../engine && PAGE=bus.html node render.cjs out/bus/still.mp4 540 960 30 8.5 36.7 71.5      # stills first
PAGE=bus.html F0=0 F1=850 node render.cjs out/bus/chunk0.mp4 1080 1920 30                          # F0/F1 render a frame range; run chunks in parallel, then concat
```
`script.json` can carry `pause` per line and a `say` map (pronunciations, e.g. `"Ramesh": "Rah-maysh"`); captions keep the written words. `films/night-bus/captions_prep.py` turns spoken numbers back into digits for the captions.

## Detail kit, camera rules and YouTube master (2026-12-01)
- `engine/detail.js`: procedural textures, a furnished room builder, ~40 props, street and city kit, dust and light shafts, character hair and clothing details, and `hq()` render defaults. No downloads.
- `engine/camera.js`: `frame()` / `clear()` / `move()` keep the camera back from the cast, inside the set and out of the props.
- `engine/post.js`: new contrast-adaptive sharpen pass (`post.sharpen.value`) and a grain uniform (`uGrain`). Both are off or unchanged until `hq()` turns them on, so older films render the same.
- `tools/youtube.sh`: lanczos upscale to 1440x2560 (or 1080/2160), light unsharp, CRF 17 capped at 30 Mbps, `-tune animation`, AAC 320k.
- Before/after reference: `engine/detail-test.html?detail=0|1&cam=wide|two|hero|street`.
