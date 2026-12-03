import sys, math, subprocess, os
from PIL import Image
from art import tamil_text, W, H
FPS=30; K=1.15
def ease(t): return t*t*(3-2*t)
def caption_png(text, path):
    svg=(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="200"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1">'
         '<stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.75"/></linearGradient></defs>'
         f'<rect width="{W}" height="200" fill="url(#b)"/>'+tamil_text(W/2,150,text,60,'#fff3d6',sw=7)+'</svg>')
    open(path+'.svg','w').write(svg); subprocess.run(['rsvg-convert',path+'.svg','-o',path],check=True)
    return Image.open(path).convert('RGBA')
def render(name, bg, dur, kb, fg=None, fgmove=None, caption=None, fade_in=0.5, fade_out=0.5):
    B=Image.open(bg).convert('RGB'); sw,sh=B.size
    F=Image.open(fg).convert('RGBA') if fg else None
    cap=caption_png(caption, f'scenes/{name}_cap.png') if caption else None
    os.makedirs('out',exist_ok=True); os.makedirs('scenes',exist_ok=True)
    tmp=f'out/{name}.tmp.mp4'
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p',tmp],stdin=subprocess.PIPE)
    n=int(round(dur*FPS)); (z0,z1,c0,c1)=kb
    for i in range(n):
        t=i/FPS; u=ease(i/max(1,n-1))
        z=z0+(z1-z0)*u; cx=c0[0]+(c1[0]-c0[0])*u; cy=c0[1]+(c1[1]-c0[1])*u
        ww,hh=sw/z,sh/z
        x0=min(max(cx*sw-ww/2,0),sw-ww); y0=min(max(cy*sh-hh/2,0),sh-hh)
        box=(x0,y0,x0+ww,y0+hh)
        if F:
            dx,dy=fgmove(t,dur)
            L=B.copy(); L.paste(F,(int(dx*K),int(dy*K)),F); src=L
        else: src=B
        fr=src.resize((W,H),Image.BILINEAR,box=box)
        if cap:
            a=min(1,max(0,(t-0.6)/0.5))
            if a>0:
                m=cap.getchannel('A').point(lambda v:int(v*a)); fr.paste(cap.convert('RGB'),(0,H-200),m)
        f=min(1,(t/fade_in) if fade_in else 1,((dur-t)/fade_out) if fade_out else 1)
        if f<1: fr=Image.blend(Image.new('RGB',(W,H)),fr,max(0,f))
        ff.stdin.write(fr.tobytes())
    ff.stdin.close(); assert ff.wait()==0
    os.rename(tmp,f'out/{name}.mp4')
