# YouTube thumbnail (1280x720)
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.claude/skills/tamil-mythology-video/scripts'))
from art import *
b = sky([(0, '#2a0f4a'), (0.55, '#8e2d5a'), (1, '#f39c12')]) + stars(90, 7, 500)
b += '<circle cx="960" cy="330" r="420" fill="url(#glow)" opacity="0.85"/>'
b += ''.join(f'<line x1="960" y1="330" x2="{960+700*math.cos(math.radians(a)):.0f}" y2="{330+700*math.sin(math.radians(a)):.0f}" stroke="#ffe27a" stroke-width="8" opacity="0.15"/>' for a in range(0, 360, 12))
b += mango(960, 300, 2.4)
b += ranges(1000, 140, '#2a1240', 5)
b += ganesha(260, 690, 0.72, hold=mango(150, -300, 0.6), hands=((-120, -250), (130, -280)))
rider = murugan(15, 25, 0.5, expr='smile', hands=((-90, -260), (95, -235)), front=vel(95, -235))
b += peacock_flying(1560, 640, 1.25, rider, flip=True)
b += tamil_text(960, 880, 'ஞானப்பழம்', 190, 'url(#gold)', sw=14)
b += tamil_text(960, 1010, 'யாருக்கு கிடைத்தது?', 84, '#ffffff', sw=10)
open('scenes/thumb.svg', 'w').write(doc(b))
