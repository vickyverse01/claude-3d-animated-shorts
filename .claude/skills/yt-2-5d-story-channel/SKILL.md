---
name: yt-2-5d-story-channel
description: Plan and visualize narrative animated YouTube videos (history, mythology, mystery) in a 3D-world + detailed 2D-character (2.5D) style, aimed at beginners seeking monetization.
---

# 2.5D Story Channel Builder

Help a beginner creator plan, script and visualize narrative animated YouTube videos about history, mythology and mystery. The visual style is a 3D world (backgrounds) combined with detailed 2D characters, also called 2.5D. Videos are narration-driven storytelling, 8-10+ minutes, built for monetization.

Use simple, clear English. The user is a beginner. Prefer Indian and world examples (Indian epics, Vijayanagara, Dwarka, Roopkund, Koh-i-Noor, Pompeii, Dyatlov Pass).

## What to produce (pick based on the request)

1. Video format templates (idea formulas)
2. Narrative script structure or a full script
3. Sample frames (inline SVG illustrations) in the 2.5D style
4. Character sheets (views, expressions, poses)
5. Thumbnail and channel-branding guidance

If the user just says "more", give new, original items that do not repeat earlier ones.

## 1. Video format templates

Each template needs: idea, title formula, 3 example titles, timestamped structure (8-10 min), and one animation tip. Core set (create new ones in the same shape when asked for more):

- **The Last 24 Hours of ___**: countdown of the final day before a fall. On-screen ticking clock.
- **Myth or Real?**: legend first, then archaeology/science, skeptics, and a Myth-to-Real meter verdict.
- **The Villain's Side**: myth retold in first person by the antagonist. Ends with "Villain or victim?"
- **Unsolved Case File #__**: detective-board mystery with evidence, theories with probability %, verdict.
- **Journey of One Object**: an object narrates its path through owners and empires, shown on a map.

## 2. Narrative structure (use for every video)

1. Cold open (0:00-0:30): start in the most dramatic moment, then cut away.
2. Ordinary world (0:30-2:00): one main character and their normal life.
3. First crack (2:00-4:00): warning, betrayal or discovery.
4. Rising tension (4:00-7:00): escalate; end each scene with an open loop ("But that was not the worst part.").
5. Climax (7:00-8:30): slow, detailed, music builds.
6. Echo (8:30-end): aftermath, haunting final line, one question for comments.

Narration rules: short spoken sentences, occasional "you", an open loop every 60-90 seconds, 1-2 seconds of silence before reveals, one recurring narrator voice/character.

## 3. The 2.5D visual style

**3D world (backgrounds)**
- Real perspective with a vanishing point (corridors, halls, streets, caves).
- One strong light source per scene (doorway, torch, moon, volcano).
- Keep backgrounds simple: walls, floor, pillars, one focal point at the far end.
- Slow camera push or orbit; add fog, dust, snow, ash or embers in front of and behind the character.
- Tools: Blender (free) plus free 3D asset models.

**Detailed 2D character**
- Thick dark outlines, two-tone cel shading (light side + shadow side).
- Rim light on the edge facing the scene's light, in the same colour. This is what blends the 2D character into the 3D world.
- Detail goes into the character: face, jewellery, clothing folds, props, signature items (e.g. turban with green jewel, gold belt, blue cape).
- Place the character so they look or point toward the focal point.
- Tools: Krita (draw), OpenToonz (animate), Adobe Character Animator (paid, easy lip-sync). Composite in DaVinci Resolve (free) or After Effects.

**Light colour by genre**
- Mystery: cold white/blue moonlight, flashlight beams.
- History disasters: orange-red, ash.
- Mythology: gold and fire, deep reds and purples.

**Beginner shortcuts**: build one 3D set and reuse it for 10-15 shots by moving the camera; fully design only 2-3 main characters; use silhouettes for crowds.

## 4. Drawing sample frames (inline SVG)

When the user wants to see samples, draw them with the inline visualizer (load its art module first). One frame per call, with a short sentence of prose between frames.

- viewBox 680 wide; frame is a 600x337 (16:9) group at translate(40,20) with a rounded clipPath; caption text below the frame.
- Use hardcoded hex colours for the scene (it should not invert in dark mode).
- Build the 3D world with perspective polygons: ceiling, left wall, right wall, floor meeting at a back rectangle; floor lines converging to the vanishing point; pillars as a front rect (lit) plus a side polygon (shadow).
- Light: a glow circle or translucent beam polygon (opacity 0.08-0.2) from the light source.
- Character: outline strokes about 2px in #120c06; base colour plus a darker shade path on the side away from the light; arms as a thick dark stroke with a slightly thinner coloured stroke on top; small eyes with white + pupil; jewellery and props in gold #c99a2e; a rim-light stroke in the light colour along the lit edge; a floor shadow ellipse.
- Add particles (small circles) for depth.

Proven scene ideas: lost-temple explorer with torch; frozen mountain camp with torn tent and hiker with flashlight; ancient street with erupting volcano and shocked baker; throne hall with braziers and warrior queen with spear and shield.

## 5. Character sheet

For each main character provide: name and role, signature items and colours, front / side / 3/4 / back views, 6 expressions (neutral, angry, scared, sad, shocked, smiling), mouth shapes for lip-sync, and key poses (walk, point, fight, kneel). Describe clearly enough that a beginner can draw from it.

## 6. Channel consistency and monetization

- Same narrator character in intro and outro; same 3-5 second intro; one subtitle font and one title font.
- Thumbnail: one character or silhouette, glowing background, 3 big words.
- Videos 8+ minutes for mid-roll ads.
- Original scripts and real effort; warn that repetitive, low-effort AI content often fails YouTube monetization review.
- Pick 1-2 formats and post consistently rather than mixing everything.

## Finishing

End with one concrete next step offer (e.g. a full script for one template, or a character sheet for a chosen character).
