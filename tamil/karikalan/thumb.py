# YouTube thumbnail 1280x720
from art2 import *
b = sky([(0, '#2a0f3a'), (0.5, '#9a3b3b'), (1, '#f39c12')])
b += '<circle cx="960" cy="420" r="560" fill="url(#glow)" opacity="0.55"/>'
b += hills(760, 60, '#3d1c2a', 8)
b += person(470, 1080, 1.25, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='crown', mustache='#1d120a', expr='smile',
            sash='#c0392b', hands=((-100, -250), (95, -330)), front=sword(95, -330, -80, 260))
b += person(1460, 1080, 1.25, skin='wheat', dhoti='#f5efe0', border='#c0392b', head='whitehair', beard='white', mustache='white', expr='calm',
            sash='#e67e22', hands=((-110, -250), (110, -250)), flip=True)
b += tamil_text(960, 420, '?', 300, 'url(#gold)', sw=14)
b += tamil_text(960, 820, 'கரிகால் சோழன்', 150, 'url(#gold)', sw=14)
b += tamil_text(960, 960, 'நரைமுடி தீர்ப்பு', 96, '#ffffff', sw=10)
b += vignette(0.5)
open('scenes/thumb.svg', 'w').write(doc(b))
