import os
os.makedirs('scenes', exist_ok=True)
from art import *

def title():
    b = sky([(0,'#120a2e'),(0.6,'#3b1d5e'),(1,'#a8461f')]) + stars(160, 2, 650)
    b += f'<circle cx="960" cy="330" r="330" fill="url(#glow)" opacity="0.8"/>'
    rays = ''.join(f'<line x1="960" y1="330" x2="{960+520*math.cos(math.radians(a)):.0f}" y2="{330+520*math.sin(math.radians(a)):.0f}" stroke="#ffe27a" stroke-width="6" opacity="0.18"/>' for a in range(0,360,15))
    b += rays + mango(960, 330, 1.7)
    b += ranges(930, 160, '#2a1240', 5) + ranges(1000, 90, '#1a0b2a', 9)
    # Palani hill with temple
    b += '<path d="M1380,1080 Q1500,760 1640,720 Q1780,760 1900,1080 Z" fill="#140822"/>'
    b += '<rect x="1600" y="660" width="80" height="60" fill="#e0a526"/><path d="M1590,662 L1640,600 L1690,662 Z" fill="#f2c12e"/><circle cx="1640" cy="592" r="9" fill="#ffe27a"/>'
    b += tamil_text(960, 800, 'ஞானப்பழம்', 150, 'url(#gold)', sw=10)
    b += tamil_text(960, 885, 'முருகன் பழனி மலை வந்த கதை', 56, '#fff3d6', sw=6)
    return doc(b)

def flying():
    b = sky([(0,'#2e86de'),(0.55,'#7fc8f8'),(1,'#ffe3b3')])
    b += '<circle cx="1600" cy="230" r="200" fill="url(#glow)"/><circle cx="1600" cy="230" r="75" fill="#fff2b0"/>'
    b += cloud(150, 220, 1.3, 0.85) + cloud(1250, 520, 1.0, 0.7) + cloud(500, 650, 0.9, 0.6)
    b += kailash(1450, 1080, 900, 420, '#8fa3c4', '#7388ab')
    b += ranges(1000, 140, '#9db4d4', 11) + ranges(1080, 70, '#c3d4ea', 13)
    rider = murugan(15, 25, 0.5, expr='smile', hands=((-90,-260),(95,-235)), front=vel(95,-235))
    trail = '<path d="M-200,880 C200,760 500,700 760,560" stroke="#fff" stroke-width="6" stroke-dasharray="4 22" stroke-linecap="round" fill="none" opacity="0.8"/>'
    b += trail + cloud(1050, 760, 1.1, 0.95)
    return doc(b), doc(peacock_flying(1000, 470, 1.25, rider))

open('scenes/s_title.svg','w').write(title())
bg,fg=flying(); open('scenes/s_fly.svg','w').write(bg); open('scenes/s_fly_fg.svg','w').write(fg)
