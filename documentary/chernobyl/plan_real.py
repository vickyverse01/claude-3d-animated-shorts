# Shot plan for the Chernobyl documentary (owner, Dec 2026: realistic documentary, vibrant frames and rich colours, Adam narrator,
# maps for places, YouTube-monetization safe: only our own AI stills, Natural Earth maps and synthesized sound, no archive footage,
# no photoreal likeness of real named people: control rooms, hands, silhouettes and crews seen from behind).
#   shot = S(sentence_index, source, move, extras)   source = image name | 'map:<id>' | 'black'
ST = 'cinematic documentary still, photorealistic, vibrant rich saturated colours, dramatic lighting, high contrast, 35mm film, highly detailed'
OLD = 'Soviet Union 1986, vintage Kodachrome colour film photograph, vibrant rich colours, photorealistic, highly detailed'
NOW = 'present-day documentary drone photograph, vibrant rich colours, golden hour, photorealistic, highly detailed'
CR = ('Soviet nuclear power plant control room 1986, huge curved grey-green control panels covered with hundreds of analog dials, switches and '
      'small glowing indicator lamps, operators in white coats and white caps seen from behind')
NEG0 = 'text, letters, words, writing, watermark, logo, signature, cartoon, illustration, painting, anime, 3d render, deformed, extra limbs, extra fingers, blurry, low quality'
NEG_OLD = NEG0 + ', modern cars, smartphone, laptop, flat screen, LED, modern clothes'
NEG_FACE = NEG_OLD + ', close-up face, portrait'

I = {
 # cold open
 'ferris': (f'abandoned yellow Ferris wheel in an overgrown amusement park in the ghost town of Pripyat, rusty gondolas, golden autumn birch trees, dramatic orange and purple sunset sky, {NOW}', 11),
 'park': (f'abandoned amusement park dodgem ride, small rusty round fairground bumper cars with poles under an open pavilion roof, moss, fallen golden leaves, young birch trees growing between them, soft sunbeams, {NOW}', 121),
 'classroom': (f'abandoned Soviet school classroom, rows of old wooden desks, children\'s books and notebooks scattered on desks and floor, peeling turquoise paint, warm sunlight through broken windows, dust in the light beams, photorealistic, vibrant colours, highly detailed', 13),
 'arch_wide': (f'aerial view of a gigantic half-cylinder steel arch hangar, a long tunnel-shaped silver vault with a curved roof, standing over an old concrete industrial building, long grey power plant buildings beside it, a cooling pond, autumn forest, blue sky, {NOW}', 141),
 'arch_ground': (f'a gigantic curved silver steel arch shelter, a half-cylinder vault as tall as a 30 storey building, seen from the ground at sunset, tiny workers and a fence in front, autumn birch trees, orange sky, {NOW}', 142),
 'smoke_dawn': ('a shattered nuclear power plant reactor building at dawn, the roof blown open, white and grey smoke rising from inside, orange glow of fire, red and white striped chimney beside it, pink and blue sky, 1986, wide shot, ' + ST, 15),
 'plant_night': ('Soviet nuclear power plant at night 1986, a tall red and white striped ventilation chimney, long industrial reactor buildings lit by orange sodium lights, steam, deep blue starry sky, ' + ST, 16),
 # act 1
 'pripyat_build': (f'construction of a new Soviet town in the 1970s, tower cranes over white concrete apartment blocks under construction, many workers, trucks, pine forest and a river in the background, sunny day, {OLD}', 21),
 'pripyat_town': (f'Soviet model town of the 1980s, white high-rise apartment blocks, a wide boulevard with colourful flower beds, many young families with prams and children walking, sunny summer day, people seen from behind and mid-distance, {OLD}', 22),
 'beach': (f'crowded river beach in the summer of 1985 in Soviet Ukraine, many young people sunbathing, swimming and playing volleyball on golden sand, pine trees, blue river, bright sun, {OLD}', 23),
 'playground': (f'courtyard of Soviet apartment blocks in 1985, young parents with prams, children on colourful metal swings and a slide, trees, sunny afternoon, people seen from mid-distance, {OLD}', 24),
 'plant_aerial': (f'aerial view of a large Soviet nuclear power plant in 1986, a long row of white and grey concrete reactor buildings, two tall red and white striped ventilation chimneys, a big cooling pond, pine forest, sunny summer day, {OLD}', 31),
 'build56': (f'construction site of two new nuclear reactor units in 1986, giant tower cranes, concrete walls, steel scaffolding, many workers in hard hats, trucks, sunny, {OLD}', 32),
 'reactor_hall': ('inside the reactor hall of a Soviet RBMK nuclear reactor, a huge circular floor made of a grid of hundreds of square metal caps over the fuel channels, workers in white coats and caps, a big yellow overhead crane, bright industrial lighting, 1986, ' + ST, 33),
 'graphite': ('cutaway of a nuclear reactor core, stacked black graphite blocks pierced by vertical fuel channels, glowing blue Cherenkov light, pipes, dark, ' + ST, 34),
 'pumps': ('huge blue and green steam pipes and giant circulation pumps inside a Soviet nuclear power plant, workers in white coats, steam, bright industrial light, 1986, ' + ST, 35),
 'steam_glow': ('macro view of boiling water turning into steam bubbles inside a glowing metal channel, intense blue and orange light, dramatic, photorealistic, highly detailed', 36),
 'manual': ('a thick Soviet reactor operating manual binder lying open on a grey control desk next to a black rotary telephone and an ashtray, warm desk lamp light, 1986, ' + ST, 37),
 # act 2
 'pylons': ('high-voltage power lines and steel pylons stretching across fields toward a nuclear power plant with red and white striped chimneys, dramatic orange sunset sky, 1986, ' + ST, 41),
 'turbine': ('a giant turbine hall of a Soviet nuclear power plant 1986, a long row of huge green and yellow steam turbines, tiny workers in white coats walking, bright windows, ' + ST, 42),
 'diesel': ('a row of massive green diesel generators in an industrial hall, pipes and gauges, an engineer in overalls seen from behind, 1986, ' + ST, 43),
 'dispatch': ('Soviet electricity grid dispatch centre 1980s, a huge wall-sized grid mimic panel with coloured lines and glowing lamps, operators at desks with telephones seen from behind, ' + ST, 44),
 'clock': ('a round white Soviet wall clock with black hands on a green painted wall of an industrial control room at night, cables, warm lamp light, ' + ST, 45),
 'night_shift': ('night shift workers arriving at a Soviet nuclear power plant at night 1986, a yellow bus, orange sodium street lamps, steam, workers seen from behind walking to the gate, ' + ST, 46),
 'control_room': (f'{CR}, tense night atmosphere, warm and cyan light, wide shot, ' + ST, 51),
 'dial': ('close-up of an analog power meter dial with a needle on a grey-green Soviet control panel, glowing red indicator lamps around it, dramatic light, photorealistic, highly detailed', 52),
 'rods_panel': ('a large round panel of dozens of small dial indicators arranged in a circle on a Soviet control wall, each with a needle, glowing lamps, dramatic light, photorealistic, highly detailed', 53),
 'core_blue': ('cross-section of a nuclear reactor core with control rods pulled almost all the way out, glowing blue and violet light, dark, ' + ST, 54),
 'standing': (f'{CR}, a senior engineer in a white coat standing behind two seated operators and pointing at the panel, all seen from behind as dark silhouettes, tense, ' + ST, 55),
 # act 3
 'turbine_dark': ('a giant steam turbine in a dim turbine hall at night, a red warning lamp glowing, steam leaking, ominous, 1986, ' + ST, 61),
 'az5': ('close-up of a hand pressing a large square red emergency button on a grey Soviet control panel, glowing red light, dramatic shadows, photorealistic, highly detailed', 62),
 'rods_drop': ('cutaway of a nuclear reactor core, long control rods sliding down into glowing channels, a bright red and orange surge of light at the bottom of the core, dark, ' + ST, 63),
 'surge': ('a nuclear reactor core glowing intensely white and red, overheating, shockwave of light, sparks, dark, ' + ST, 64),
 'explosion': ('a massive explosion tearing apart the roof of a nuclear reactor building at night, giant fireball, burning debris and sparks flying into the sky, smoke, red and orange glow, 1986, ' + ST, 65),
 'wreck_aerial': ('aerial view of a destroyed nuclear reactor building at dawn 1986, collapsed concrete walls, the open core glowing, white smoke rising, burning black debris scattered on nearby roofs, red and white striped chimney, ' + ST, 66),
 'core_open': ('looking down into a destroyed open nuclear reactor at night, a glowing orange crater full of burning debris, smoke rising, ' + ST, 67),
 # act 4
 'fire_trucks': ('red Soviet fire trucks at night 1986 in front of a burning damaged power plant, firefighters with hoses seen from behind, flames, smoke, flashing blue lights, ' + ST, 71),
 'roof_fire': ('firefighters in heavy coats and helmets on the flat roof of a turbine hall at night, small fires burning, chunks of black graphite debris, a glowing smoking ruin behind them, seen from behind, 1986, ' + ST, 72),
 'graphite_roof': ('close-up of broken black graphite blocks lying on a roof, smoke, a fire hose on the ground, orange firelight, photorealistic, highly detailed', 73),
 'hospital': ('a Soviet hospital corridor in 1986, white iron beds, a nurse in a white uniform and cap seen from behind, dim green and warm light, quiet, ' + ST, 74),
 'plane': ('a Soviet passenger jet on a runway at dawn 1986, an ambulance bus beside it, medical staff, pink sky, ' + ST, 75),
 'wedding': (f'a joyful Soviet wedding in 1986 in a sunny town square, bride in a white dress and groom, guests with bunches of flowers and balloons, seen from mid-distance, {OLD}', 76),
 'kids': (f'children playing football in the courtyard of Soviet apartment blocks on a sunny spring day in 1986, green trees, seen from mid-distance, {OLD}', 77),
 'buses': (f'a long column of hundreds of yellow and white Soviet buses on a road beside white apartment blocks, residents with bags and suitcases boarding, spring 1986, {OLD}', 78),
 'empty_flat': ('an abandoned Soviet apartment, an open suitcase with clothes on the floor, a child\'s toy, a calendar on the wall, dusty sunbeams through a window, ' + ST, 79),
 'helicopters': ('Soviet military helicopters flying over a smoking destroyed nuclear reactor, dropping sacks of sand, dust clouds, dramatic sky, 1986, ' + ST, 81),
 'sandbags': ('soldiers loading sacks of sand onto a large military helicopter on a field, rotor blades, dust, 1986, seen from behind, ' + ST, 82),
 'miners': ('miners digging a narrow tunnel underground, helmet lamps, wooden supports, wet rock, sweat and dust, seen from behind, 1986, ' + ST, 83),
 'basement': ('three men in protective suits with flashlights wading waist-deep through a dark flooded concrete basement corridor full of pipes, seen from behind, eerie, ' + ST, 84),
 'liquidators': ('soldiers in improvised lead aprons, gas masks and helmets shovelling black debris on a roof next to a destroyed reactor building, smoke, seen from behind, 1986, ' + ST, 85),
 'crowd': ('hundreds of Soviet soldiers and workers in protective suits and gas masks lined up beside trucks near a nuclear plant, 1986, wide, ' + ST, 86),
 'sarcophagus': ('construction of a huge grey concrete and steel shelter over a destroyed nuclear reactor building, giant cranes, workers, autumn 1986, ' + ST, 87),
 # act 5
 'forsmark': ('a Scandinavian nuclear power plant on a rocky Baltic sea coast in the morning, red wooden houses, pine trees, workers walking to the entrance, spring 1986, ' + ST, 91),
 'alarm': ('a radiation monitoring gate at a power plant entrance with a flashing red alarm lamp, a worker in a blue overall standing in it seen from behind, 1986, ' + ST, 92),
 'tv': (f'a family seen from behind watching an old wooden television set in a cosy 1980s Soviet living room in the evening, colourful carpet on the wall, warm lamp light, the TV screen glowing, {OLD}', 93),
 'parade': (f'a May Day parade in a big Soviet city in 1986, huge crowds marching with red flags, red banners and spring flowers, children on shoulders, bright sunny day, {OLD}', 94),
 'village': (f'an abandoned wooden village house with blue painted window frames, overgrown garden, birch trees, autumn colours, Ukraine, {NOW}', 95),
 'red_forest': ('a dead pine forest with rust-red needles, eerie, the red trees under a grey sky, a nuclear plant chimney far in the distance, 1986, ' + ST, 96),
 'doctor': ('a doctor in a white coat examining a child at a clinic in the late 1980s, seen from mid-distance, warm light, medical equipment, ' + ST, 97),
 'candles': ('memorial candles and red carnations at the foot of a stone monument at dusk, warm candle light, photorealistic, highly detailed', 98),
 # epilogue
 'nsc_slide': (f'giant steel arch shelter sliding on rails over an old grey concrete sarcophagus of a nuclear reactor, cranes, aerial view, 2016, {NOW}', 101),
 'wolves': (f'a pack of grey wolves walking through a snowy birch forest in front of abandoned buildings, {NOW}', 102),
 'horses': (f'wild Przewalski horses grazing in tall grass in front of abandoned Soviet buildings, golden autumn light, {NOW}', 103),
 'trees_block': (f'trees growing through and around abandoned white Soviet apartment blocks, overgrown street, nature taking over, {NOW}', 105),
 'drone_night': ('a military drone silhouette flying over a huge steel arch shelter at night, dark blue sky, ominous, photorealistic, highly detailed', 106),
 'arch_hole': ('a damaged roof of a huge silver steel arch shelter with a burnt hole, smoke, firefighters on the roof, night, photorealistic, highly detailed', 107),
 'ferris_dusk': (f'rusty yellow Ferris wheel in an abandoned amusement park at dusk, purple and orange sky, first stars, autumn trees, {NOW}', 111),
}
NEG = {k: NEG_OLD for k in I}
for k in ('standing', 'roof_fire', 'liquidators', 'basement', 'doctor', 'hospital', 'tv', 'night_shift', 'miners'): NEG[k] = NEG_FACE
NEG['park'] = NEG0 + ', people, sedan, automobile, street cars, parking lot'
for k in ('ferris', 'arch_ground', 'arch_wide', 'village', 'wolves', 'horses', 'elk', 'trees_block', 'nsc_slide', 'ferris_dusk', 'classroom'): NEG[k] = NEG0 + ', people'

def S(i, src, mv='in', **kw): return dict(s=i, src=src, mv=mv, **kw)
PLAN = {
 's00': [S(0, 'black', 'in', card=('April 26, 1986', '1:23 a.m.'))],
 's01': [S(0, 'ferris', 'in'), S(0, 'arch_wide', 'R'), S(1, 'park', 'L'), S(2, 'classroom', 'in'), S(3, 'smoke_dawn', 'in'), S(3, 'core_open', 'out')],
 's02': [S(0, 'plant_night', 'in', title=('CHERNOBYL', 'The Night the Reactor Burst'))],
 's03': [S(0, 'pripyat_build', 'R'), S(0, 'map:pripyat', 'map', w=1.3), S(1, 'pripyat_town', 'in', lower=('PRIPYAT', 'Soviet Ukraine  ·  founded 1970')), S(1, 'beach', 'L'), S(2, 'playground', 'in')],
 's04': [S(0, 'map:plant', 'map', w=1.3), S(0, 'plant_aerial', 'in', lower=('CHERNOBYL NUCLEAR POWER PLANT', '3 km from Pripyat')), S(1, 'plant_aerial', 'det', c=(0.45, 0.5)), S(1, 'build56', 'R'), S(2, 'plant_night', 'out')],
 's05': [S(0, 'reactor_hall', 'in', lower=('THE RBMK REACTOR', 'Soviet design  ·  1,000 megawatts')), S(1, 'pumps', 'R'), S(1, 'graphite', 'in'), S(2, 'core_blue', 'out'),
         S(3, 'steam_glow', 'in'), S(4, 'manual', 'in')],
 's06': [S(0, 'plant_aerial', 'L', lower=('REACTOR 4', 'April 25, 1986')), S(0, 'reactor_hall', 'R'), S(1, 'pylons', 'R'), S(1, 'turbine', 'in'), S(1, 'diesel', 'L')],
 's07': [S(0, 'control_room', 'R', lower=('APRIL 25', 'afternoon')), S(1, 'dispatch', 'in'), S(2, 'clock', 'in'), S(2, 'night_shift', 'R')],
 's08': [S(0, 'control_room', 'in', lower=('00:28 A.M.', 'April 26, 1986')), S(0, 'dial', 'in'), S(1, 'core_blue', 'in'), S(2, 'rods_panel', 'in'), S(2, 'core_blue', 'det', c=(0.5, 0.35))],
 's09': [S(0, 'dial', 'det', c=(0.5, 0.5)), S(0, 'rods_panel', 'L'), S(1, 'manual', 'R'), S(2, 'standing', 'in'), S(2, 'control_room', 'L')],
 's10': [S(0, 'clock', 'in', lower=('1:23:04 A.M.', 'the test begins')), S(1, 'turbine_dark', 'in'), S(2, 'pumps', 'L'), S(3, 'steam_glow', 'in'), S(3, 'surge', 'out')],
 's11': [S(0, 'az5', 'in', lower=('1:23:40 A.M.', 'AZ-5 emergency shutdown')), S(1, 'rods_drop', 'dn')],
 's12': [S(0, 'rods_drop', 'in'), S(1, 'rods_drop', 'det', c=(0.5, 0.78)), S(2, 'surge', 'in')],
 's13': [S(0, 'explosion', 'in'), S(1, 'explosion', 'out'), S(2, 'wreck_aerial', 'in'), S(2, 'core_open', 'in')],
 's14': [S(0, 'black', 'in', card=('Valery Khodemchuk, pump operator.', 'His body was never found.'))],
 's15': [S(0, 'fire_trucks', 'in'), S(1, 'roof_fire', 'R', lower=('LT. VOLODYMYR PRAVIK  ·  LT. VIKTOR KIBENOK', 'fire crews on the turbine hall roof')), S(2, 'graphite_roof', 'in')],
 's16': [S(0, 'smoke_dawn', 'out'), S(1, 'roof_fire', 'det', c=(0.5, 0.6)), S(2, 'map:moscow', 'map'), S(3, 'hospital', 'in'), S(3, 'plane', 'R')],
 's17': [S(0, 'pripyat_town', 'L', lower=('PRIPYAT', 'Saturday, April 26')), S(1, 'kids', 'in'), S(2, 'wedding', 'R'), S(3, 'buses', 'in', lower=('APRIL 27, 2:00 P.M.', 'the evacuation')),
         S(4, 'buses', 'det', c=(0.5, 0.6)), S(5, 'empty_flat', 'in')],
 's18': [S(0, 'core_open', 'in'), S(1, 'helicopters', 'R'), S(1, 'sandbags', 'L'), S(2, 'miners', 'in'), S(3, 'basement', 'in')],
 's19': [S(0, 'crowd', 'R'), S(1, 'crowd', 'det', c=(0.5, 0.55)), S(2, 'liquidators', 'in'), S(3, 'sarcophagus', 'in', lower=('THE SARCOPHAGUS', 'completed November 1986'))],
 's20': [S(0, 'tv', 'out'), S(1, 'map:sweden', 'map', w=1.6), S(1, 'forsmark', 'in', lower=('FORSMARK, SWEDEN', 'April 28, 1986')), S(1, 'alarm', 'in'), S(2, 'map:sweden2', 'map')],
 's21': [S(0, 'tv', 'in'), S(1, 'parade', 'R', lower=('KYIV', 'May Day, 1986'))],
 's22': [S(0, 'map:fallout', 'map', w=1.6), S(1, 'map:zone', 'map', w=1.4), S(1, 'village', 'in'), S(2, 'red_forest', 'in', lower=('THE RED FOREST', 'near Reactor 4'))],
 's23': [S(0, 'doctor', 'in'), S(1, 'candles', 'in'), S(1, 'village', 'out')],
 's24': [S(0, 'nsc_slide', 'in', lower=('NEW SAFE CONFINEMENT', 'slid into place in 2016')), S(1, 'arch_ground', 'up'), S(2, 'arch_wide', 'out')],
 's25': [S(0, 'trees_block', 'in'), S(1, 'wolves', 'R'), S(1, 'horses', 'L'), S(2, 'drone_night', 'in'), S(3, 'map:war', 'map', w=1.6), S(3, 'arch_hole', 'in'), S(4, 'arch_ground', 'L')],
 's26': [S(0, 'smoke_dawn', 'in'), S(1, 'arch_ground', 'in'), S(2, 'ferris_dusk', 'in', title=('In memory of those who died,', 'and the liquidators who contained the disaster.'))],
 's27': [S(0, 'ferris_dusk', 'out', title=('Thanks for watching', 'Subscribe for more untold history'))],
}
