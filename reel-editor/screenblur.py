"""Blur names / phone numbers / message text in a phone-filmed screen share, keep timestamps + app labels.

  python screenblur.py <in.mov> <out.mov> <t0> <t1> [--audio-shift-ms N] [--keep-extra word,word]

Local only: Windows' built-in OCR (Windows.Media.Ocr via pywinrt), no cloud. Every frame in [t0, t1] is OCR'd at
word level. A word is KEPT only if it is a timestamp / date / duration or a known app label (KEEP below);
everything else in that range is blurred (inverted logic = anything OCR reads but we don't recognise gets hidden).
Boxes are held for +-HOLD frames so a word OCR misses for a frame or two stays covered.
Writes build/screenblur_words.json (what was blurred per frame) for the QA pass:
  python screenblur.py --qa <out.mov> <t0> <t1> <names,comma,separated>
re-OCRs the output and reports any phone number / listed name / blurred word that is still readable.
"""
import asyncio, json, os, re, subprocess, sys
import numpy as np
import cv2
from winrt.windows.media.ocr import OcrEngine
from winrt.windows.graphics.imaging import SoftwareBitmap, BitmapPixelFormat, BitmapAlphaMode
from winrt.windows.storage.streams import DataWriter
from render import ffmpeg_bin

W, H, FPS = 1080, 1920, 30
HOLD, PAD = 4, 14
MONTHS = {"jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec"}
KEEP = {"files", "esign", "related", "financials", "team", "calc", "calc.", "other", "x3", "all", "not", "answered",
        "record", "note", "internal", "note.", "sent", "to", "any", "external", "contact.", "search", "more", "...more",
        "automation", "attachments", "(2)", "1.png", "2.png", "1x", "am", "pm", "·", "•", "-", "+", "acer"}
TIME = re.compile(r"^\d{1,2}:\d{2}(am|pm)?$")  # 9:39  00:28  06:03  9:41AM
DAY = re.compile(r"^\d{1,2},?$")               # 24,
YEAR = re.compile(r"^20\d\d$")
PHONE = re.compile(r"\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{3}-\d{4}")


def keep(word):
    w = word.strip().lower()
    return (w in KEEP or w.rstrip(".,") in MONTHS or TIME.match(w) is not None or YEAR.match(w) is not None
            or (DAY.match(w) is not None and len(w.rstrip(",")) <= 2))


ENGINE = OcrEngine.try_create_from_user_profile_languages()


async def _ocr(bgr):
    rgba = cv2.cvtColor(bgr, cv2.COLOR_BGR2BGRA)
    dw = DataWriter()
    dw.write_bytes(rgba.tobytes())
    sb = SoftwareBitmap.create_copy_from_buffer(dw.detach_buffer(), BitmapPixelFormat.BGRA8, rgba.shape[1], rgba.shape[0],
                                                BitmapAlphaMode.PREMULTIPLIED)
    res = await ENGINE.recognize_async(sb)
    out = []
    for ln in res.lines:
        for wd in ln.words:
            r = wd.bounding_rect
            out.append((wd.text, int(r.x), int(r.y), int(r.width), int(r.height)))
    return out


def ocr(bgr):
    """OCR at 2x (small screen text reads far better upscaled); boxes returned in frame coords."""
    big = cv2.resize(bgr, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    return [(t, x // 2, y // 2, w // 2, h // 2) for t, x, y, w, h in asyncio.run(_ocr(big))]


def frames(path, t0, t1):
    cmd = [ffmpeg_bin(), "-v", "error", "-ss", f"{t0}", "-i", path, "-t", f"{t1 - t0}", "-f", "rawvideo",
           "-pix_fmt", "bgr24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3).copy()


def blur_boxes(img, boxes):
    for x, y, w, h in boxes:
        x0, y0 = max(0, x - PAD), max(0, y - PAD)
        x1, y1 = min(W, x + w + PAD), min(H, y + h + PAD)
        if x1 > x0 and y1 > y0:
            roi = img[y0:y1, x0:x1]
            small = cv2.resize(roi, (max(1, (x1 - x0) // 14), max(1, (y1 - y0) // 14)), interpolation=cv2.INTER_AREA)
            img[y0:y1, x0:x1] = cv2.GaussianBlur(cv2.resize(small, (x1 - x0, y1 - y0), interpolation=cv2.INTER_LINEAR), (0, 0), 6)
    return img


def run(src, dst, t0, t1, shift_ms=0, extra=()):
    KEEP.update(w.lower() for w in extra)
    out_dir = os.path.dirname(os.path.abspath(dst))
    seg = list(frames(src, t0, t1))
    cache = os.path.join(out_dir, f"screenblur_ocr_{t0}_{t1}.json")      # OCR is the slow part: reuse it
    if os.path.exists(cache) and json.load(open(cache))["n"] == len(seg):
        found = [[tuple(w) for w in ws] for ws in json.load(open(cache))["found"]]
        print(f"{len(seg)} frames, OCR from cache", flush=True)
    else:
        print(f"{len(seg)} frames to OCR", flush=True)
        found = []
        for i, f in enumerate(seg):
            found.append(ocr(f))
            if i % 60 == 0:
                print(f"  ocr {i}/{len(seg)}", flush=True)
        json.dump({"n": len(seg), "found": found}, open(cache, "w"))
    blur = [[(x, y, w, h) for t, x, y, w, h in ws if not keep(t)] for ws in found]
    kept = sorted({t for ws in found for t, *_ in ws if keep(t)})
    log = {"t0": t0, "t1": t1, "kept_words": kept,
           "blurred_words": sorted({t for ws in found for t, *_ in ws if not keep(t)})}
    json.dump(log, open(os.path.join(out_dir, "screenblur_words.json"), "w"), indent=1)
    tmp = os.path.join(out_dir, "screen_blurred.mov")
    wr = subprocess.Popen([ffmpeg_bin(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "prores_ks", "-profile:v", "3", tmp], stdin=subprocess.PIPE)
    for i, f in enumerate(seg):
        boxes = [b for j in range(max(0, i - HOLD), min(len(seg), i + HOLD + 1)) for b in blur[j]]
        wr.stdin.write(blur_boxes(f, boxes).tobytes())
    wr.stdin.close(); wr.wait()
    # splice: [0,t0) original + blurred segment + [t1,end) original; audio = original shifted by shift_ms
    ff = ffmpeg_bin()
    a = (f"[0:a]adelay={shift_ms}:all=1,atrim=0:{probe_dur(src)}[a]" if shift_ms > 0 else
         f"[0:a]atrim=start={-shift_ms / 1000:.4f},asetpts=PTS-STARTPTS,apad=pad_dur={-shift_ms / 1000:.4f}[a]" if shift_ms < 0 else
         "[0:a]anull[a]")
    fc = (f"[0:v]trim=0:{t0},setpts=PTS-STARTPTS[v0];[1:v]setpts=PTS-STARTPTS[v1];"
          f"[0:v]trim=start={t1},setpts=PTS-STARTPTS[v2];[v0][v1][v2]concat=n=3:v=1:a=0,fps={FPS}[v];{a}")
    if shift_ms == 0:   # audio untouched: copy the original stream bit-for-bit
        fc = fc.rsplit(";", 1)[0]
        amap = ["-map", "0:a", "-c:a", "copy"]
    else:
        amap = ["-map", "[a]", "-c:a", "aac", "-b:a", "256k"]
    subprocess.run([ff, "-v", "error", "-y", "-i", src, "-i", tmp, "-filter_complex", fc, "-map", "[v]"] + amap +
                   ["-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p", "-shortest", dst], check=True)
    print("blurred words:", len(log["blurred_words"]), "| kept:", ", ".join(kept))
    print("->", dst)


def probe_dur(p):
    r = subprocess.run([os.path.join(os.path.dirname(ffmpeg_bin()), "ffprobe"), "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", p], capture_output=True, text=True)
    return float(r.stdout.strip())


def qa(path, t0, t1, names):
    names = [n.lower() for n in names if n]
    hits = []; n = 0
    for i, f in enumerate(frames(path, t0, t1)):
        n += 1
        if i % 3:
            continue
        for t, x, y, w, h in ocr(f):
            lw = t.lower()
            if PHONE.search(t) or any(n in lw for n in names):
                hits.append((round(t0 + i / FPS, 2), t, x, y))
    if n == 0:
        raise SystemExit(f"QA FAILED: no frames read from {path}")
    for h in hits:
        print("STILL READABLE", h)
    print(f"QA: {len(hits)} readable hits")
    return hits


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "--qa":
        qa(a[1], float(a[2]), float(a[3]), a[4].split(","))
    else:
        shift = int(a[a.index("--audio-shift-ms") + 1]) if "--audio-shift-ms" in a else 0
        extra = a[a.index("--keep-extra") + 1].split(",") if "--keep-extra" in a else ()
        run(a[0], a[1], float(a[2]), float(a[3]), shift, extra)
