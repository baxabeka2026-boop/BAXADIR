import numpy as np, wave, sys
SR=48000; DUR=35.0; N=int(SR*DUR); out=sys.argv[1]
mus=np.zeros(N); sfx=np.zeros(N); rng=np.random.default_rng(3)
def put(buf,t0,x,g=1.0):
    i=int(t0*SR); x=x[:max(0,N-i)]; buf[i:i+len(x)]+=g*x
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def bell(f,d=0.9,a=0.003):
    n=int(d*SR); t=np.arange(n)/SR
    return (np.sin(2*np.pi*f*t)+0.35*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/0.15)+0.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/0.06))*env(n,a,d*0.35)
def soft(f,d=0.5):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+0.3*np.sin(4*np.pi*f*t))*env(n,0.01,d*0.4)
nt=lambda m: 440*2**((m-69)/12)
BPM=120; B=60/BPM
# melody (C major), 8 beats per phrase, eighth notes; None = rest
mel=[72,76,79,76, 77,81,79,None, 76,79,84,79, 81,79,76,None, 72,76,79,76, 77,74,71,None, 72,76,74,71, 72,None,None,None]
bass=[48,48,53,53,52,52,55,55]
t=0.0; bar=0
while t<DUR-1.5:
    quiet = 22.9<=t<28.4   # thinking time: softer, no melody
    for i,m in enumerate(mel):
        tt=t+i*B/2
        if tt>=DUR-1.5: break
        if m and not quiet: put(mus,tt,bell(nt(m),0.8),0.22)
    for i,m in enumerate(bass):
        tt=t+i*B*2
        if tt<DUR-1.5: put(mus,tt,soft(nt(m),B*1.8),0.25 if not quiet else 0.12)
    for i in range(32):  # shaker on 8ths
        tt=t+i*B/2
        if tt<DUR-1.5 and not quiet:
            n=int(0.05*SR); x=rng.standard_normal(n); x=np.diff(x,prepend=0)*env(n,0.002,0.012); put(mus,tt,x,0.05 if i%2 else 0.03)
    t+=16*B
fade=np.ones(N); i0=int((DUR-2.2)*SR); fade[i0:]=np.linspace(1,0,N-i0); mus*=fade
# magic spell: rising chime glissando
def spell():
    o=np.zeros(int(1.0*SR))
    for k,m in enumerate([84,88,91,96,100]):
        x=bell(nt(m),0.7,0.002); i=int(k*0.06*SR); o[i:i+len(x)]+=x[:len(o)-i]*0.5
    return o
for s in [3.6,6.6,9.8,13.0,16.2,19.4,28.6]: put(sfx,s-0.3,spell(),0.35)
# apple pop
def pop():
    n=int(0.12*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(300+900*np.exp(-t/0.02))*t)*env(n,0.001,0.04)
for s in [6.6,9.8,13.0,16.2,19.4]: put(sfx,s,pop(),0.6)
# counting note rising with each apple
for k,s in enumerate([6.6,9.8,13.0,16.2,19.4]): put(sfx,s+0.15,bell(nt(72+[0,2,4,5,7][k]),1.0),0.4)
# bubble line blip
for s in [0.5,3.6,22.9,31.6]: put(sfx,s,bell(nt(96),0.25,0.001),0.15)
# countdown ticks + wiggle boing
for s in [24.6,25.85,27.1]:
    n=int(0.08*SR); tt=np.arange(n)/SR; put(sfx,s,np.sin(2*np.pi*1500*tt)*env(n,0.001,0.02),0.35)
# ta-da (major chord stab)
for m in [72,76,79,84]: put(sfx,28.6,bell(nt(m),1.6,0.004),0.22)
# end shimmer
for k in range(10): put(sfx,31.7+k*0.08,bell(nt(96+(k%3)*4),0.5,0.001),0.1)
mix=mus*0.9+sfx; mix=np.tanh(mix*1.3)/1.3; mix/=np.abs(mix).max()/0.9
st=np.stack([mix,mix],1)
with wave.open(out,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes())
print('ok')
