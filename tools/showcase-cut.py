"""Finishing pass for the live game footage. Windows Chinese fonts.
Use --proof for contact sheets before encoding the single sharing edit."""
from pathlib import Path
import functools, os, subprocess, sys, json
import numpy as np
from PIL import Image,ImageFont,ImageDraw
from imageio_ffmpeg import get_ffmpeg_exe
root=Path(__file__).resolve().parents[1]
source=root/'qa'/'film-src'
out=root/'dist'/'下课以后·裂隙之夜.mp4'
ff=get_ffmpeg_exe()
W,H=1920,900
# Frames are locked to music. The swish and break are allowed space with no type.
titles=[
 (72,178,'实景校园','44 处落点，自由步行与飞行'),
 (198,308,'A5 宿舍','从穿廊走进四人间样板'),
 (327,438,'图书馆','穿过中庭，去楼上自习'),
 (452,510,'投篮接力','45 秒限时，空心与连中加分'),
 (580,693,'物理实验台','拉动布面，推倒整排骨牌'),
 (715,791,'共振环','让积木塔在慢动作中散开'),
 (806,887,'逐风飞行','掠过屋顶，穿越 20 道光环'),
 (899,957,'星灵追逐','风眼聚拢，接雷链'),
 (962,1058,'裂楼试验场','挥杖劈开钟楼'),
 (1095,1188,'局部破坏','碎块落地后仍会碰撞'),
 (1219,1315,'丧尸入侵','五波挑战，胜利后解锁无尽模式')]
@functools.lru_cache(None)
def face(name,size):
    family={'display':'msyhbd.ttc','reg':'msyh.ttc','thin':'msyhl.ttc','num':'bahnschrift.ttf'}
    return ImageFont.truetype(str(Path(os.environ['WINDIR'])/'Fonts'/family[name]),size)
def smooth(a,b,t):
    u=max(0,min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)
ivory=(255,251,238)
sun=(255,206,123)
ice=(143,246,226)
def spread(draw,x,y,text,font,gap,clr,center=False):
    offsets=[font.getlength(c)+gap for c in text]
    if center:x-=(sum(offsets)-gap)/2
    for char,w in zip(text,offsets):
        draw.text((round(x),y),char,fill=clr,font=font,anchor='lm')
        x+=w

def seal(d,x,y,u,clr,unit=1):
    # Two nested arches are reflected in three broken wave lines.
    for idx,r in enumerate([47,31]):
        R=unit*r
        d.arc((x-R,y-R,x+R,y+R),180,180+max(.02,180*u),fill=clr,width=round(6*unit))
        for side in [-1,1]:
            xx=x+side*(R-2.5*unit)
            d.line([(xx,y),(xx,y+22*unit*u)],clr,round(6*unit))
    for j,(a,b) in enumerate([(-62,54),(-44,32),(-19,18)]):
        yy=y+(33+j*10)*unit
        d.line((x+a*u*unit,yy,x+b*u*unit,yy),clr,round(4*unit))

@functools.lru_cache(None)
def label(a,b,color):
    # Draw once at 2x for clean diagonals and small text at phone scale.
    layer=Image.new('RGBA',(1600,372))
    d=ImageDraw.Draw(layer)
    d.polygon([(20,68),(32,68),(8,180),(-4,180)],color)
    spread(d,84,122,a,face('display',115),6,ivory)
    spread(d,84,259,b,face('reg',63),2,ivory)
    return layer.resize((800,186),Image.Resampling.LANCZOS)
def opacity(img,k):return img.getchannel('A').point([round(i*k) for i in range(256)])
def overlay(img,p,i,alpha):
    img.paste(i,p,opacity(i,alpha))
def main_title(img,i,final):
    t=i-1380 if final else i
    u=smooth(1,19,t);a=u*(1-smooth(132 if final else 48,155 if final else 64,t))
    if not a:return
    h=round(12*(1-u))
    layer=Image.new('RGBA',(W,H))
    dr=ImageDraw.Draw(layer)
    seal(dr,960,269+h,smooth(0,28,t),sun,1.08)
    k=smooth(4,39,t)
    subtitle='裂隙之夜' if final else '广东江门南粤学院'
    spread(dr,960,444+h,'南粤校园漫游',face('display',116),13+9*(1-k),ivory,True)
    spread(dr,960,578+h,subtitle,face('reg',45 if final else 36),13,sun,True)
    for s in [-1,1]:
        x=960+s*(141 if final else 204)
        dr.line((x,581,x+98*s*k,581),sun,2)
    if final:spread(dr,960,736,'0.7   /   PC 离线版',face('reg',26),5,ivory,True)
    overlay(img,(0,0),layer,a)
def load(i):
    with Image.open(source/f'{i:05}.jpg') as raw:
        assert raw.size==(W,H)
        return raw.convert('RGB')
Y,X=np.ogrid[0:H,0:W]
radius=((X-W/2)/(W/2))**2+((Y-H/2)/(H/2))**2
def mask(v):return Image.fromarray(np.rint(np.clip(v,0,1)*255).astype('u1'))
vignette=mask(.107*np.clip((radius-.23)/1.45,0,1)**1.5)
shade=mask(.713*np.clip((Y-458)/377,0,1)**1.6*np.clip((1290-X)/686,0,1)**1.53)
grade=[]
f=np.arange(256)/255
for lo,hi,gamma in [(.015,.989,1.033),(.026,.984,1.008),(.049,.985,.987)]:
    v=f**gamma
    v+=.13*v*(1-v)*(2*v-1)
    grade.extend(np.rint(255*(lo+(hi-lo)*v)).astype(int).tolist())
def pre(i):
    im=load(i).point(grade)
    im.paste((2,7,13),(0,0,W,H),vignette)
    return im
@functools.lru_cache(8)
def hold(i):return pre(i)
def frame(i):
    im=pre(i)
    # Reserve longer optical dissolves for the two changes of place and light.
    # Other transitions follow the cut on action or a four-frame moving edge.
    for cut,w in [(64,6),(192,3),(256,3),(320,6),(384,4),(448,3),(576,3),(640,2),(704,2),
                  (800,4),(896,3),(960,5),(1216,4),(1344,9)]:
        if cut-w<i<cut+w:
            a=(i-cut+w)/(2*w)
            prev=im if i<cut else hold(cut-1)
            this=hold(cut) if i<cut else im
            if cut in (64,320,1344):
                im=Image.blend(prev,this,smooth(0,1,a))
            else:
                edge=(X+.18*(Y-H*.5))/W
                wipe=np.clip((1.61*a-.28-edge)*2.82+.5,0,1)
                im=Image.composite(this,prev,mask(wipe*wipe*(3-2*wipe)))
            break
    if i<64:
        im=Image.blend(im,Image.new('RGB',im.size,(5,16,28)),.487*(1-smooth(45,64,i)))
        main_title(im,i,False)
    elif i>=1380:
        im=Image.blend(im,Image.new('RGB',im.size,(5,14,24)),.781*smooth(1380,1422,i))
        main_title(im,i,True)
    else:
        for a,b,t,d in titles:
            if a<=i<=b:
                k=smooth(a,a+10,i)*(1-smooth(b-9,b,i))
                im.paste((3,13,24),(0,0,W,H),shade.point([int(j*k) for j in range(256)]))
                card=label(t,d,sun if a<448 or a>=960 else ice)
                overlay(im,(115,round(637+16*(1-k))),card,k)
                break
    flash=max(0,1-min(abs(i-t) for t in [722,995,1134,1264,1316])/4)
    if flash:im=Image.blend(im,Image.new('RGB',im.size,(255,234,205)),.082*flash)
    if i<12 or i>1514:
        im=Image.blend(Image.new('RGB',(W,H),(3,9,16)),im,smooth(0,12,i)*smooth(1535,1514,i))
    return im
def proof():
    ns=[35,123,214,287,358,407,474,551,632,685,746,853,926,1002,1144,1283,1362,1455]
    sheet=Image.new('RGB',(1320,6*209))
    for k,i in enumerate(ns):
        photo=frame(i)
        sheet.paste(photo.resize((440,206),Image.Resampling.LANCZOS),(k%3*440,k//3*209))
    sheet.save(root/'qa/edit-proof.jpg',quality=91)
def encode():
    target=out.with_suffix('.partial.mp4')
    p=subprocess.Popen([ff,'-hide_banner','-v','error','-y','-f','rawvideo','-vcodec','rawvideo','-s',f'{W}x{H}',
        '-framerate','30','-pix_fmt','rgb24','-i','-','-i',source/'bell.wav','-vf','scale=out_color_matrix=bt709',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p',
        '-c:v','libx264','-preset','slow','-threads','8','-crf','17.5','-maxrate','16M','-bufsize','32M',
        '-af','volume=-2dB','-c:a','aac','-b:a','224k','-movflags','+faststart',
        '-metadata','title=下课以后 · 南粤校园漫游 0.7 | 裂隙之夜',target],stdin=subprocess.PIPE)
    try:
        for i in range(1536):
            p.stdin.write(frame(i).tobytes())
            if i%128==127:print('encoded',i+1,flush=True)
    finally:p.stdin.close()
    assert p.wait()==0
    target.replace(out)
    print(out,out.stat().st_size)
if __name__=='__main__':
    if '--proof' in sys.argv:proof()
    else:encode()