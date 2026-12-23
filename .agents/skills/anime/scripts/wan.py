"""Local Wan 2.1 text to video. Only fetch uses the network."""
import argparse, hashlib, json, os, shutil, subprocess, sys, zipfile
from pathlib import Path

FILES = [
    ("--diffusion-model", "samuelchristlie/Wan2.1-T2V-1.3B-GGUF", "5a512b15fc35d1b67a074cfe55a591be9e9ef9b5", "Wan2.1-T2V-1.3B-Q5_K_M.gguf", 1087410400, "6b4f8cd71200e9ffb6da45d9cc01e97c6a330929e9b0d186a85da3a961b76e75"),
    ("--t5xxl", "city96/umt5-xxl-encoder-gguf", "b535255bee98c2b0a59ea7c0ae2dcd0c6657b3b7", "umt5-xxl-encoder-Q4_K_M.gguf", 3655145312, "17cf97a5bbbc60a646d6105b832b6f657ce904a8a1ad970e4b59df0c67584a40"),
    ("--vae", "Comfy-Org/Wan_2.1_ComfyUI_repackaged", "d6258323e18f14c60d37899da97ca555f3118259", "split_files/vae/wan_2.1_vae.safetensors", 253815318, "2fc39d31359a4b0a64f55876d8ff7fa8d780956ae2cb13463b0223e15148976b")]
ENGINE = "https://github.com/leejet/stable-diffusion.cpp/releases/download/master-1257-9496c7b/sd-master-9496c7b-bin-win-cpu-x64.zip"
SHA = "292fa93e581235eae5ec506794f45e4537480259bea5e2e6e8317827a7e1f9e0"
PROFILES = {"probe": (144,256,9,3), "draft": (288,512,33,14), "final": (432,768,81,30)}

def digest(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda: f.read(4194304), b""):
            h.update(b)
    return h.hexdigest()

def fetch(url, p, size, sha):
    if not p.exists():
        part = p.with_suffix(p.suffix+".part")
        if not part.exists() or part.stat().st_size < size:
            subprocess.run(["curl","-fL","--retry","2","-C","-","-o",str(part),url], check=True)
        if part.stat().st_size != size or digest(part) != sha:
            raise ValueError(f"Invalid download, inspect {part} before retrying")
        part.rename(p)
    elif digest(p) != sha:
        raise ValueError(f"SHA256 mismatch: {p}")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action",choices=["fetch","check","plan","render"])
    parser.add_argument("--root",type=Path,default=Path.home()/".cache"/"anime-wan21")
    parser.add_argument("--engine",type=Path)
    parser.add_argument("--profile",choices=PROFILES,default="probe")
    parser.add_argument("--prompt")
    parser.add_argument("--seed",type=int,default=42)
    parser.add_argument("--out",type=Path,default=Path("shot.mp4"))
    a = parser.parse_args()
    root = a.root.resolve()
    exe = a.engine or root/"engine"/"sd-cli.exe"
    if a.action=="fetch":
        root.mkdir(parents=True,exist_ok=True)
        if not exe.exists():
            if os.name!="nt" or a.engine:
                raise ValueError("Supply an installed sd-cli via --engine")
            fetch(ENGINE,root/"engine.zip",20688572,SHA)
            with zipfile.ZipFile(root/"engine.zip") as z:
                z.extractall(root/"engine")
        for _,repo,rev,name,size,sha in FILES:
            fetch(f"https://huggingface.co/{repo}/resolve/{rev}/{name}",root/Path(name).name,size,sha)
    paths = [(flag,root/Path(n).name) for flag,_,_,n,_,_ in FILES]
    if a.action!="plan":
        errors=[]
        for (_,p),(*_,size,sha) in zip(paths,FILES):
            if not p.is_file() or p.stat().st_size!=size or digest(p)!=sha:
                errors.append(f"Missing or incorrect: {p}")
        if not exe.is_file():
            errors.append(f"Missing: {exe}")
        else:
            helptext=subprocess.check_output([str(exe),"--help"],stderr=subprocess.STDOUT)
            if not all(x in helptext for x in [b"vid_gen",b"--video-frames",b"--t5xxl",b"--vae-tiling"]):
                errors.append("Incompatible sd-cli")
        if errors:
            raise ValueError("\n".join(errors))
        if a.action!="render":
            print("Verified files and CLI. Inference not tested.")
            return
    if not a.prompt or not a.prompt.strip() or a.seed<0 or a.out.suffix.lower()!=".mp4":
        parser.error("Provide --prompt TEXT, nonnegative seed and .mp4 output")
    w,h,n,steps=PROFILES[a.profile]
    out=a.out.resolve()
    raw=out.with_suffix(".avi")
    log=out.with_suffix(".json")
    cmd=[str(exe),"-M","vid_gen"]
    for flag,p in paths:
        cmd.extend([flag,str(p)])
    cmd.extend(["-p",a.prompt,"-n","slideshow, static pose, text, watermark, extra limbs, distorted hands, flicker",
                "-W",str(w),"-H",str(h),"--video-frames",str(n),"--fps","16","--steps",str(steps),
                "--sampling-method","euler","--cfg-scale","5","--flow-shift","3","--vae-tiling",
                "-s",str(a.seed),"-o",str(raw)])
    if a.action=="plan":
        print(json.dumps(cmd,ensure_ascii=False))
        return
    ff=shutil.which(os.getenv("FFMPEG","ffmpeg"))
    fp=shutil.which(os.getenv("FFPROBE","ffprobe"))
    if not ff or not fp:
        raise ValueError("Set FFMPEG and FFPROBE paths")
    if any(p.exists() for p in [out,raw,log]):
        raise ValueError("Choose a new output stem")
    out.parent.mkdir(exist_ok=True,parents=True)
    subprocess.run(cmd,check=True)
    def verify(path,count):
        data=json.loads(subprocess.check_output([fp,"-v","error","-count_frames","-select_streams","v:0","-show_streams","-of","json",str(path)]))["streams"][0]
        if int(data["nb_read_frames"])!=count or (data["width"],data["height"])!=(w,h):
            raise ValueError(f"Unexpected video stream: {path}")
    verify(raw,n)
    subprocess.run([ff,"-v","error","-n","-i",str(raw),"-an","-vf","setpts=N/(16*TB)","-r","16",
                    "-frames:v",str(n-1),"-c:v","libx264","-crf","15","-pix_fmt","yuv420p",str(out)],check=True)
    verify(out,n-1)
    log.write_text(json.dumps(dict(command=cmd,profile=a.profile,frames=n-1,fps=16,
                      model_sha256=[r[-1] for r in FILES],video_sha256=digest(out)),indent=2),encoding="utf8")
    print(out)

if __name__=="__main__":
    try:
        main()
    except (ValueError,OSError,subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))

