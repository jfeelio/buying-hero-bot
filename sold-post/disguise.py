"""Disguise a SOLD-post house photo so the seller/neighbors can't recognize it (Gemini image edit).

  python disguise.py <post_dir> [--extra "repaint walls light gray, change the neighbor house to white"] [--src original.png]

Reads <post_dir>/original.png (the untouched photo Jorge sent), writes <post_dir>/property.png.
Re-running keeps the previous result as property_v1.png, property_v2.png, ... so rejects are kept.
ALWAYS run before sold_post.py (Jorge 2026-12-06: "the house is always disguised").
Key: ../carousel/.gemini_key (gitignored). Model: gemini-3-pro-image, 3:2, 2K.
"""
import argparse, base64, io, json, os, sys, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
KEY_FILE = os.path.join(HERE, "..", "carousel", ".gemini_key")
MODEL = "gemini-3-pro-image"

BASE_PROMPT = (
    "Edit this exact real-estate photo so the house cannot be recognized by its owner or neighbors, while keeping it "
    "a believable, UNRENOVATED, as-is older South Florida house. Keep the same camera angle, roofline shape, footprint "
    "and overall composition. Required changes: repaint the exterior walls a clearly different color and change the trim "
    "color; remove ALL house numbers, address digits, mailboxes, street signs, license plates, cars, trash bins, people, "
    "and the owner's personal belongings (pots, ornaments, decor, doormats, toys); change the window treatments; change "
    "railings/columns/shutters/awnings to a different but plain style; reshape the landscaping (different shrubs and "
    "trees); change any neighboring building's color and window layout; change the sky (clouds, softer light). "
    "Keep visible wear (stained or patched stucco, aged concrete, uneven lawn) - do NOT make it look renovated, new or "
    "staged; this is a wholesale deal and must not be misrepresented. If the photo is a screenshot, drop any UI, "
    "file names or borders. Photorealistic, no text, no logos, no watermarks, fill the frame edge to edge.")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("post_dir")
    ap.add_argument("--src", default="original.png")
    ap.add_argument("--extra", default="", help="photo-specific instructions appended to the base prompt")
    a = ap.parse_args()

    src = os.path.join(a.post_dir, a.src)
    out = os.path.join(a.post_dir, "property.png")
    im = Image.open(src).convert("RGB")
    im.thumbnail((1600, 1600))
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=92)
    prompt = BASE_PROMPT + (f"\n\nAlso, for this photo: {a.extra}" if a.extra else "")
    body = {"contents": [{"parts": [
                {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}},
                {"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "3:2", "imageSize": "2K"}}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": open(KEY_FILE).read().strip()})
    try:
        res = json.load(urllib.request.urlopen(req, timeout=240))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:600]}")
    for c in res.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            d = p.get("inline_data") or p.get("inlineData")
            if d:
                if os.path.exists(out):   # keep earlier attempts
                    n = 1
                    while os.path.exists(os.path.join(a.post_dir, f"property_v{n}.png")): n += 1
                    os.replace(out, os.path.join(a.post_dir, f"property_v{n}.png"))
                open(out, "wb").write(base64.b64decode(d["data"]))
                print(out); return
    sys.exit("no image returned: " + json.dumps(res)[:600])


if __name__ == "__main__":
    main()
