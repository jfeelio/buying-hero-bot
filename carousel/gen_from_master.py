import sys, concurrent.futures as cf
sys.path.insert(0,'.')
from gen_scene import generate
M="D:/Carousels/_master/"; R=[M+"m1s.png", M+"m3s.png"]
ID=("Use the man in these two reference photos as the subject. His face, eyes, nose, beard, and his neatly styled hair "
    "(tight clean sides, dark brown textured top combed up and back, no flyaways) must stay EXACTLY as in the references - same person, same grooming. "
    "Fit, slim build, youthful mid-to-late 30s with a SMOOTH forehead (no horizontal forehead wrinkles or lines) and smooth skin; never heavier, puffier or older. His whole head and face must be fully inside the frame. Flattering soft natural light with catchlights, warm skin tones, "
    "high-end editorial photo on a full-frame camera. Photorealistic, no text, no logos, no watermarks. Vertical 4:5 frame filled edge to edge. "
    "Keep his head below the top fifth of the frame and leave the lower third fairly simple so a headline can sit over it.")
J=[
("idea-02-5-red-flags/scenes/s1_m.png","FULL BODY shot: he stands on the sidewalk in front of a dated 1960s single-story Miami house with a chain-link fence and palms, holding a clipboard, looking at the house. Charcoal grey t-shirt, dark jeans, white sneakers. Sunny afternoon."),
("idea-02-5-red-flags/scenes/s7_m.png","Waist-up: he sits at a wood desk in a bright Miami office reviewing a contract with a pen, a stack of papers beside him, looking down at the page. Olive t-shirt."),
("idea-03-open-permits-silent-killer/scenes/s1_m.png","Three-quarter body: he crouches next to a rusty vintage gas meter on the stucco wall of an old Miami house, inspecting it, tropical plants around. Navy polo, khaki chinos."),
("idea-03-open-permits-silent-killer/scenes/s6_m.png","FULL BODY: he walks out of a modern glass municipal building with palm trees, holding a manila folder, confident half-smile, no readable signage. Navy polo, khaki chinos, brown loafers."),
("idea-06-roof-insurance-hidden-cost/scenes/s1_m.png","FULL BODY: he stands in a Miami driveway looking up at a worn, stained old roof, dark storm clouds rolling in, palms bending. Olive t-shirt, dark jeans."),
("idea-06-roof-insurance-hidden-cost/scenes/s4_m.png","Waist-up: he stands next to a white Miami house holding a tablet, a roofer on a ladder in the background inspecting the shingle roof. Olive t-shirt."),
("idea-08-why-wholesalers-stop-sending/scenes/s1_m.png","He sits in the driver seat of a car with the window down, on a phone call, a Mediterranean two-story Miami house with tile roof and palms outside. White t-shirt. Seen from outside through the open window."),
("idea-10-off-market-myth-vs-fact/scenes/s1_m.png","FULL BODY: he stands with arms crossed in front of a freshly renovated white single-story Miami house with new windows, green lawn, palms, blue sky, slight confident smile. Maroon polo, dark jeans."),
("idea-18-before-you-wire-emd/scenes/s1_m.png","Waist-up: he sits in a car at golden hour looking at his phone, serious, a quiet Miami street outside. Black t-shirt."),
("idea-23-max-offer-formula/scenes/s1_m.png","Waist-up: he sits at a wood desk in a bright home office with a laptop showing a spreadsheet and a calculator, pen in hand, looking at the camera. Heather grey crewneck sweater."),
("idea-24-day-one-searches/scenes/s1_m.png","Three-quarter body: he stands in a modern office beside a frosted glass conference room holding a thick title report. Crisp white button-up shirt, sleeves rolled, navy chinos."),
("idea-24-day-one-searches/scenes/s6_m.png","FULL BODY: he stands on the front walkway of a beige stucco Miami house with palms, reading an official letter, concerned. Crisp white button-up shirt, navy chinos."),
("idea-05-arv-is-wrong/scenes/s1_m.png","Waist-up: he sits at a wood desk in a bright Miami home office, a laptop beside him showing a map with home listings, looking at the camera, slight confident look. Black crew-neck t-shirt."),
("idea-05-arv-is-wrong/scenes/s8_m.png","FULL BODY: he stands on a sunny Miami sidewalk between a dated beige 1950s two-story house with old aluminum awnings and a freshly renovated grey modern house with white impact windows and palms, pointing at the renovated one. Light grey linen shirt, navy chinos."),
]
def run(j):
    out,p=j
    try: generate(p,"D:/Carousels/"+out,refs=R,identity=ID); return out,"ok"
    except SystemExit as e: return out,str(e)[:150]
with cf.ThreadPoolExecutor(4) as ex:
    for o,m in ex.map(run,J): print(o,m)
