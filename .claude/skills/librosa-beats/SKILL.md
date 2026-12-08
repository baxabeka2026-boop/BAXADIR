---
name: librosa-beats
description: Find beats, onsets, tempo and loudness peaks in music with librosa (github.com/librosa/librosa) so video cuts land on the beat. Use when the user wants cuts synced to music, a beat map, BPM, drop detection, or to time captions/shots to a soundtrack.
---

# librosa beat sync

Installed system-wide for python3 (`import librosa`). If missing: `pip3 install librosa`.

```python
import librosa, json, sys
y, sr = librosa.load(sys.argv[1], sr=None, mono=True)
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
onsets = librosa.onset.onset_detect(y=y, sr=sr, units="time", backtrack=True)
rms = librosa.feature.rms(y=y)[0]
times = librosa.times_like(rms, sr=sr)
downbeats = beats[::4]                                    # rough bar starts (4/4)
peaks = times[librosa.util.peak_pick(rms, pre_max=20, post_max=20, pre_avg=50, post_avg=50, delta=0.02, wait=30)]
json.dump({"bpm": float(tempo), "beats": beats.tolist(), "downbeats": downbeats.tolist(),
           "onsets": onsets.tolist(), "energy_peaks": peaks.tolist()}, open("beats.json", "w"), indent=1)
```

- Convert to frames for Remotion: `frame = round(t * fps)`; snap each planned cut to the nearest beat (or downbeat for big cuts, energy peak for the drop).
- Keep the narrator first: in narrated reels, snap cuts to beats only within ±4 frames of the sentence boundary.
- Non-wav input works through ffmpeg/audioread; resample with `sr=22050` for speed on long tracks.
