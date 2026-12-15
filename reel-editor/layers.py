"""Depth layers: composite Remotion graphics BEHIND (or in front of) the speaker, before the normal build.

  python layers.py <reel_dir>

Plate = build/raw_plate.mov (the clean assembled cut; copied from raw.mov on first run). Writes raw.mov, so reel.py build
then adds captions, B-roll, music and SFX on top as usual. Speaker matte = build/matte.mp4 (premium.make_matte, cached).
After a re-assemble, delete build/raw_plate.mov and build/matte.mp4 first.

edit.json "layers": [{"comp", "start", "end", "props": {...}, "behind"?: true}]   times are seconds in the cut
Keep edit.json "zooms" off these spans: zooms scale the graphics too.
"""
import json, os, shutil, subprocess, sys
from render import ffmpeg_bin, render_remotion


def build(reel):
    work = os.path.join(reel, "build")
    raw, plate, matte = os.path.join(reel, "raw.mov"), os.path.join(work, "raw_plate.mov"), os.path.join(work, "matte.mp4")
    if not os.path.exists(plate):
        shutil.copy2(raw, plate)
    layers = json.load(open(os.path.join(reel, "edit.json"), encoding="utf-8")).get("layers", [])
    if any(l.get("behind") for l in layers) and not os.path.exists(matte):
        import premium
        premium.make_matte(plate, matte)
    inputs, fc, n = ["-i", plate], [], 0
    order = [l for l in layers if l.get("behind")] + [l for l in layers if not l.get("behind")]
    behind = sum(bool(l.get("behind")) for l in layers)
    last = "0:v"
    if behind:
        inputs += ["-i", matte]; n = 1
        fc += ["[0:v]split=2[bg][sp]", "[1:v]format=gray[mt]", "[sp]format=rgba[sp1]", "[sp1][mt]alphamerge[cut]"]
        last = "bg"
    for k, l in enumerate(order):
        n += 1
        inputs += ["-i", render_remotion(l, work)]
        fc.append(f"[{n}:v]format=yuva444p,setpts=PTS-STARTPTS+{l['start']}/TB[l{k}]")
        fc.append(f"[{last}][l{k}]overlay=0:0:eof_action=pass:format=yuv444:enable='between(t,{l['start']},{l['end']})'[o{k}]")
        last = f"o{k}"
        if behind and k == behind - 1:
            fc.append(f"[{last}][cut]overlay=0:0:format=yuv444[person]"); last = "person"
    subprocess.run([ffmpeg_bin(), "-v", "error", "-y"] + inputs + ["-filter_complex", ";".join(fc), "-map", f"[{last}]", "-map", "0:a",
                    "-c:v", "h264_nvenc", "-preset", "p6", "-cq", "14", "-pix_fmt", "yuv420p", "-c:a", "copy", raw], check=True)
    print("layers ->", raw)


if __name__ == "__main__":
    build(sys.argv[1])
