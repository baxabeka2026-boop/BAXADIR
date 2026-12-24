"""Convert a checked UTF-8 Uzbek SRT to a vertical gold ASS subtitle track."""
import argparse,re
from pathlib import Path
HEAD="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Gold,Arial,74,&H004FD5FF,&H004FD5FF,&H00080506,&H88000000,-1,0,0,0,100,100,0,0,1,6,2,2,102,102,332,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
def stamp(txt):
    h,m,s,f=map(int,re.split(r"[:,.]",txt.strip()))
    if m>=60 or s>=60 or f>=1000:raise ValueError(txt)
    return ((h*3600+m*60+s)*1000+f+5)//10
def at(t):
    return f'{t//360000}:{t//6000%60:02}:{t//100%60:02}.{t%100:02}'
def convert(src,dest):
    data=Path(src).read_text(encoding='utf-8-sig')
    res=HEAD
    last=0
    for row in re.split(r'\n\s*\n',data.strip()):
        count,time,*body=row.splitlines()
        a,b=map(stamp,time.split('-->'))
        if a<last or b<=a or not body:raise ValueError('Check cue '+count)
        last=b
        txt=r'\N'.join(t.translate(str.maketrans({'{':'｛','}':'｝','\\':'＼'})) for t in body)
        tag=r'{\fad(42,45)\fscx95\fscy95\t(0,90,\fscx100\fscy100)}'
        res+=f'Dialogue: 0,{at(a)},{at(b)},Gold,,0,0,0,,{tag}{txt}\n'
    Path(dest).write_text(res,encoding='utf-8')
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source')
    p.add_argument('output')
    opts=p.parse_args()
    convert(opts.source,opts.output)
