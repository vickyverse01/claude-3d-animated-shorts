---
name: claude-3d-animated-shorts
description: Make vertical (9:16) animated story Shorts with real 3D cartoon characters in three.js. Two looks - the storybook style (big expressive faces, robe/tube bodies, hats and hair, detailed bright sets, action FX, word-pop captions, dissolves) and the original RicksClips-style office look (deadpan heads, pear bodies, darker grade). Story-first explainer formula. Use when asked for a 3D animated short, a story Short, or to extend this engine.
---

# Claude 3D Animated Shorts

The workflow comes from mromidev/claude-animated-shorts (see `upstream-2d/SKILL-2d.md`): topic, then script, then voice, then shot plan, then stills, then renders. Everything here runs in **true 3D**. Characters are rigged models built by `engine/stickrig.js`, not billboards. The look and story formula follow the RicksClips YouTube channel.

## 0. Storybook style (default for new shorts, 2026-12-06)
Built from a frame-by-frame study of two reference Shorts (`references/STYLE-STUDY-2026-12.md`: numbers, story beats, camera, captions, sound). Demo: `engine/story.html` ("The Royal Taster", 14.6 s). Render it with `PAGE=story.html node engine/render.cjs out/story.mp4 1080 1920 30`. Use `story.html?lineup=1&mood=laugh` to review the cast.

| Piece | File | Use |
|---|---|---|
| Faces | `engine/toon/faces.js` | `F.set(c, mood, { look: [x, y] })`. Moods: neutral, smug, savor, happy, shock, scream, laugh, cry_laugh, angry, stern, worried, dazed, sleepy, wink, sad, hot. `F.flush(c, k)` turns the head red (spicy, angry, embarrassed). Options on the character: `moust`, `stubble`. |
| Bodies, hair, hats | `engine/stickrig.js` | `body: 'tube'` (slim shirt) or `'robe'` (long, hides thighs). `hair: 'bowl' \| 'bun' \| 'quiff' \| 'tuft'` with `hairCol`. New hats: `tophat`, `crown`, `scholar`, `helmet` (+`plume`), `chef`. Use `headR 0.34`, `headLift 0.62`, `headFwd 0.12` with these bodies. All of it is opt-in, so the old cast is unchanged. |
| Acting | `engine/toon/act.js` | `A.place(c, x, y, z, yaw, pitch)`, `base`, `sit(seatY)`, `laugh(t, { pound })`, `armsUp`, `cheeks`, `toMouth`, `point`, `kick`, `flail`, `lean`, `head`. Seek-safe: pose from scratch every frame. |
| FX | `engine/toon/fx.js` | `speedLines`, `motionLines`, `burst`, `puffs`, `steam`, `sweat`, `sparkle`, `pop('!')`, `flash`, `caption` (word pop at y 0.70), and `shake(t, t0, amp)` for the camera. Drawn in 2D over the GL frame and pure functions of time. |
| Set | `engine/toon/sets.js` | `greatHall(scene)`: a stone hall with columns, arches, windows, banners, rose window, a throne on a dais, curtains, candelabras, braziers, a feast table with food and benches, and a chandelier. All painted procedurally, nothing to download. `H.spots`, `H.table`, `H.update(t)`. |
| Ink pass | `engine/post.js` | `post.addInk({ px, thr, amt, far })`: depth-crease outlines so the world reads as illustrated. |
| Sound | `tools/sfx.py` | `python3 tools/sfx.py cues.json out.wav [dur]`: whoosh, thud, pop, sparkle, slide, sizzle, boing, ding, laugh walla, gasp, scream, plus a plucked music bed. Example: `engine/film/story-cues.json`. |
| Captions | `tools/captions.py` | Defaults are now the reference style: y 0.70, size 66, pop-in, soft shadow. `CAP_Y=0.56 CAP_SIZE=122 CAP_POP=0` gives the old look. |

**Rules from the study (use them on every short):**
- **Tempo:** about 3.3 words/s. Change the picture (a cut or a big move) every 1.2–3 s. Never leave silence: the music bed and SFX fill every gap. Put one SFX hit on each action.
- **Literal pictures:** every noun and verb in the line gets its own shot or insert. If the line says "face goes red", the face goes red.
- **Faces change with the words** about every 0.5–1 s (neutral → shock on the key word). Laughs are full-body: lean back, pound the table, tears.
- **Camera:** always moving. Use 0.25–0.35 s dissolves (`shot(t0, fn, { xf: 0.3 })`) for most changes and hard cuts (`xf: 0`) on punchlines and impacts. Rotate wide → medium → ECU → insert. Characters lean toward the lens. Do a shake plus flash on impacts.
- **Sets are full:** props in the foreground (goblets, food), people in the midground, a lit background (fire, windows). Grade it bright and saturated: exposure 1.15, sat 1.22, con 1.08, warm 0.08.
- **Ending:** cut mid-sentence on a turn ("Then the king tried it…") so the short loops.
- Our cast and sets are original. Learn the techniques; do not copy any channel's characters, art or stories.

## 1. Story (RicksClips formula)
Story-first explainers did 9–33 M views on the channel. Pure question-hook explainers got 0.1–0.3 M.
1. State an odd act as a fact in line 1. Show the consequence in the first 3 s.
2. Give context: why they were there.
3. A doubter mocks it with one funny quoted line.
4. The hero replies, short and stubborn.
5. Early evidence favours the doubters. Time ticks.
6. The disaster or turn hits the doubter.
7. The science in one line with a real number, then one everyday analogy.
8. Cut the last line mid-sentence ("… then…") so it loops back into line 1.

Target 35–45 s, about 4 words per second. Skits can be 10 s: setup, mistake, reaction.

## 2. Characters (`engine/stickrig.js`, options on `SR.build({...})`)
These values were approved line by line against reference frames.
- **Head:** `headCol '#ffffff'`, `flatHead: true` (flat fill, a soft cel shadow, no gloss), `headShape 'rround'` (round, slightly wide), `headR 0.3`. Every character uses the same head size. Differences come from hats and clothes.
- **Outline:** `inkPx 4.5` is measured in screen pixels on a 1000-px-tall frame, so it looks the same at any zoom. The colour is dark brown `#2a1612`, never pure black. Front details snap onto the body surface so they never float when seen side-on.
- **Face:** small black oval eyes under a heavy flat lid, set close together and high, just under the hat. The mouth is a tiny frown. No nose, no cheeks. All moods are drawn as canvas decals in `FACES`.
- **Body:** `roundBottom: true`, a pear that is wider at the bottom, `bodyW 0.82`. Clothes are flat colours (`flatCloth: true`) with `pattern: [kind, colour2]`. Kinds are stripes, hstripes, pinstripe, plaid, dots, zigzag and vest.
- **Outfits** (as `details`): `hoodie` (hood ring, kangaroo pocket that wraps the belly, drawstrings), `vest` pattern with `tie`, `vestBtn` and `hanky`, `polo` (collar, placket, logo, short sleeves), plus `buttons`, `belt`, `collar`, `tie`, `bow`.
- **Limbs:** `noodle: true` makes each arm and leg one smooth curved tube through the joints. Use `limbK 0.6` (thin), dark `#3a2418` arms, `#2b2230` legs, and `mitten: true` for white mittens with a thumb and outline. Shoes are small and dark.
- **Hats:** `cap` (`capBack` wears it backwards, brim hidden), `nonla` (rides high so the head never pokes through), `boonie`, `beret`, `pith`.

Review the cast on `viewer.html` before any render. You can orbit, zoom, change mood and pose, and send OK/fix notes.

## 3. Sets and look
- **Office or home** (`?viewer=1[&set=home]`): walls, floor, windows with sun shafts and a floor patch, a ceiling and lights. Furniture comes from Kenney and KayKit (CC0) through `put(kit, name, x, z, ry, {k, y})`. One scale per kit keeps proportions. Props use real PBR materials with no ink, so the world reads as lit 3D and only the people are flat.
- **Lighting** was measured against 12 reference Shorts (average luma about 112 of 255):
  - exposure 0.42, saturation 1.2, contrast 1.22, warm 0.07, vignette 0.55;
  - warm sun `#ffd29a` through the windows, cool blue hemisphere fill;
  - `RoomEnvironment` at 0.55, n8ao ambient occlusion.
  - Use `&light=bright` for the old bright look.
- **Outdoor rail world** (`world.js`): track, telegraph poles, a day or dusk sky, a train. `?chase=1` adds a desert recolour, mesas, saguaros, a steam train and galloping horses (test only).
- **Avoid:** riding, fighting, precise hand grips, or animals as leads. (Broad slapstick such as falls, launches and laughing fits now works with `toon/act.js` + `toon/fx.js`.) Keep it to 2–4 people in one place, around one object or phenomenon.
- **Horses** (`engine/horse.js`, 2026-12-01): a cartoon horse rig in the house style (toon + rim + ink hulls), so a horse can be a lead. `makeHorse({ SR, col, burns })` → `H.pose(t, { gait: 'walk'|'trot'|'gallop', phase, rear, buck, lie, neck, head, yaw, eye: 'calm'|'fear'|'soft'|'closed', ears, tail, saddle })`; `H.seat()` for a rider (see `ride()` in `western.js`), `H.chin()/forehead()` for ropes and nuzzles. Planar leg IK keeps hooves on the ground. `western.js` (The Cowboy and the Wild Horse) is the reference film: ranch, cabin, corral, plains, blizzard, cemetery.
- **Vertical frames are narrow:** at 9:16 a 40° vertical fov is only ~23° across. Hand-placed `look()` shots miss people standing a few metres apart; use `CAMK.frame` or the `two()` helper in `western.js`.

## 3b. Detail pass (every film, every frame) — `engine/detail.js`
Bare sets and plain characters read as cheap on a phone. Build every set and cast member with the detail kit (no downloads, all primitives + canvas textures):
```js
import { makeDetail } from './detail.js';
const D = makeDetail({ scene, renderer, SR });  D.hq({ key, post });          // 4096 shadows, 2048 faces, sharpen 0.35, grain 0.012
const R = D.room({ w: 7, d: 5.5, h: 3.2, wall: 'wallpaper', wallCol: '#4f6a5e', wainscot: '#5a3a24', floor: 'wood',
  windows: [{ x: 1.3, view: 'citynight', blinds: 0.4, light: 6 }], door: { x: -3.48, z: -0.6 }, lights: [[0.4, -0.6]] });
D.bookshelf(R.g, -2.5, R.back + 0.2); D.desk(R.g, 0.3, -1.2); D.plant(R.g, -1.6, R.back + 0.35, 1.2); D.clock(R.g, -1.3, 2.35, R.back + 0.03);
D.dressChar(hero, { hair: { style: 'side', col: '#2a1d16' }, lapels: true, pocket: 'pen', watch: true, cuffs: true, badge: 'DET. 47' });
```
- **Surfaces:** never a flat-colour wall, floor or road. Use `D.surf(kind, colour, repeatX, repeatY)`: wood, tiles, plaster, wallpaper, brick, concrete, asphalt, grass, carpet, metal, fabric. Each has grain, grime and bump.
- **Props** (parent, x, z, …): bookshelf, plant, frame, poster, clock, lamp (desk/floor, with a real light), ceilingLight, boxes, desk (with clutter), clutter, cabinet, bin, rug, curtain, blinds, radiator, extinguisher, board, coatRack, phone, outlet, window (lit view: citynight, day, trees). Outdoors: street, streetLamp, building (facade with lit windows, shop sign, awning), skyline, tree (round or pine), bush, grass, bench, hydrant, trashCan, car, powerLine. Atmosphere: `D.dust` (call `.update(t)` each frame) and `D.shaft` (light beams through windows).
- **Density rule:** every frame shows three depth layers (something near the camera at the edge, the cast in the middle, a dressed wall or street behind them), at least 6 readable props, at least one practical light (lamp, window, street lamp) and one textured surface. A blank wall behind a face is a reshoot.
- **Characters:** every speaking character gets a hairstyle (short, side, slick, bun, pony, long, curly, afro, bald), fabric texture (automatic), and two or three clothing details from: lapels, pocket ('pen' or a handkerchief), badge, buttons2, cuffs, watch, scarf. Extras get at least hair. Keep the faces in the house style: no nose, no cheeks.
- Use `D.batch()` to merge many small primitives into one draw call when you build your own clutter (that's how books and leaves stay cheap).
- `engine/detail-test.html?detail=0|1&cam=wide|two|hero|street` is the before/after reference scene.

## 4. Shots
### Camera distance (`engine/camera.js`), owner rule 2026-12-01: "camera goes too close to characters and other stuff"
Don't hand-place the camera near people. Frame them:
```js
import * as CAMK from './camera.js';
const A = CAMK.clear(scene, CAMK.frame(camera, [ray, sam], { size: 'full', dir: 0.4, height: 1.0, bounds: ROOM_BOX }), [ray, sam]);
const B = CAMK.clear(scene, CAMK.frame(camera, [ray, sam], { size: 'full', dir: 0.28, fov: 38, bounds: ROOM_BOX }), [ray, sam]);
CAMK.apply(camera, CAMK.move(t, t0, t1, A, B), 0.02, t);      // eased, speed-capped (0.35 m/s), slight handheld sway
```
- `size`: `wide` (cast plus lots of set), `full` (head to toe with room around them), `medium` (knees up). There's no close-up size on purpose. Use one only for a prop insert (a ticket, a watch face), and never on a face.
- Mix per film: about 50% `full`, 30% `wide`, 20% `medium`/inserts. Heads and feet are never cut off in `full`/`wide`.
- `bounds` (a `THREE.Box3` just inside the walls) keeps the camera in the set. When the room is too small, the lens widens (up to `maxFov` 68) instead of going through a wall.
- `clear()` cranes up or swings around when a lamp, pole or chair blocks the cast. It never pushes in to get past.
- `minDist` defaults to 2.4 m for full/wide and 1.6 m for medium (characters at scale ~0.8). Raise it for street establishing shots (8 m or more).

Write each shot as `shot(t0, (t) => { …pose people…; look(camPos, target, fov); })`.
- Every shot moves a little: push in, pan or rise.
- Use 2–3.5 s shots. Over-the-shoulder inserts carry screen content (canvas textures).
- Coworkers react with `face(c, 'wide')`, a head turn (`yawTo`) and "!" bubbles.
- People stand at standing desks: chairs are hidden in skits.
- Long pieces such as a tie lean with the belly.

### Director's shot plan (used in the skit)
Never keep one framing for long. Every shot gets a size, an angle and a motivated move:
1. **Establish:** crane down from a high corner, 24–28 mm. Show where everyone sits.
2. **Hero:** low angle, 38 mm, slow push-in, shallow DOF.
3. **OTS insert:** shoulder in the foreground, the screen sharp, the cursor creeping.
4. **ECU + snap-zoom** on the action (mitten clicks the mouse).
5. **Whip pan** between reactions: hold, a 0.28 s whip with a slight roll, hold.
6. **Dolly-zoom** (vertigo) with a dutch tilt on the "oh no". The camera pulls back while the fov narrows so the face stays the same size.

Set DOF per shot with `post.bokeh.uniforms.focus/aperture`. Check stills at the start, middle and end of each move.

## 5. Voice, captions, render
```bash
cd <work>; python3 tools/tts_free.py         # DEFAULT narrator (owner 2026-12-02): the voice cloned from the owner's reference voiceover (tools/voices/narrator-ref.npy, Kokoro, offline)
# VOICE=ref-clean (smoother blend) | PRESET=adam (old bold Adam) | PRESET=deep (am_onyx, dark EQ). Optional "say" per line = respelling for names.
# or: node tools/tts.mjs                     # ElevenLabs instead (ELEVENLABS_API_KEY)
python3 tools/fit.py --target 40 --max 1.0     # keep Adam at his calm natural pace (the chosen sound) + pause before the end line; if still over target, cut words
CAP_Y=0.8 python3 tools/captions.py          # word-by-word captions → cap/overlay.mov (move them off screen UI)
XQ="&viewer=1&skit=1" node engine/render.cjs out/video.mp4 1080 1920 30
ffmpeg -i out/video.mp4 -i cap/overlay.mov -i voice.wav … overlay + amix + loudnorm -14
```
`render.cjs out.mp4 W H fps t1 t2 …` writes stills only. Look at them before every full render.
Video defaults: CRF 16, preset medium, `-tune animation`. Save frames with `toDataURL('image/jpeg', 0.97)` or better.

**YouTube master (always the last step):**
```bash
bash tools/youtube.sh out/final.mp4 out/final-yt.mp4          # 1440x2560, CRF 17 (capped at 30 Mbps), lanczos + light unsharp, AAC 320k, faststart
RES=1080 bash tools/youtube.sh …   |   RES=2160 bash tools/youtube.sh …
```
Upload the `-yt.mp4`. YouTube streams 1440p and 4K uploads at a higher bitrate than 1080p, so the 1440 master looks clearly sharper on phones, even when the frames were rendered at 720p or 864p on a CPU-only machine.
The default narrator is the free Kokoro Adam voice (`tools/tts_free.py`). Piper "ryan-high" is the fallback inside `tools/tts.mjs` when no ElevenLabs key is set.

## 6. QA checklist
- [ ] Heads are the same size and the outline is visible at the farthest shot.
- [ ] Nothing floats: buttons, ties, pockets and hats seen from the side.
- [ ] No hat clips through a head. Mittens sit on the wrists.
- [ ] Frame luma is about 100–130. The heads are the brightest thing in frame.
- [ ] Captions never cover screen UI or faces.
- [ ] Every voice line has a matching action on screen.
- [ ] Every frame passes the detail density rule (§3b): three depth layers, at least 6 props, a practical light, textured surfaces.
- [ ] No shot frames a face closer than `medium`. Nothing blocks the cast. The camera never sits inside a wall or prop.
- [ ] Final file made with `tools/youtube.sh` (1440x2560 by default).
