#!/usr/bin/env python3
"""Speech islands of a wav (16 kHz mono) with German text, 4 processes. usage: asr_islands.py in16.wav out.json   (model dir in ASR_MODEL)"""
import json, os, re, subprocess, sys
from multiprocessing import Pool
import soundfile as sf
WAV, OUT = sys.argv[1:3]; D = os.environ.get("ASR_MODEL", "/tmp/claude-0/s/418789668610/scratchpad/asr/sherpa-onnx-whisper-small/"); rec = None
audio, sr = sf.read(WAV, dtype="float32"); dur = len(audio) / sr
def init():
    global rec; import sherpa_onnx
    rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=D + "small-encoder.int8.onnx", decoder=D + "small-decoder.int8.onnx", tokens=D + "small-tokens.txt", language="de", task="transcribe", num_threads=1)
def run(i):
    a, b = i; st = rec.create_stream(); st.accept_waveform(sr, audio[int(max(0, a - .05) * sr):int(min(dur, b + .05) * sr)]); rec.decode_stream(st)
    return {"start": round(a, 3), "end": round(b, 3), "text": st.result.text.strip()}
if __name__ == "__main__":
    log = subprocess.run(["ffmpeg", "-i", WAV, "-af", "silencedetect=noise=-35dB:d=0.25", "-f", "null", "-"], capture_output=True, text=True).stderr
    ss = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]; se = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]; isl = []; t = 0.0
    for s, e in zip(ss, se + [dur] * (len(ss) - len(se))):
        if s - t > .08: isl.append((t, s))
        t = e
    if dur - t > .08: isl.append((t, dur))
    with Pool(4, init) as p: out = p.map(run, isl, chunksize=2)
    json.dump(out, open(OUT, "w"), ensure_ascii=False, indent=1)
    for o in out: print(f"{o['start']:7.2f}-{o['end']:7.2f} {o['text']}")
