"""Finish a silent 16:9 or 9:16 edit with stereo NeuronAI dub, score and optional ASS."""
import argparse, json, os, re, subprocess, tempfile, shutil, math
from pathlib import Path
from fractions import Fraction
FF=os.getenv("FFMPEG","ffmpeg")
FP=os.getenv("FFPROBE","ffprobe")
def command(cmd,**kw):
    p=subprocess.run(cmd,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,encoding='utf-8',errors='replace',**kw)
    if p.returncode: raise RuntimeError(p.stderr[-1400:])
    return p
def info(file):
    obj=json.loads(command([FP,'-v','error','-show_streams','-show_format','-of','json',str(file)]).stdout)
    return obj['streams'],float(obj['format']['duration'])
def stats(file):
    log=command([FF,'-nostdin','-hide_banner','-nostats','-i',str(file),'-vn','-af','loudnorm=I=-15:TP=-1.8:LRA=10:print_format=json','-f','null','-']).stderr
    data=json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}',log)[-1])
    if not math.isfinite(float(data['input_i'])):raise ValueError('Silent or unmeasurable audio')
    return data
def finish(args):
    stream,d=info(args.video)
    s=next(v for v in stream if v["codec_type"]=='video')
    fps=float(Fraction(s['avg_frame_rate']))
    width,height=s["width"],s["height"]
    d=float(s.get('duration',d))
    sar=s.get('sample_aspect_ratio','1:1')
    pixel=Fraction(sar.replace(':','/')) if sar not in ('N/A','0:1') else Fraction(1)
    dar=width*pixel/height
    if not any(abs(dar/r-1)<=.001 for r in (Fraction(9,16),Fraction(16,9))):
        raise ValueError('Need a 16:9 or 9:16 display aspect ratio')
    dest=Path(args.out).resolve()
    if dest.exists():raise FileExistsError(f'Choose a new output for {dest}')
    dest.parent.mkdir(parents=True,exist_ok=True)
    for fn in [args.dub,args.score]:
        if abs(info(fn)[1]-d)>max(.05,1/fps):raise ValueError(f'Duration mismatch against {d:.3f}s in {fn}')
    with tempfile.TemporaryDirectory(dir=dest.parent) as td:
        tmp=Path(td)
        temp=tmp/'pre.wav'
        graph=(f'[0:a]aresample=48000,volume={args.bed_db}dB[bg];'
        '[1:a]aresample=48000,asplit[voice][key];'
        '[bg][key]sidechaincompress=threshold=0.040:ratio=3:attack=12:release=205:makeup=1[duck];'
        '[duck][voice]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.93:level=0:latency=1[out]')
        command([FF,'-loglevel','error','-i',args.score,'-i',args.dub,'-filter_complex',graph,'-map','[out]','-c:a','pcm_f32le','-ar','48000','-ac','2',str(temp)])
        m=stats(temp)
        af=('loudnorm=I=-15:LRA=10:TP=-1.8:measured_I={input_i}:measured_LRA={input_lra}:measured_TP={input_tp}:measured_thresh={input_thresh}:offset={target_offset}:linear=true,aresample=48000').format(**m)
        if args.ass:shutil.copyfile(args.ass,tmp/'sub.ass')
        encode=[FF,'-loglevel','error','-i',str(Path(args.video).resolve()),'-i',str(temp),'-map','0:v:0','-map','1:a:0']
        if args.ass: encode+=['-vf','ass=sub.ass']
        # Finish the audio filter chain at the exact sample boundary and let
        # video run to EOF. A single output time limit can truncate queued AAC.
        samples=round(d*48000)
        af+=f',apad=whole_len={samples},atrim=end_sample={samples},asetpts=N/SR/TB'
        if getattr(args,'copy_video',False):
            if args.ass or s['codec_name']!='h264' or s['pix_fmt']!='yuv420p' or abs(fps-60)>.01 or s['time_base']!='1/24000':
                raise ValueError('Stream copy needs 60 fps H.264 yuv420p at 24000 ticks without ASS')
            encode+=['-c:v','copy','-bsf:v','setts=pts=round(PTS/400)*400:dts=round(DTS/400)*400:duration=400','-video_track_timescale','24000']
        else:
            encode+=['-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p']
        encode+=['-c:a','aac','-ar','48000','-b:a','224k','-af',af,'-movflags','+faststart','-metadata:s:a:0','language=uzb','result.mp4']
        encoded=command(encode,cwd=td)
        result=tmp/'result.mp4'
        streams,length=info(result)
        video,audio=streams[:2]
        if video['codec_name']!='h264' or audio['codec_name']!='aac' or (video['width'],video['height'])!=(width,height) or abs(length-d)>.06 or abs(float(video['duration'])-float(audio['duration']))>.06:
            raise ValueError(f"Output failed verification: {video['codec_name']} {video['width']}x{video['height']} {video['duration']}s, {audio['codec_name']} {audio['duration']}s total {length} vs {d}. {encoded.stderr[-400:]}")
        command([FF,'-v','error','-xerror','-i',str(result),'-f','null','-'])
        check=stats(result)
        print(json.dumps({'size':[width,height],'seconds':length,'fps':fps,'LUFS':check['input_i'],'dBTP':check['input_tp'],'sample_rate':audio['sample_rate']}))
        if float(check['input_tp'])>-.6: raise ValueError('Unexpected true peak after encode. Lower the mix ceiling.')
        result.rename(dest)
if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    for k in ['video','dub','score','out']:ap.add_argument(k)
    ap.add_argument('--ass')
    ap.add_argument('--copy-video',action='store_true',help='Fast remux for a finished silent 60 fps cut from render.py')
    ap.add_argument('--bed-db',type=float,default=0.)
    finish(ap.parse_args())

