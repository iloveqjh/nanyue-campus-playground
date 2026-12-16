"""Original stereo music and synchronized sound effects. No samples.
112.5 BPM. One beat = 16 frames. Use with the 1,536-frame game pass."""
import json, wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve

root=Path(__file__).resolve().parents[1]
path=root/'qa'/'film-src'
marks=json.loads((path/'timeline.json').read_text())
sr=48000
B=16/30
n=int(96*B*sr)
assert sum(x['length'] for x in marks)*1600==n
rng=np.random.default_rng(16351)
tau=np.pi*2
mix=np.zeros((n,2))
room=np.zeros_like(mix)
hits=np.zeros_like(mix)
def clock(d):return np.arange(round(sr*d))/sr
def hz(k):return 440*2**((k-69)/12)
def curve(t,a,b):
    v=np.clip((t-a)/(b-a),0,1)
    return v*v*(3-2*v)
def env(t,attack=.008,tail=.02):
    return curve(t,0,attack)*curve(t,t[-1],t[-1]-tail)
def put(pos,x,g=1.,pan=0,wet=.1,bus=mix):
    pan=np.clip(pan,-1,1)
    i=round(sr*pos*B)
    if i<0:x=x[-i:];i=0
    if i>=n or not len(x):return
    x=x[:n-i]
    y=g*x[:,None]*np.sqrt([.5-.5*pan,.5+.5*pan])
    bus[i:i+len(y)]+=y
    if wet:room[i:i+len(y)]+=wet*y
def noise(t,lo,hi):
    x=sosfilt(butter(2,(lo,hi),'band',fs=sr,output='sos'),rng.standard_normal(len(t)))
    return x/(x.std()+1e-8)
def key(beat,note,d=1.69,g=.18,p=0):
    t=clock(d);f=hz(note)
    a=t*tau*f
    tune=np.sin(a)+.48*np.sin(a*1.0018)+.39*np.sin(a*2.002)*np.exp(-3*t)+.116*np.sin(a*3.018)*np.exp(-7*t)
    x=tune*np.exp(-2.29*t)+.22*np.sin(a*4.104)*np.exp(-22*t)+.14*noise(t,280,3900)*np.exp(-66*t)
    put(beat,x*env(t,.004,.18),g,p,.41)
def cushion(b,notes,d,vol):
    t=clock(d*B+.65)
    for side in (-1,1):
        x=0
        for i,note in enumerate(notes):
            ph=tau*hz(note)*t*(1+.0021*side)+.21*np.sin(t*(2+.12*i))+rng.random()*tau
            z=sum(np.sin(ph*k+.057*k)/(k**1.48) for k in range(1,7))
            x=x+z*(1+.24*np.sin(t*1.7+i*1.39))
        put(b-.22,x*env(t,.51,.49),vol,side*.78,.14)
def bass(b,note,d,vol):
    t=clock(d*B)
    a=hz(note)*tau*t
    x=np.sin(a)+.36*np.sin(2*a)+.19*np.sin(a*3)*np.exp(-3*t)+.13*np.sin(4*a)*np.exp(-7*t)
    put(b,x*env(t,.02,.119),vol,0,.019)
def kick(b,g):
    t=clock(.59)
    q=2*np.pi*(47*t+3.04*(1-np.exp(-52*t))+.41*(1-np.exp(-200*t)))
    z=np.sin(q)*np.exp(-8.83*t)+.087*noise(t,600,4600)*np.exp(-138*t)
    put(b,z*env(t,.0006,.1),g,0,.035,hits)
def snap(b,g):
    for i in range(3):
        t=clock(.247)
        x=noise(t,1080,7330)*np.exp(-t*(29 if i==2 else 120))+.84*np.sin(tau*t*226)*np.exp(-36*t)
        put(b+.016*i,x*env(t,.00062,.035),g*(.92 if i==2 else .44),-.32+.3*i,.23,hits)
def rush(b,d,g,p=0):
    t=clock(d);a=t/d
    for i in (-1,1):
        z=noise(t,170,1800)+.33*noise(t,2900,7300)*a+.32*noise(t,67,122)
        put(b-.78*d/B,z*env(t,d*.81,d*.29)**2,g,p+i*.47,.22,hits)
def hit(i,g,hz0=78,fall=35):
    t=clock(1.51)
    f=tau*(fall*t+(hz0-fall)*.092*(1-np.exp(-t/.092)))
    x=np.sin(f)*np.exp(-3.61*t)+.7*noise(t,94,610)*np.exp(-14*t)+.48*noise(t,2100,8910)*np.exp(-53*t)
    put(i/16,x*env(t,.002,.21),g,0,.34,hits)
def click(i,f,g,p=0):
    t=clock(.19)
    a=tau*t*f
    x=(np.sin(a)+.56*np.sin(a*1.52)+.78*noise(t,500,3900))*np.exp(-t*52)
    put(i/16,x*env(t,.0007,.03),g,p,.204,hits)
# A Dorian. Opening and return share E–A–B–C.
chords=[(33,[57,60,64,71]),(29,[53,60,64,69]),(36,[55,60,64,67]),(31,[55,59,62,69]),
        (33,[52,57,60,64]),(29,[53,57,60,67]),(38,[54,57,62,69]),(31,[55,59,62,69]),
        (33,[57,60,64,71]),(36,[55,60,64,67]),(38,[57,62,66,69]),(31,[55,59,62,69]),
        (29,[53,57,60,67]),(33,[52,57,60,64]),(31,[55,59,62,69]),(33,[52,57,60,64]),
        (29,[53,57,60,67]),(31,[55,59,62,69]),(33,[57,60,64,71]),(38,[54,57,62,69]),
        (31,[55,59,62,69]),(29,[53,57,60,67]),(31,[55,59,62,69]),(33,[52,57,60,71])]
for bar,(low,notes) in enumerate(chords):
    b=4*bar
    cushion(b,notes,4,.037 if bar<13 else .048)
    if bar<2 or bar>=21:
        bass(b,low,3.9,.174)
    elif bar!=15:
        for u,octave,d in [(0,0,1.16),(1.495,0,.47),(2.5,12,.43),(3,0,.75)]:
            bass(b+u,low+octave,d,.212)
    if bar in range(2,15) or bar in range(16,21):
        for u in ([0,2.5] if bar<6 else [0,1.5,2.5,3.75] if bar in [10,13,17,19] else [0,1.5,2.75]):
            kick(b+u,.51 if u<3 else .31)
        for u in ([2] if bar<5 or bar>=16 else [1,3]):snap(b+u,.128)
        for z in range(8):
            t=clock(.133)
            x=noise(t,5200,11300)*np.exp(-t*(43 if z%2 else 108))*env(t,.0005,.026)
            put(b+z*.5+.015*(z%2),x,.05 if z%2 else .032,.48*(-1)**z,.12,hits)
    if 3<=bar<21 and bar!=15:
        for j,k in enumerate([0,2,1,3,2,0,1,3]):
            key(b+.5*j,notes[k]+(12 if bar in [12,13,14,18,20] else 0),.51,.069 if j%2 else .047,.61*np.sin(j*1.26))
    if bar in [11,12,13,14,16,17,18,19,20]:
        # Narrow, pulsing strings. Leave the last beat before the break bare.
        for j in (0,1,1.5,2.5,3):
            t=clock(.41)
            x=0
            for z,note in enumerate(notes[:3]):
                p=hz(note-12)*tau*t
                x+=sum(np.sin(k*p+.14*z)/k for k in range(1,9))
            put(b+j,x*np.exp(-t*7.7)*env(t,.032,.121),.063,-.36 if j%2 else .35,.21)
for start,notes in [(0,[(.26,76),(1.5,81),(2,83),(3.25,84),(4,81),(5.5,76),(7.47,72),(8.02,79),(9.5,76),(10,72)]),
 (12,[(0,71),(2.49,74),(3.53,76),(4,81),(6,79),(7.5,76),(8.03,72),(10,69),(12,74),(14.52,76)]),
 (28,[(0,74),(.76,76),(1.5,79),(3.5,83),(4,84),(6,81),(7.49,76),(8,79),(10,76),(12.5,78)]),
 (50,[(0,76),(1.5,81),(2,83),(3.25,84),(4,81),(5.5,76),(6.5,72),(7.5,74),(8.03,79)]),
 (84,[(0,76),(1.5,81),(2,83),(3.25,84),(4,86),(6.5,83),(7.5,79),(8,81),(8.04,76),(8.08,72),(8.12,69)])]:
    for j,(u,note) in enumerate(notes):key(start+u,note,2.37,.155-.019*(j%3),.24*np.sin(.94*j))
# World-space accents. The swish frame is recorded by the live shot solver.
for i,g,d in [(64,.06,1.2),(192,.061,.73),(256,.044,.37),(320,.049,.54),(448,.072,.88),
 (491,.07,.45),(576,.05,.58),(640,.06,.56),(722,.075,.91),(800,.099,1.04),(890,.09,.81),
 (960,.072,1.14),(992,.138,.62),(1133,.096,.86),(1216,.114,.72),(1263,.071,.52),(1310,.12,.83),(1344,.09,1.1),(1446,.047,.65)]:
    rush(i/16,d,g)
for i,g in [(64,.31),(192,.26),(448,.29),(722,.62),(800,.35),(960,.47),(994,.76),(1134,.66),(1216,.5),(1263,.41),(1315,.62),(1344,.36),(1472,.31)]:hit(i,g)
for j in range(6):
    click(193+11*j,119+j%2*32,.074,-.24+.48*(j%2))
for j in range(12):click(647+j*4.42,470+90*rng.random(),.118+.034*rng.random(),-.63+j*.109)
for i in [497,825,867,909,921,1265,1272,1314]:
    t=clock(.57)
    x=np.sin(tau*(592*t+754*t*t))*np.exp(-8*t)
    put(i/16,x*env(t,.002,.021),.085,.26,.39,hits)
for i in (992,1132,1313):
    for k in range(85):
        click(i+47*rng.random()**1.81,rng.uniform(174,1453),.041+rng.random()*.062,rng.uniform(-.84,.84))
court=json.loads((path/'court.json').read_text())
swish=next(row[1] for row in court if row[0]=='swish')+448
t=clock(.27)
put(swish/16,noise(t,1920,11200)*env(t,.023,.234),.135,-.19,.17,hits)
# Bell harmonics left across the drone, quiet birds panned away from the melody.
for b,k,boost in [(0,76,.054),(2,83,.026),(84,76,.052),(92,69,.051)]:
    t=clock(4.69)
    x=0
    for m,a in [(.503,.44),(1,1),(1.185,.23),(1.996,.48),(2.674,.16),(3.88,.11),(5.41,.071)]:
        x+=a*np.cos(tau*t*hz(k)*m)*np.exp(-t*(.62+.37*m))
    put(b,x*env(t,.013,.54),boost,-.12,.69)
for b in [0.52,1.01,1.23,5.5,5.87,6.48]:
    t=clock(.177)
    f=rng.uniform(1770,2530)
    x=np.sin(tau*(f*t+4300*t*t-11640*t*t*t)+.37*np.sin(t*106))
    put(b,x*env(t,.038,.103),.012,.75 if b>3 else -.5,.22)
# The courtyard pulses into a distorted bass figure, then falls quiet at dusk.
for i,k in [(722,31),(747,38),(771,43),(800,29),(832,36),(863,33),(897,31),(929,38),
            (994,33),(1042,40),(1059,45),(1088,29),(1132,31),(1170,38),(1216,33),(1264,38),(1312,31)]:
    t=clock(.83)
    f=hz(k)
    for s in [-1,1]:
        a=tau*(t*f*(1+s*.0049)+.601*(1-np.exp(-t*29)))
        m=np.minimum(1,t*16)*np.exp(-t*3.2)
        x=np.sin(a*2+.49*np.sin(a))*1.2+np.sin(a)+np.sin(3*a+3*m*np.sin(2*a))
        y=np.tanh(1.27*x)
        put(i/16,y*env(t,.015,.52)*np.exp(-t*1.33),.109,s*.68,.21)
for i in [998,1132,1315]:
    t=clock(2.07)
    x=noise(t,43,162)*np.exp(-t*2.58)+.41*noise(t,321,811)*np.exp(-t*3.08)
    put(i/16,x*env(t,.078,.44),.136,.03,.31,hits)
for i in (992,1311):
    t=clock(1.61)
    x=noise(t,1663,7190)*np.exp(-t*12)
    for f in [1197,1885,2766,3552]:
        x+=.52*np.sin(tau*(t*f+4.6*(1-np.exp(-t*19))))*np.exp(-t*4.73)
    put(i/16,x*env(t,.002,.16),.073,-.44,.69,hits)
# A short diffuse stereo space. Keep low end dry.
for c in (0,1):
    t=clock(2.33)
    h=noise(t,247,5229)*np.exp(-3.37*t)*env(t,.049,.48)
    h/=np.sqrt(np.sum(h*h))
    z=fftconvolve(room[:,c],h)[:n]
    mix[:,c]+=z*.85
    mix[15360:,c]+=.068*room[:-15360,1-c]
for i in [61.6,70.28,81.99]:
    s=int(i*B*sr);q=int(.45*sr)
    mix[s:s+q]*=np.linspace(1,.32,q)[:,None]
mix+=hits
mix=sosfilt(butter(2,32,'highpass',fs=sr,output='sos'),mix,axis=0)
mix*=env(np.arange(n)/sr,.061,1.37)[:,None]
mix=np.tanh(1.53*mix)
mix*=.878/np.max(abs(mix))
with wave.open(str(path/'bell.wav'),'wb') as file:
    file.setparams((2,2,sr,0,'NONE','NONE'))
    file.writeframes(np.rint(mix*32767).astype('<i2').tobytes())
print(n,'samples, swish at',swish,'peak',np.max(abs(mix)))