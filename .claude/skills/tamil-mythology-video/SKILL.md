---
name: tamil-mythology-video
description: Make 8–10+ minute Tamil mythology/history story videos in the 2.5D style (3D-perspective world, detailed cel-shaded 2D characters) with a Tamil narrator voice, plus an English version in the same narrator voice. Use with the yt-2-5d-story-channel skill.
---

# Tamil mythology story video (2.5D style, Tamil + English narration)

## 0. Going forward (owner's standing choice, Dec 2026)
Every new video follows the **yt-2-5d-story-channel** skill (`.claude/skills/yt-2-5d-story-channel/SKILL.md`) for story structure, look and channel rules, built with the tools below. Where the two disagree, this section wins.
- **Length and structure:** 8–10+ minutes (mid-roll ads), using that skill's 6-part arc: cold open, ordinary world, first crack, rising tension with an open loop every 60–90 s, a slow climax, and an echo ending with one question for comments. Keep short spoken sentences and leave 1–2 s of silence before reveals.
- **Look (2.5D) in this SVG pipeline:**
  - Backgrounds are 3D-perspective sets: ceiling, walls and floor meeting at a back rectangle with a vanishing point, plus lit and shadow pillar faces.
  - One strong light source per scene (lamp, fire, moon, doorway), with a translucent glow or beam at 0.08–0.2 opacity.
  - Add particles (dust, embers, mist) on their own layers, both in front of and behind the characters, so they drift.
  - Characters (`tamil/karikalan/art2.py` `person()` and the like) get thick #120c06 outlines, two-tone cel shading (a darker path on the side away from the light), a rim-light stroke in the light's colour on the lit edge, gold #c99a2e jewellery, and a floor shadow ellipse.
  - Mythology palette: gold and fire, deep reds and purples. Reuse one set for many shots by moving the camera. Fully design only 2–3 main characters and use silhouettes for crowds.
- **Channel consistency:** the same 3–5 s intro and the same outro, one subtitle font and one title font. Thumbnails show one character, a glowing background and 3 big words.
- **Two languages for every story:**
  - Tamil: Piper "Rasa" male (section 5).
  - English: the same narrator voice (section 6), with its own English captions, .srt, title and description.
  - Render the pictures once and re-time the scenes for each language.
- **Monetization:** use only voices whose licences allow commercial use (Piper Rasa CC-BY-4.0 with credit, MeloTTS/OpenVoice V2 MIT, Pocket TTS Geetha MIT). Never use OmniVoice or Meta MMS (CC-BY-NC). Credit the voice in the description.

## 0b. Realistic documentary style (owner's preferred look since Dec 2026: "looking great")
For history and documentary topics the owner prefers photoreal "3D photo" documentaries over 2.5D. The working pipeline is in `tamil/indus/`:
- `plan_real.py`: stills (prompt plus seed) and per-scene shots, each starting on a narration sentence.
- `gen_real.py`: RealVisXL V4 Lightning, about 80 s per still on CPU.
- `depth.py`: Depth Anything V2 Small.
- `render_real.py` / `render_real_all.py`: depth parallax, camera moves, dust, grade and titles. Timing comes from `timing_<voice>.json`.
- `maps.py`: animated Natural Earth maps.

The rules:
- **Rich scenes:** fill each still with life and detail. Use crowds at work, markets, boats, animals, smoke, lamps and props in the foreground and background. Avoid empty streets and lone objects unless the narration is about emptiness. Write that richness into every prompt, and still keep people seen from behind or mid-distance, since faces and hands go wrong in close-ups.
- **Maps for every place:** whenever the script names a place, a route or a region, add an animated map shot. Use pulsing site markers, routes that draw themselves, areas that spread out, and arrows.
- **Headings in a dark colour:** chapter titles, map captions and lower thirds sit on a dark panel (#0e0b09 at about 85% opacity) with a gold #c99a2e bar and cream text. This is `heading_panel()` in `render_real.py`. Never put bare text on the picture.
- **Narrator:** Adam (Kokoro am_adam, `voice.py adam`).
- **Check every still** on a contact sheet before rendering, and remake anachronisms, for example a European ship, modern clothes, Roman arches or fake script.
- **Disclosure:** tick YouTube's "altered or synthetic content" box, and say in the description that the visuals are AI reconstructions.

Sections 1–4 are the original picture-style workflow. Their scene tools still apply, with section 0 overriding them on length, look and voice. You deliver:
1. **The video** – 1080p MP4, 30 fps, a silent audio track, 5–10 minutes, made of illustrated scenes with a slow camera move, optional moving characters, and a short Tamil caption on each scene.
2. **The Tamil narration script** – one block per scene with its start time and duration, so they can read along while recording.
3. **The scene pictures** (PNG, zipped) – so they can re-time scenes in their own editor if their voice runs longer or shorter.

If they ask for a sample first, render 2 scenes (~10 sec) and wait for approval before the full render.

## 1. Pick the story and plan scenes
- Use a well-known Tamil / South Indian mythology story (for example ஞானப்பழம் – Palani, Avvaiyar and Murugan (சுட்ட பழம்), Valli's marriage, Kannagi, Karaikal Ammaiyar, Thiruvilaiyadal episodes, Soorasamharam). Keep it respectful and true to the commonly told version.
- 5–10 min = about 14–20 scenes of 20–35 sec each, plus a ~12 sec title scene and a ~10 sec end card ("லைக், சப்ஸ்க்ரைப்…" plus a devotional closing line).
- Tamil narration pace is about **1.5–1.7 words per second**, so a 25 sec scene is about 40 words. Write the narration first, then set each scene's duration from its word count.
- Each scene gets a short on-screen caption (2–5 Tamil words), e.g. "மயில் மீது முருகன்".
- End with a short moral scene (கதை சொல்லும் பாடம்).

Reference plan (ஞானப்பழம், ~7:09): Title 12s · Kailasam family 25 · Narada brings the fruit 25 · One fruit, two sons 25 · Contest announced 25 · Murugan mounts the peacock 30 · Journey round the world 30 · Vinayagar thinks 25 · Circles his parents 30 · Gets the fruit 25 · Murugan returns, upset 25 · Renounces (loincloth, staff) 30 · Arrives at the southern hill 25 · "பழம் நீ" → Palani 35 · Dandayudhapani and devotees today 25 · Moral 25 · End card 12.

## 2. Draw the scenes (scripts/art.py)
Everything is flat storybook SVG, rendered with `rsvg-convert` (Pango shapes Tamil correctly). Work in 1920×1080 coordinates and render at 2208×1242 (1.15×) so the camera can zoom in:
`rsvg-convert -w 2208 -h 1242 scene.svg -o scene.png`

Helpers in `art.py` (all return SVG strings; wrap a scene with `doc(body)`):
- Backgrounds: `sky([(offset,color),...])`, `stars()`, `cloud(x,y,s)`, `kailash(x,base,w,h)`, `ranges(base,peak_h,color,seed)`
- Characters (feet at `by`; `s` = scale; `flip=True` mirrors; `expr` = 'smile' | 'closed' | 'frown' | 'sad'):
  `shiva`, `parvati`, `murugan` (child with vel), `murugan_ascetic` (shaven head, loincloth, staff – Dandayudhapani), `narada` (veena, beard), `ganesha`, `mouse`, `peacock_flying(cx,cy,s,rider=...)`
  `hands=((lx,ly),(rx,ry))` moves the hands in local coordinates (shoulders at (±58,-335), head centre at (0,-410)); `front=`/`back=` add props in local coordinates.
- Props: `mango(x,y,s)` (glowing fruit), `vel`, `staff`, `trident`
- Text: `tamil_text(x,y,txt,size,fill,sw=outline)` – font is FreeSans (check `fc-list :lang=ta`; swap `TAMIL_FONT` if a nicer Tamil font such as Noto Sans Tamil or Mukta Malar is installed).
- Add new characters (Valli, Avvaiyar, Kannagi, Soorapadman…) in the same style: robe path, torso, arm strokes, head circle, `face()`, `crown()`, halo, and a distinct colour scheme. Keep figures respectful: halos, crowns, tilak/vibhuti, no comic disrespect.

For anything that moves, draw it in a separate transparent SVG layer (see `example_scenes.py`: background + peacock layer).

**Look before rendering:** open 2–3 of the busiest PNGs and check that characters aren't hidden behind other layers, Tamil text is shaped correctly, and nothing important sits in the bottom 200 px (the caption band).

## 3. Render (scripts/render.py)
```python
from render import render
render(name, bg_png, dur_sec, (zoom_start, zoom_end, (cx0,cy0), (cx1,cy1)),
       fg=None, fgmove=lambda t,dur:(dx,dy), caption='தமிழ் வாசகம்', fade_in=0.5, fade_out=0.5)
```
- Zoom 1.0 = the whole picture, 1.15 = the closest crop at native resolution. Use slow moves (e.g. 1.0→1.08) and vary the direction between scenes.
- `fgmove` returns the layer's offset in 1920-space pixels over time (glide and bob: `(-160+90*t, 14*sin(2.4*t))`).
- Writes `out/<name>.mp4`, one file per scene, all with identical encoder settings. Render the scenes in 2 parallel processes for speed.
- Join the scenes and add a silent audio track (editors and YouTube expect one):
```
printf "file 'out/s01.mp4'\nfile 'out/s02.mp4'\n..." > list.txt
ffmpeg -f concat -i list.txt -f lavfi -i anullsrc=r=48000:cl=stereo -c:v copy -c:a aac -shortest "Story name.mp4"
```
- Grab 2–3 frames with `ffmpeg -ss T -i video -frames:v 1 chk.jpg` and look at them.
- To change one scene later, re-render only that scene's file and concat again.

Run `python3 example_scenes.py && rsvg-convert ... && python3 example_render.py` from the scripts folder to see a working 10-second example (title card plus Murugan on his peacock).

## 4. Deliver
- The MP4 (send with SendUserFile).
- The narration script as a document: title, then for each scene `காட்சி N · mm:ss–mm:ss (duration) · caption`, followed by the Tamil narration. Add a line telling them they can stretch or shorten scenes in their editor if their reading pace differs.
- A zip of the scene PNGs.
- Offer: a 9:16 vertical cut for Shorts/Reels, a thumbnail, or the next story in the series.

Tools needed: python3 + Pillow, ffmpeg, rsvg-convert, a Tamil-capable font. On Ubuntu: `apt-get install -y librsvg2-bin fonts-noto-core` (gives rsvg-convert and Noto Sans Tamil).

## 5. Tamil narration voice (default; the owner can still record their own)
Online Tamil voices (Edge, Google) are blocked from the cloud container; use the offline AI4Bharat Tamil voice instead (speakers `female`, `male`).
- Setup and usage are in `tamil/tools/tamil_tts.py` (model zip from the AI4Bharat Indic-TTS GitHub release, `coqui-tts torch torchaudio torchcodec six` in a venv).
- Preferred voice (owner's pick): Piper Tamil "Rasa" male, `tamil/tools/piper_tamil.py` (model from Hugging Face tinisoft/piper-ta_IN-rasa_male-medium, length_scale 1.1). The AI4Bharat voice sounded buzzy to the owner.
- `tamil/gnanapazham/voice.py` is the worked example: one job per sentence, 0.7 s gaps, light EQ/compression and loudnorm (no echo), scene durations = voice + 1.0 s lead + 1.6 s tail written to `timing.json`, and one `narration.wav` mixed at the scene starts. `render_all.py` reads `timing.json`; `subs.py` writes a Tamil .srt.
- Rasa male is the default narrator now; send a short sample only when trying a new voice.

## 6. English narration in the same voice
`tamil/tools/english_same_voice.py`:
- MeloTTS English, Indian-accent speaker (`EN_INDIA`, MIT, Hugging Face myshell-ai/MeloTTS-English) speaks the English text.
- OpenVoice V2's tone-colour converter (MIT, myshell-ai/OpenVoiceV2) then turns that voice into the Rasa-male narrator, using a ~30 s Rasa-male Tamil reference clip.
- Same per-sentence jobs, gaps, EQ and timing flow as the Tamil `voice.py`.
- English pace is about 2.3–2.5 words per second.
