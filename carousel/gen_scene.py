"""Generate an AI scene of Jorge from reference photos with Gemini image editing.

Usage: python gen_scene.py <out.png> "<scene prompt>" [--model gemini-3-pro-image] [--refs a.jpg b.jpg]
Reference photos default to D:/Carousels/_source-photos/*. Output is 4:5 (1080x1350 friendly).
"""
import argparse, base64, glob, io, json, os, sys, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = open(os.path.join(HERE, ".gemini_key")).read().strip()
REF_DIR = "D:/Carousels/_source-photos"

# Front-facing refs only: the two side-profile photos pulled the nose narrow/pointed (Jorge flagged it 2026-11-05).
# 2026-12-02: Jorge sent a fresh front selfie after an idea-05 scene came out thin + grey ("doesn't look like me"); it leads.
# 2026-12-03: car selfie (low wide angle) made him look heavy/old - replaced by the IMG_1698-1702 home-office set.
DEFAULT_REFS = ["IMG_1701_00.jpeg", "IMG_1698_00.jpeg", "IMG_1700_00.jpeg"]
IDENTITY = ("Use the man in the reference photos as the subject. Keep his face, hairline, beard, skin tone, "
            "eye color and build exactly as in the references; it must be clearly recognizable as the same person. "
            "Copy his NOSE exactly: medium-wide with a soft, rounded, slightly bulbous tip and wide nostrils, straight "
            "bridge - never narrow, pointed or slim. "
            "Oval face with a defined jawline under a neatly trimmed dark beard, slim neck, fair skin; youthful late 30s - never heavy, puffy, jowly or older-looking. "
            "HAIRLINE IS THE KEY TELL: high, DEEPLY receding hairline with deep bare temple recessions (M-shape) and a large, tall forehead - never a low, full or straight hairline. "
            "Hair: dark brown, swept up and back with volume on top, only a few grey strands (not grey or salt-and-pepper overall). "
            "Thick, dark, fairly straight eyebrows; dark brown eyes. Beard: full, dense, DARK beard and moustache, neatly trimmed, a little grey only on the chin. "
            "Late 30s. Do not beautify, age, or slim him. "
            "Photorealistic, natural lighting, shot on a modern phone or DSLR, no text, no logos, no watermarks. "
            "Vertical 4:5 photo that fills the entire frame edge to edge (no borders, blank areas or empty bands). "
            "Keep his head below the top third so the upper area is calm real background (wall, sky) that can sit under headline text.")


def b64img(path, max_side=1280):
    im = Image.open(path).convert("RGB")
    im.thumbnail((max_side, max_side))
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=90)
    return {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}}


EDIT = ("Edit this exact photo of this man. Keep his head, face, hairline, hair, beard, skin and expression PIXEL-IDENTICAL - "
        "do not redraw, regenerate, slim, smooth or beautify his face in any way. Change only what the instruction asks "
        "(background, clothing, props, lighting continuity). Soft, flattering natural light. Never make him look heavier, puffier or older. Photorealistic, no text, no logos. "
        "Output a vertical 4:5 photo filling the frame edge to edge, with calm background above his head for headline text.")


def edit(base, prompt, out, model="gemini-3-pro-image"):
    """Likeness-safe mode: start from a REAL photo and change everything except his face."""
    return generate(prompt, out, model, refs=[base], identity=EDIT)


def generate(prompt, out, model="gemini-3-pro-image", refs=None, identity=None):
    refs = refs or [os.path.join(REF_DIR, f) for f in DEFAULT_REFS]
    parts = [b64img(r) for r in refs] + [{"text": f"{IDENTITY}\n\nScene: {prompt}"}]
    body = {"contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "4:5", **({"imageSize": "2K"} if "pro" in model else {})}}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
    try:
        res = json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:600]}")
    for c in res.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            d = p.get("inline_data") or p.get("inlineData")
            if d:
                os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
                open(out, "wb").write(base64.b64decode(d["data"]))
                from trim import trim
                cut = trim(out)
                if any(cut):
                    print("trimmed padding band (top, bottom px):", cut)
                print("saved", out); return out
    sys.exit("no image returned: " + json.dumps(res)[:600])


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out"); ap.add_argument("prompt")
    ap.add_argument("--model", default="gemini-3-pro-image"); ap.add_argument("--refs", nargs="*")
    ap.add_argument("--edit", help="real base photo to edit (keeps his actual face) - preferred for likeness")
    a = ap.parse_args()
    if a.edit:
        edit(a.edit, a.prompt, a.out, a.model)
    else:
        generate(a.prompt, a.out, a.model, a.refs)
