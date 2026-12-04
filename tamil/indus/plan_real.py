# Shot plan for the realistic documentary version (owner, Dec 2026: realistic documentary, Adam narrator, maps for places).
# IMAGES: photoreal stills made by gen_real.py (RealVisXL V4 Lightning). PLAN: per scene, shots that start on a narration sentence.
#   shot = (sentence_index, source, move, extras)   source = image name | 'map:<id>' (maps.py)
#   moves: in / out / L / R / up / dn / det (det needs c=(x, y), the point to frame, 0..1 of the image)
#   extras: lower=(title, sub) lower-third at shot start; c=..; z=..; par=..
ST = 'cinematic historical documentary still, photorealistic, natural light, 35mm film, highly detailed'
ANC = 'ancient Indus Valley civilization, 2500 BCE'
PPL = 'people in plain undyed cotton cloth, men in simple wrapped cloth and shawls, women with many bangles and bead necklaces'
MOD = 'present-day documentary photograph, photorealistic, natural light, highly detailed'
TXT_NEG = 'cartoon, illustration, painting, anime, 3d render, modern buildings, cars, plastic, watermark, logo, deformed, extra limbs, blurry'

I = {
 # s01 (a_city, b_street, c_drain are the approved sample stills)
 'a_city': ('aerial documentary photo of ancient Mohenjo-daro 2500 BCE, a planned city of flat-roofed baked brick houses on a grid of straight streets, brick citadel mound, Indus river, morning haze, golden light, realistic', 11),
 'b_street': ('cinematic documentary photo, ancient Indus Valley city street 2500 BCE, flat-roofed two-storey baked brick houses, simple wooden doors, dirt street, people in plain cotton cloth walking, woman carrying clay pot, dust, golden hour, realistic, 35mm film', 7),
 'c_drain': ('close-up documentary photo of an ancient covered brick drain running along a narrow street of the Indus Valley civilization, water flowing under brick covers, baked brick walls, warm sunlight, realistic, shallow depth of field', 5),
 's01_dusk': (f'abandoned empty street of an {ANC} city at dusk, crumbling flat-roofed baked brick houses, drifting sand, long shadows, melancholy, {ST}', 21),
 's01_sand': ('macro photograph of a small square carved soapstone seal with an animal carving, half buried in fine desert sand, wind ripples, low golden sun, shallow depth of field, photorealistic', 34),
 's01_mound': ('wide landscape of a low eroded earthen mound in a flat dusty plain at sunset, broken ancient baked brick walls half buried in the soil, a lone acacia tree, cinematic documentary photo, photorealistic', 33),
 # s02
 's02_river': (f'wide shot of the Indus river at sunrise, a great ancient city of baked brick on its bank, wooden boats with square sails on the water, mist, {ANC}, epic, {ST}', 31),
 # s03 1850s railway
 's03_train': ('1850s steam locomotive on a new railway embankment crossing a flat dry plain in Punjab, British colonial era, smoke, sepia toned vintage photograph, photorealistic', 41),
 's03_works': ('1850s British railway construction in Punjab, Indian labourers laying wooden sleepers and iron rails, a British engineer in a pith helmet supervising, dusty plain, sepia vintage photograph, photorealistic', 42),
 's03_dig': ('1850s labourers digging ancient baked bricks out of a large earthen mound near a village, baskets of bricks, ox carts, dust, sepia vintage photograph, photorealistic', 43),
 's03_stack': ('huge stacks of ancient reddish baked bricks piled beside a railway line under construction, 1850s, ox carts, workers, sepia vintage photograph, photorealistic', 44),
 # s04 1920s
 's04_arch': ('1920s archaeological excavation, archaeologists in pith helmets and local workers with baskets uncovering ancient baked brick walls in a deep trench, sepia vintage photograph, photorealistic', 51),
 's04_tools': ('vintage 1920s archaeologist field notebook with pencil sketches, a small trowel and a soft brush lying on an excavated ancient brick wall, dust, warm light, sepia tone, photorealistic', 56),
 's04_mound': ('1920s view of a large desert mound with a ruined round brick Buddhist stupa on top, excavation trenches at its base, workers, Sindh, sepia vintage photograph, photorealistic', 53),
 's04_reveal': ('high angle view of a newly excavated ancient city, long straight brick streets and house foundations exposed in the earth, 1920s excavation, workers, dust, vintage photograph, photorealistic', 54),
 's04_giza': ('the pyramids of Giza in ancient Egypt during construction era, desert, golden light, cinematic documentary, photorealistic', 55),
 # s05 extent
 's05_ziggurat': ('ancient Mesopotamian city with a great mud brick ziggurat temple, river Euphrates, palm trees, 2500 BCE, golden light, cinematic historical documentary still, photorealistic', 61),
 's05_village': (f'aerial view of a small {ANC} town of baked brick beside a river, fields of wheat and barley, cattle, morning mist, {ST}', 62),
 's05_valley': ('ancient settlement in a high mountain river valley in Afghanistan, mud brick houses, snowy peaks, wide shot, cinematic historical documentary still, photorealistic', 63),
 's05_epic': (f'epic panoramic view of a vast ancient Indus city at sunset, thousands of flat-roofed brick houses, citadel on a mound, river, {ANC}, {ST}', 64),
 # s06 city life
 's06_gate': (f'people walking into an {ANC} city through a brick gateway in the morning, ox cart, dust in the sunlight, {PPL}, seen from behind, {ST}', 71),
 's06_street': (f'long straight wide main street of an {ANC} city, perfectly aligned flat-roofed brick houses on both sides, vanishing point perspective, few people, {ST}', 72),
 's06_grid': (f'top-down aerial view of an {ANC} city, streets crossing at right angles forming a perfect grid of brick house blocks, {ST}', 73),
 's06_court': (f'inner courtyard of a two-storey baked brick house in an {ANC} city, a brick well, clay pots, a family doing chores, wooden stairs to the upper floor, {ST}', 74),
 's06_houses': (f'row of two-storey flat-roofed baked brick houses with small windows and wooden doors in an {ANC} city, a woman sweeping, warm sunlight, {ST}', 75),
 # s07 standard bricks and weights
 's07_kiln': (f'a low domed ancient clay brick kiln with fire glowing in its opening, neat stacks of reddish baked bricks around it, thin smoke, workers in cotton wraps, {ANC}, golden light, {ST}', 85),
 's07_mould': (f'workers shaping mud bricks in wooden moulds, long rows of identical bricks drying in the sun, {ANC}, {ST}', 82),
 's07_weights': ('a row of small cube-shaped polished chert stone weights from tiny to large, beside a simple wooden balance beam with two hanging clay pans, on woven cloth, ancient Indus Valley, close-up, warm light, photorealistic', 86),
 's07_market': (f'merchant weighing goods with a balance scale and stone weights at an ancient market stall, sacks of grain, {ANC}, {ST}', 84),
 # s08 plumbing
 's08_bath': (f'small bathing room inside an ancient brick house, a sloping brick floor with a drain hole leading out through the wall, a clay water jar, {ANC}, soft window light, {ST}', 91),
 's08_cover': (f'an ancient worker in a simple white cotton wrap, bare chest, lifting a flat brick cover from a street drain to clean it, narrow brick street, {ANC}, {ST}', 94),
 's08_ruin': (f'ruins of ancient brick drains along an excavated street at Mohenjo-daro today, {MOD}', 93),
 # s09 Great Bath
 's09_bath': (f'the Great Bath of Mohenjo-daro reconstructed, a large rectangular brick pool filled with water, wide brick steps at both ends, surrounded by a brick colonnade, people in white cloth, morning light, {ANC}, {ST}', 101),
 's09_steps': (f'close-up of wide baked brick steps leading down into still water of an ancient pool, reflections, soft light, {ANC}, {ST}', 102),
 's09_ruin': (f'ruins of the Great Bath at Mohenjo-daro today, an empty rectangular brick pool with steps, blue sky, {MOD}', 103),
 's09_priest': (f'a man in a white cotton robe standing at the edge of an ancient brick bathing pool at dawn, seen from behind, ritual, mist, {ANC}, {ST}', 104),
 's09_ghat': ('pilgrims taking a ritual bath in a river at sunrise in India, stone steps, brass pots, mist, present-day documentary photograph, photorealistic', 105),
 # s10 crafts
 's10_potter': (f'an ancient potter in a simple white cotton wrap, bare shoulders, shaping a red clay pot on a wheel, painted black patterns on finished pots nearby, {ANC}, warm light, {ST}', 116),
 's10_beads': ('close-up of shining red carnelian beads, long barrel shaped, scattered on a dark cloth with a small bow drill, ancient Indus Valley craft, macro, photorealistic', 112),
 's10_tools': ('ancient shell bangles, copper knives and bronze tools laid out on a wooden workbench, Indus Valley craft workshop, warm light, close-up, photorealistic', 113),
 's10_cotton': (f'a woman spinning cotton thread by hand with a drop spindle beside baskets of raw white cotton, {ANC}, soft light, {ST}', 114),
 's10_toys': ('ancient terracotta toys on a mud brick floor, a small clay toy cart with wheels and clay animal figurines, a bull, Indus Valley, warm light, close-up, photorealistic', 115),
 # s11 trade
 's11_ship': ('ancient Bronze Age wooden cargo boat with a single square cloth sail and a long steering oar, plank hull, clay jars on deck, sailing along a barren desert coast, 2500 BCE, golden light, cinematic historical documentary still, photorealistic', 126),
 's11_port': (f'ancient harbour, workers loading clay jars and bales of cotton onto wooden ships, {ANC}, morning light, {ST}', 122),
 's11_ur': ('ancient Mesopotamian city of Ur with a ziggurat, river boats unloading at the quay, 2300 BCE, golden light, cinematic historical documentary still, photorealistic', 123),
 's11_tablet': ('close-up of an ancient clay tablet covered in cuneiform writing, museum lighting, dark background, photorealistic', 124),
 's11_goods': ('precious ancient trade goods on a quay, red carnelian beads, elephant ivory tusks, stacks of timber logs, clay jars, golden light, photorealistic', 125),
 # s12 Dholavira
 's12_city': ('ancient stone and brick city of Dholavira on a low island in a flat white salt desert, Rann of Kutch, 2500 BCE, harsh sun, wide, cinematic historical documentary still, photorealistic', 131),
 's12_res': ('huge ancient stone-cut water reservoir with steps going down to water, dry desert surroundings, Dholavira, 2500 BCE, cinematic historical documentary still, photorealistic', 132),
 's12_chan': ('ancient stone water channel carrying rainwater into a city reservoir, arid land, Dholavira, cinematic historical documentary still, photorealistic', 133),
 's12_rain': ('dark monsoon rain clouds gathering over a dry arid desert plain, first rain, dramatic sky, photorealistic', 134),
 # s13 Lothal
 's13_dock': (f'ancient Lothal dockyard, a large rectangular brick basin filled with water connected to a river channel, wooden boats moored, warehouses, {ANC}, {ST}', 141),
 's13_unload': (f'workers unloading sacks and clay jars from wooden boats onto a brick wharf, {ANC}, {ST}', 142),
 's13_ruin': (f'ruins of the ancient Lothal dockyard in Gujarat today, a large empty rectangular brick basin, {MOD}', 143),
 's13_delta': ('a wide river mouth meeting the sea at sunset, mudflats, a lone ancient sailing boat, Gujarat coast, cinematic documentary, photorealistic', 144),
 # s14 seals
 's14_carve': (f'an ancient craftsman carving a small square stone seal with a copper tool, close-up of hands, oil lamp light, {ANC}, {ST}', 151),
 's14_unicorn': ('macro museum photograph of a small square Indus Valley steatite seal, carved in relief a bull-like animal in profile with one single long curved horn pointing forward, a small stand below its head, a row of simple pictographic signs above, dark background, photorealistic', 160),
 's14_many': ('several ancient square steatite seals from the Indus Valley arranged on dark velvet, carved bull, elephant, tiger and rhinoceros, rows of pictographic symbols, museum lighting, photorealistic', 153),
 's14_sealing': (f'a clay sealing stamped with an animal seal pressed onto a tied bundle of trade goods, {ANC}, close-up, warm light, photorealistic', 154),
 # s15-16 script and language
 's15_drawer': ('a museum storage drawer full of small square ancient stone seals with carved animals and symbols, labels, soft light, photorealistic', 161),
 's15_desk': ('a scholar desk at night covered with notebooks of hand-drawn ancient symbols, photographs of seals, magnifying glass, oil lamp, vintage, photorealistic', 162),
 's15_stone': ('a large dark engraved stone slab with three bands of ancient writing displayed in a dim museum, spotlight, photorealistic', 163),
 's15_glass': ('a magnifying glass over a tiny ancient carved stone seal with pictographic symbols, close-up, dramatic light, photorealistic', 164),
 's16_scholar': ('an elderly scholar in a 1970s study surrounded by books and photographs of ancient seals, studying with a magnifying glass, warm lamp light, photorealistic', 171),
 's16_debate': ('two scholars debating over a table covered with ancient seal impressions and papers, 1970s, warm light, photorealistic', 172),
 's16_tamil': ('a long corridor of an ancient granite South Indian temple with finely carved stone pillars, warm sunlight and shadows, photorealistic', 175),
 's16_palm': ('old Tamil palm leaf manuscripts tied with string on a wooden table, close-up, warm light, photorealistic', 174),
 # s17 rulers
 's17_plain': (f'an {ANC} city seen from a hill, uniform flat-roofed brick houses, no palace, no temple, a simple citadel mound, {ST}', 181),
 's17_palace': ('a grand ancient Mesopotamian palace with a giant stone statue of a king, winged bull guardians, courtiers, cinematic historical documentary still, photorealistic', 182),
 's17_council': (f'a council of elders sitting in a circle in a brick courtyard discussing, seen from behind, {ANC}, {ST}', 183),
 's17_priest': (f'an ancient priest in a patterned robe with a headband, standing in a brick hall, solemn, {ANC}, {ST}', 184),
 's17_merchant': (f'a rich ancient merchant with bales of goods and clay jars, counting beads, {ANC}, {ST}', 185),
 # s18 art
 's18_hall': ('a dim museum gallery with small ancient artefacts in lit glass display cases, quiet, photorealistic', 191),
 's18_priest': ('ancient stone bust of a bearded man with half-closed eyes, a headband and a robe carved with a trefoil pattern over one shoulder, Indus Valley sculpture, museum display, dark background, spotlight, photorealistic', 192),
 's18_trefoil': ('close-up of an ancient stone carving of a robe decorated with a trefoil pattern of three-lobed shapes, museum lighting, macro, photorealistic', 193),
 's18_bronze': ('a tiny ancient bronze statuette in a museum glass case, slender figure standing confidently with one hand on the hip, the left arm covered with many bangles, spotlight, dark background, photorealistic', 194),
 's18_bangles': ('close-up of an ancient corroded bronze arm covered from shoulder to wrist with many bangles, museum lighting, dark background, macro, photorealistic', 195),
 # s19-21 decline
 's19_empty': (f'a half-empty ancient Indus city at dusk, dust storm, few people, abandoned houses, {ST}', 201),
 's19_litter': (f'a neglected ancient brick street with broken pots, rubbish and fallen bricks, dust, {ANC}, {ST}', 202),
 's19_reuse': (f'a crude ancient wall built from mismatched broken old bricks, poor repairs, {ANC}, {ST}', 203),
 's19_leave': (f'families leaving an ancient city with bullock carts and bundles on a dusty road toward the east, seen from behind, sunrise, {ST}', 204),
 's19_village': (f'a small ancient farming village of mud huts beside green fields, {ST}', 205),
 's20_riders': ('silhouettes of ancient horse riders on a ridge at dusk, ominous dark sky, dust, cinematic historical documentary still, photorealistic', 211),
 's20_quiet': (f'quiet ruins of low excavated baked brick walls and house foundations of an ancient Indus city, flat land, no arches, no columns, soft morning light, birds, {ST}', 216),
 's20_dry': ('weak scattered clouds over a parched dry field with cracked earth, hot hazy sky, drought, photorealistic', 213),
 's20_braid': ('aerial view of a wide braided river with shifting sandy channels across a flat plain, photorealistic', 214),
 's20_bed': ('a long dried-up ancient riverbed of cracked earth winding through a desert, an old wooden boat stranded in the sand, sunset, photorealistic', 215),
 's21_wither': (f'withered dry barley field, a worried farmer kneeling and holding dry soil, seen from behind, {ANC}, {ST}', 221),
 's21_granary': (f'an empty ancient brick granary with a few scattered grains, dusty light beams, {ANC}, {ST}', 222),
 's21_farm': ('a small ancient Indian farming village of mud huts with thatched roofs beside green barley fields and a river, flat dry plain, people working in the fields, 1800 BCE, cinematic historical documentary still, photorealistic', 225),
 's21_dawn': ('sunrise over green barley fields in the flat plains of north India, a family in simple cotton cloth walking along a dirt path toward a few mud huts, 1800 BCE, cinematic historical documentary still, photorealistic', 226),
 # s22 traces
 's22_cart': ('a bullock cart with solid wooden wheels on a dirt road in an Indian village, farmer, golden light, present-day documentary photograph, photorealistic', 231),
 's22_bangles': ('close-up of a woman wrist with many colourful bangles at an Indian market, present-day documentary photograph, photorealistic', 232),
 's22_pipal': ('heart-shaped leaves of a sacred pipal tree backlit by the sun, close-up, photorealistic', 233),
 's22_pot': ('ancient red clay pot painted with black pipal leaf motifs, Indus Valley pottery, museum lighting, photorealistic', 234),
 # s23 today
 's23_ruins': (f'Mohenjo-daro ruins today, excavated brick walls and streets, the ruined brick stupa on the mound, blue sky, a few tourists, {MOD}', 241),
 's23_walk': (f'tourists walking along an excavated ancient brick street at Mohenjo-daro, {MOD}', 242),
 's23_dhol': (f'Dholavira archaeological site in Gujarat today, excavated stone walls and reservoirs, {MOD}', 243),
 's23_dig': (f'archaeologists excavating an ancient Harappan site in Haryana today, trenches, brushes, measuring grid, {MOD}', 244),
 # s24-25
 's24_lamp': ('an ancient square stone seal with carved symbols glowing in warm oil lamp light in darkness, mysterious, macro, photorealistic', 251),
 's25_sunset': ('silhouette of low ancient baked brick walls and a ruined round brick stupa on a mound against a huge orange sunset sky, flat desert plain, birds, cinematic, photorealistic', 262),
}
SHIP_NEG = 'cartoon, illustration, painting, galleon, multiple masts, european ship, pirate ship, flags, modern boat, text, watermark, deformed, blurry'
OLD_NEG = 'cartoon, illustration, painting, anime, 3d render, modern buildings, modern clothes, t-shirt, shirt, pyramid, glasses, metal railing, glass windows, cars, plastic, text, watermark, logo, deformed, extra limbs, blurry'
NEG = {'s11_ship': SHIP_NEG, 's20_quiet': OLD_NEG.replace('pyramid', 'arches, columns, roman ruins'), 's21_farm': OLD_NEG + ', european village, cottage, hills', 's21_dawn': OLD_NEG + ', european village, cottage, hills', 's25_sunset': OLD_NEG + ', stonehenge', 's08_cover': OLD_NEG, 's10_potter': OLD_NEG, 's07_kiln': OLD_NEG, 's04_tools': TXT_NEG.replace('blurry', 'ballpoint pen, plastic, blurry')}
NEG.update({k: TXT_NEG for k in ('s11_tablet', 's14_unicorn', 's14_many', 's15_drawer', 's15_desk', 's15_stone', 's15_glass', 's16_palm', 's24_lamp', 's01_sand')})

def S(i, src, mv='in', **kw): return dict(s=i, src=src, mv=mv, **kw)
PLAN = {
 's01': [S(0, 'a_city', 'in'), S(0, 'b_street', 'R'), S(0, 'c_drain', 'out'), S(1, 'a_city', 'det', c=(0.42, 0.52)), S(1, 's05_epic', 'L'),
         S(2, 's11_ship', 'R'), S(2, 's14_unicorn', 'in'), S(3, 's01_dusk', 'in'), S(4, 's01_sand', 'out'), S(5, 's01_mound', 'in'), S(6, 's25_sunset', 'out')],
 's02': [S(0, 's02_river', 'in', title=('THE INDUS VALLEY', 'The civilization that disappeared'))],
 's03': [S(0, 's03_train', 'R'), S(1, 's03_works', 'in'), S(1, 's03_stack', 'L'), S(2, 'map:harappa', 'map'), S(3, 's03_dig', 'in', lower=('HARAPPA', 'Punjab  ·  1850s')),
         S(4, 's01_mound', 'R'), S(4, 's03_train', 'out')],
 's04': [S(0, 's04_arch', 'in'), S(0, 's04_tools', 'out'), S(1, 'map:mohenjo', 'map', w=1.6), S(1, 's04_mound', 'in', lower=('MOHENJO-DARO', 'Sindh  ·  "the mound of the dead"')),
         S(2, 's04_reveal', 'R'), S(2, 's04_reveal', 'det', c=(0.55, 0.6)), S(2, 's04_giza', 'in')],
 's05': [S(0, 's05_village', 'in'), S(1, 'map:extent', 'map', w=2.2), S(1, 's05_valley', 'R'), S(2, 'map:compare', 'map'), S(3, 's05_epic', 'in')],
 's06': [S(0, 'b_street', 'in', z=(1.15, 1.3)), S(1, 's06_gate', 'in'), S(2, 's06_street', 'in'), S(2, 's06_grid', 'out'), S(3, 's06_houses', 'R'), S(3, 's06_court', 'in')],
 's07': [S(0, 's07_kiln', 'in'), S(1, 's07_mould', 'R'), S(1, 's07_mould', 'det', c=(0.45, 0.65)), S(2, 's07_weights', 'L'), S(2, 's07_market', 'in'), S(3, 'map:same', 'map')],
 's08': [S(0, 'c_drain', 'in'), S(1, 's08_bath', 'in'), S(2, 's08_cover', 'R'), S(2, 'c_drain', 'L'), S(3, 's08_ruin', 'out')],
 's09': [S(0, 's09_bath', 'in'), S(1, 's09_steps', 'dn'), S(1, 's09_bath', 'det', c=(0.5, 0.6)),
         S(2, 's09_ruin', 'R'), S(3, 's09_priest', 'in'), S(3, 's09_ghat', 'L')],
 's10': [S(0, 's10_potter', 'in'), S(1, 's10_beads', 'R'), S(1, 's10_tools', 'L'), S(2, 's10_cotton', 'in'), S(3, 's10_toys', 'in'), S(3, 's10_toys', 'det', c=(0.4, 0.6))],
 's11': [S(0, 's11_port', 'R'), S(1, 'map:trade', 'map'), S(2, 's11_tablet', 'in', lower=('MELUHHA', 'in Mesopotamian writings')), S(2, 's11_goods', 'R'), S(2, 's11_ship', 'L'), S(3, 's11_ur', 'in')],
 's12': [S(0, 'map:dholavira', 'map', w=1.4), S(0, 's12_city', 'in', lower=('DHOLAVIRA', 'Gujarat, India')), S(1, 's12_res', 'dn'), S(1, 's12_chan', 'R'), S(2, 's12_rain', 'in')],
 's13': [S(0, 'map:lothal', 'map', w=1.4), S(0, 's13_dock', 'in', lower=('LOTHAL', 'Gujarat, India')), S(1, 's13_unload', 'R'), S(2, 's13_ruin', 'L'), S(3, 's13_delta', 'in')],
 's14': [S(0, 's14_carve', 'in'), S(0, 's14_sealing', 'out'), S(1, 's14_many', 'R'), S(1, 's14_unicorn', 'in'), S(2, 's14_unicorn', 'det', c=(0.5, 0.32))],
 's15': [S(0, 's15_glass', 'in'), S(1, 's15_drawer', 'R'), S(1, 's15_desk', 'in'), S(2, 's14_many', 'L'), S(2, 's15_stone', 'in'), S(3, 's15_desk', 'out')],
 's16': [S(0, 's15_glass', 'out'), S(1, 's16_scholar', 'in'), S(2, 'map:dravidian', 'map', w=1.6), S(2, 's16_tamil', 'R'), S(3, 's16_debate', 'in'), S(4, 's14_unicorn', 'out', off=1.5)],
 's17': [S(0, 's17_plain', 'in'), S(1, 's04_giza', 'R'), S(2, 's17_palace', 'in'), S(3, 's17_plain', 'L'), S(3, 's06_houses', 'in'), S(4, 's17_council', 'in'), S(5, 's17_priest', 'in'), S(5, 's17_merchant', 'R'), S(6, 's17_plain', 'out')],
 's18': [S(0, 's18_hall', 'in'), S(1, 's18_priest', 'in', lower=('THE "PRIEST-KING"', 'Mohenjo-daro  ·  c. 2000 BCE')), S(1, 's18_trefoil', 'R'), S(2, 's18_priest', 'det', c=(0.5, 0.4)),
         S(3, 's18_hall', 'det', c=(0.82, 0.55)), S(3, 's18_bangles', 'up', lower=('THE "DANCING GIRL"', 'Bronze  ·  Mohenjo-daro'))],
 's19': [S(0, 's19_empty', 'in'), S(1, 's19_empty', 'L'), S(2, 's19_litter', 'in'), S(3, 's19_reuse', 'R'), S(4, 's01_sand', 'in'), S(5, 'map:east', 'map')],
 's20': [S(0, 's19_empty', 'out'), S(1, 's20_riders', 'R'), S(2, 's20_quiet', 'in'), S(3, 's20_dry', 'in'), S(4, 's20_braid', 'L'), S(5, 'map:ghaggar', 'map', w=1.6), S(5, 's20_bed', 'in')],
 's21': [S(0, 's21_wither', 'in'), S(0, 's21_granary', 'R'), S(1, 's19_leave', 'in'), S(2, 'map:spread', 'map'), S(3, 's21_farm', 'R'), S(4, 's21_dawn', 'in')],
 's22': [S(0, 's22_cart', 'in'), S(1, 's10_toys', 'in'), S(1, 's22_cart', 'det', c=(0.5, 0.6)), S(2, 's22_bangles', 'R'), S(2, 's09_ghat', 'in'), S(2, 's22_pipal', 'L'), S(3, 's22_pot', 'in')],
 's23': [S(0, 's23_ruins', 'in', lower=('MOHENJO-DARO', 'UNESCO World Heritage Site')), S(1, 's23_walk', 'R'), S(1, 's09_ruin', 'in'), S(2, 'map:today', 'map', w=1.6), S(2, 's23_dig', 'in')],
 's24': [S(0, 'a_city', 'out'), S(1, 'b_street', 'L'), S(1, 's11_ship', 'in'), S(2, 's14_unicorn', 'in'), S(3, 's24_lamp', 'in')],
 's25': [S(0, 's25_sunset', 'in', title=('Thanks for watching', 'Subscribe for more forgotten histories'))],
}
