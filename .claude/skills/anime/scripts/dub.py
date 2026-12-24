"""Render timed stereo dialogue and captions from a NeuronAI dialogue WAV and a JSON plan."""
import argparse, json, os, re, subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy import signal
SR=48000
def stamp(t):
    m,ms=divmod(round(t*1000),1000)
    h,m=divmod(m,3600)
    return f"{h:02}:{m//60:02}:{m%60:02},{ms:03}"
def run(src,plan,out):
    ff=os.environ.get('FFMPEG','ffmpeg')
    p=json.loads(Path(plan).read_text(encoding="utf-8-sig"))
    x,sr=sf.read(src,dtype='float32',always_2d=True)
    x=x.mean(axis=1)
    dst=Path(out)
    dst.mkdir(parents=True,exist_ok=True)
    mix=np.zeros((round(p['duration']*SR),2))
    subs=[]
    prev=0
    log=[]
    for i,r in enumerate(p['lines']):
        a,b,at=r["start_s"],r["end_s"],r["at"]
        a+=r.get('trim_in',0)
        b-=r.get('trim_out',0)
        if not (0<=a<b<=len(x)/sr+.002 and at>=0): raise ValueError(f"Bad source or target time {i}")
        mode=r.get("profile","clean")
        if mode not in ['clean','mask','spark']: raise ValueError(f"Unknown profile {mode}")
        pitch=r.get('semitones',{'clean':0,'mask':-1.2,'spark':.5}[mode])
        ratio=2**(pitch/12)
        tempo=r.get('tempo',1.)
        if not (-5<=pitch<=5 and .75<=tempo<=1.3): raise ValueError(f"Check timing/pitch on line {i}")
        clip=x[round(a*sr):round(b*sr)]
        flt=f"highpass=f={75 if mode=='mask' else 95},aresample={SR},asetrate={round(SR*ratio)},aresample={SR},atempo={tempo/ratio},equalizer=f=3150:t=q:w=1:g=2,acompressor=threshold=0.09:ratio=2.4:attack=7:release=95"
        cmd=[ff,'-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-af',flt,'-ar',str(SR),'-f','f32le','pipe:1']
        y=np.frombuffer(subprocess.run(cmd,input=np.pad(clip,(0,int(sr*.08))).astype('<f4').tobytes(),check=True,stdout=subprocess.PIPE).stdout,dtype='<f4').astype(float)
        n=min(len(y)//3,180)
        if n<1 or abs(y).max()<.0001: raise ValueError(f"Empty line {i}")
        y[:n]*=np.linspace(0,1,n)
        y[-n:]*=np.linspace(1,0,n)
        active=np.where(abs(y)>np.max(abs(y))*.019)[0]
        left,right=active[0],active[-1]+1
        level=np.mean(y[left:right]**2)**.5
        y=.87*np.tanh(y*10**(r.get('db',-15.2)/20)/level/.87)
        j=round(at*SR)
        if j+right>len(mix) or j+left<prev: raise ValueError(f"Dialogue overlap or overrun at {i}")
        prev=j+right
        def add(w,d,g,c):
            k=j+round(SR*d)
            size=min(len(w),len(mix)-k)
            if size>0: mix[k:k+size,c]+=g*w[:size]
        for c in [0,1]:
            add(y,0,1,c)
            if mode=='mask':
                add(signal.sosfilt(signal.butter(2,880,fs=SR,output='sos'),y),.014+.004*c,.22,c)
            if mode!='clean':
                rng=np.random.default_rng(501+c)
                tail=rng.normal(size=int(SR*.8))
                tail*=np.exp(-np.arange(len(tail))/(SR*(.15 if mode=='mask' else .12)))
                tail=signal.sosfilt(signal.butter(2,[340,5300],fs=SR,output='sos',btype='bandpass'),tail)
                tail/=np.linalg.norm(tail)
                add(signal.fftconvolve(y,tail),.031,r.get("wet",.068),c)
                add(y,.121+.053*c,r.get("delay",.075),c)
        start=round(at+left/SR,3)
        end=round(at+right/SR,3)
        caption=re.sub(r'\[[^]]*\]\s*','',r['text']).strip()
        if caption:
            subs.append([max(0,start-.04),min(p['duration'],end+r.get("hold",.09)),caption])
        log.append(dict(index=i,voice=r.get('voice_id'),start=float(start),end=float(end),text=caption))
    for l,nxt in zip(subs,subs[1:]):
        l[1]=min(l[1],nxt[0])
    sf.write(dst/'dub.wav',mix/max(1,abs(mix).max()/.95),SR,subtype='PCM_24')
    (dst/'dialogue.srt').write_text(''.join(f"{i+1}\n{stamp(a)} --> {stamp(b)}\n{t}\n\n" for i,(a,b,t) in enumerate(subs)),encoding='utf-8')
    (dst/'timing.json').write_text(json.dumps(log,ensure_ascii=False,indent=2),encoding='utf-8')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for a in ['wav','plan','out']: parser.add_argument(a)
    args=parser.parse_args()
    run(args.wav,args.plan,args.out)
