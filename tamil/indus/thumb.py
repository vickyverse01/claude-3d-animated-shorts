# YouTube thumbnail (1280x720): one character, glowing background, 3 big words
import sys
sys.argv = ['x']
from scenes import *
bg = sky([(0, '#120a06'), (0.6, '#3a1a0c'), (1, '#6a2a10')])
bg += glow(1300, 560, 700, '#ffb347', 0.6) + glow(1330, 600, 420, '#ffe2a8', 0.55)
bg += unicorn_seal(1330, 600, 1.75) + priest_king_bust(470, 560, 1.45)
bg += f'<rect x="0" y="0" width="{W}" height="{H}" fill="none"/>' + vignette(0.55)
bg += title_text(1330, 210, 'WHO WERE', 150, fill='#ffe28a', sw=14, spacing=4) + title_text(1330, 1010, 'THEY?', 190, fill='#ffffff', sw=16, spacing=8)
raster(doc(bg, SIL), 'scenes/thumb.png', 1920, 1080)
from PIL import Image
Image.open('scenes/thumb.png').convert('RGB').resize((1280, 720), Image.LANCZOS).save('/mnt/project-files/indus-valley/indus-valley-thumbnail.jpg', quality=92)
print('ok')
