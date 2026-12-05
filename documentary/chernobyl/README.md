# Chernobyl: The Night the Reactor Burst (realistic documentary, ~8 min)

Built with the realistic documentary pipeline from `tamil/indus/` (owner's style, Dec 2026), adapted:
- `story.py` narration from the owner's Claude Doc script (one scene per script row; silent cards for the timestamp, the title and the memorial line).
- `plan_real.py` 67 photoreal stills (RealVisXL V4 Lightning) and the shot plan. No archive footage and no likeness of real named people.
- `maps.py` Europe version of the animated Natural Earth maps (Pripyat, plant, Moscow, plume to Sweden, fallout, 30 km zone, 2022). Needs GEO with ne_10m_land/lakes/rivers_lake_centerlines/admin_0_boundary_lines_land parquet files.
- `render_real.py` vibrant grade (more saturation and contrast than the muted Indus grade), black text cards.
- `sfx.py` original synthesized sound design mixed under the Adam narration.

Run from a work folder holding hf/realvis, hf/depth, geo/ and these scripts:
```
python3 gen_real.py jobs.json; python3 depth.py hf/depth real/*.jpg
VDIR=voice_adam python3 voice.py adam; VDIR=voice_adam python3 voice.py build; python3 sfx.py
GEO=geo REAL=real python3 render_real_all.py; python3 render_real_all.py join
VDIR=voice_adam python3 subs.py chernobyl.srt; python3 thumb_real.py real thumb.jpg
```
