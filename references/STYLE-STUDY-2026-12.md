# Style study: two reference Shorts (December 2026)

Two vertical story Shorts were studied frame by frame (1 fps contact sheets for the whole runtime, 5 fps for the hook and two action beats), plus a per-frame caption tracker and an audio envelope analysis. One is a painterly 2.5D period story (an ancient jar that detects earthquakes), the other a fully 3D-rendered Wild West explainer (why rails need gaps). This file keeps only what we learned. No frames, characters or art from them are in this repo, and our cast and sets are our own.

Narration was not transcribed by ear. The script below is read from the burned-in captions, so a few words between samples are missing. Voice timbre was not judged; pace and loudness were measured.

## 1. Numbers

| | Jar story | Rail story | Our target |
|---|---|---|---|
| Length | 64.8 s | 65.2 s | 45–65 s |
| Format | 1080×1920, 30 fps | 1080×1920, 30 fps | same |
| Caption changes | 2.67 / s | 2.59 / s | ~2.6 / s |
| Words per caption | 1, sometimes 2 ("a dragon's", "the world's") | same | 1–2 |
| Median caption hold | 0.38 s (p90 0.53 s) | 0.40 s (p90 0.57 s) | 0.35–0.55 s |
| Speech rate (est.) | ~3.3 words / s | ~3.2 words / s | 3.2–3.5 |
| Longest caption gap | 0.87 s | 1.0 s | under 1 s |
| Silences over 0.25 s | none | none | none: a music + SFX bed fills every gap |
| Loudness | −17 dB RMS, peaks −12 | −17 dB RMS | loudnorm −14 LUFS |
| New picture (shot or big move) | every 1.0–3.0 s | every 1.0–3.5 s | every 1.2–3 s |

## 2. Story structure (both follow the same skeleton)

1. **Cold open on the odd act, mid-sentence** (0–3 s). "He put a bronze ball in a dragon's mouth and told the emperor, if this ever [drops] out…" / "[Railroads leave] gaps every 39 [feet]…". The first frame already shows the strange object and the hero next to it. There is no title and no question hook.
2. **Mockery** (4–7 s). "The whole court [laughed]". The crowd laughs on screen, with tears, at once.
3. **What the thing is** (8–13 s). The camera orbits the object while the narration names each part ("eight dragons", "a ball", "a frog's [mouth]"). Every noun gets its own picture.
4. **Stakes** (14–17 s). The biggest army in the world, or the rich boss's race ("FIRST LINE IN GETS IT ALL!" banner). There is one big wide establishing shot of the world here.
5. **Early evidence favours the doubters** (18–26 s). The ball falls and nothing happens. Everyone laughs harder. The ruler gives a smug one-liner ("the world's most expensive toy").
6. **Hero is pushed out** (27–32 s). Thrown out of the city and dragging the device up a hill at sunset, alone. Or: the boss closes every gap, and the trains are silent and luxurious.
7. **The night / the turn** (33–45 s). A ball drops at night. He runs to the walls screaming and the guards mock him ("Hey guy, get…"). Or: summer comes, rails groan and push.
8. **Disaster lands on the doubters** (46–48 s). "The next morning" there is a pile of rubble. Or: rails touching, the track buckles sideways.
9. **Science in one breath, with a number** (49–60 s). Macro shots inside the mechanism (pendulum, rods pointing in eight directions, "the slightest" tremor). Or: the coin test in May, then July.
10. **Cut mid-sentence into the loop** (61–65 s). "…the Empire had [ever] seen… underneath" / "…right onto" ends on an explosion. The last word leads back into the first.

This is the same formula as SKILL.md §1, which confirms it. What the references add is **tempo**: each beat is 3–6 s, and something new appears on screen with every clause.

## 3. Camera language

- **Always moving.** No frame is locked off. Slow push-ins on faces, orbits around the hero object, a crane over crowds, a tracking dolly along rails. Frame-difference analysis shows motion in every shot, so a cut detector finds almost no hard cuts.
- **Transitions:** most changes are **short dissolves (~0.25–0.35 s)** or **match moves** (the camera keeps moving through the cut). There are a few hard cuts on punchlines and impacts. (Our engine used hard cuts only; it now supports both, see `story.js` `xf`.)
- **Shot sizes rotate:** wide (the world), medium two-shot (the reaction), ECU (the eyes or the object detail), insert (prop macro). The hero object gets a hero ECU in the first 2 s (the dragon head fills the frame at 0.8 s).
- **Characters perform to the lens.** A character leans its head toward the camera so the face fills a third of the frame ("a finger wide gap"). Faces often sit in the upper half with the captions under them.
- **Literal illustration.** "a finger" shows the finger-wide gap, "face goes purple" turns the head purple with steam puffs, "newspapers" shows a front page, "July" shows a calendar insert. The audience should never just hear a noun.
- **Lens:** wide (24–35 mm) for worlds with strong depth and a low horizon, long lens with shallow DOF for faces. The background stays recognisable, never mush.

## 4. Characters and acting

- Simple white round head, about 1.3–1.5× wider than a slim tube or robe body. Thin stick legs and arms. A thick dark outline on the head and none on the world.
- **Faces carry the story.** Big white eyes with a ring and a pupil, heavy brows, open mouths with teeth. The expression changes every 0.5–1 s in step with the words (deadpan → wide eyes on "bronze"). Laughing is squeezed eyes, a huge open mouth and tears, with the body bent back. Anger is a red/purple wipe up the head plus steam.
- Identity comes from **hats and hair**: imperial hat, bun with pin, bowler, flat cap, top hat, helmets.
- Bodies act broadly: falling off benches, leaning into the lens, pointing, pounding tables. Small things flash for emphasis (shine glints, "!" bursts, steam puffs, sweat drops, motion lines).

## 5. Look

- **Jar story:** painterly 2.5D. Detailed illustrated backgrounds (stone halls, banners, rose windows, red patterned carpets, candelabras, a castle gate street), bright and saturated, warm fire light against cool stone, a soft bloom. 3D props (the jar, gold dragons, frogs) are lit and detailed.
- **Rail story:** full 3D render, saturated desert reds and oranges against a deep blue sky, bright sunlight, AO, strong colour contrast, mild bloom on rails.
- Both are **brighter and more saturated** than our old "cinematic darker" office grade (luma about 110 there, 120–140 here).

## 6. Captions

- White, heavy sans (Inter Black or similar), thin-to-medium black outline plus a soft shadow.
- Small: cap height about 3% of frame height (about 55–60 px on 1920). They sit at **y ≈ 0.68–0.72**, under the faces and over the bodies or floor.
- 1–2 words at a time, holding until the next word. No karaoke colour, no emoji. A word appears with a tiny pop (scale 1.1 → 1.0 over 2–3 frames).
- Occasional on-screen signs carry big text (banner, newspaper), always as part of the world.

## 7. Sound

- Narration almost never stops (pauses under 0.25 s). It is a dry close mic at an even level.
- A continuous light music bed under it. Punctual SFX on actions (whoosh on camera moves, thud on falls, laugh walla, sparkle on glints): about one sharp transient every 0.4–0.6 s in the analysis.

## 8. What changed in the engine because of this

See SKILL.md "Storybook style". In short: `toon/faces.js` (big readable faces + head flush), opt-in tube/robe bodies plus hair and new hats in `stickrig.js`, `toon/fx.js` (motion lines, impact bursts, speed lines, steam puffs, sweat, sparkles, "!" pops, camera shake, flash, word-pop captions), `toon/sets.js` (a detailed procedural great hall), a painterly ink-edge pass in `post.js`, dissolves, and the `story.html` demo short.
