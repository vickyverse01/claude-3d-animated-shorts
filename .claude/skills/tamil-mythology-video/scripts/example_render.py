import math
from render import render
render('s_title','scenes/s_title.png',5.0,(1.0,1.08,(0.5,0.5),(0.5,0.45)),fade_in=0.8,fade_out=0.4)
render('s_fly','scenes/s_fly.png',5.0,(1.06,1.0,(0.45,0.5),(0.55,0.5)),fg='scenes/s_fly_fg.png',
       fgmove=lambda t,d:(-160+90*t, 14*math.sin(t*2.4)),caption='மயில் மீது முருகன்',fade_in=0.4,fade_out=0.8)
