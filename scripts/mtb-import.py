"""Convert André's EPUB manuscript chapters into scroll-scene JSON for /mtb.

Usage: python -X utf8 scripts/mtb-import.py <epub/EPUB/text dir>
Writes src/lib/mtb/book1/data/<chapterId>.json  ({ text, art }).
Text is kept as written; only split into scenes. Backgrounds come from per-chapter
photo pools below (edit and re-run to re-cast pictures).
"""
import html
import json
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src/lib/mtb/book1/data"
MAX_WORDS = 170

# chapter id -> (epub file, photo pool in casting order)
CHAPTERS = {
    "ch2": ("ch005", ["campo-sujo", "flowers", "capybara", "lone-tree-sunset", "tv-tower-storm", "jk-bridge", "pedra-dos-amigos", "canyon-waterfall", "waterfall-swim", "bahia-pool", "andre-falls", "golden-singletrack", "red-puddle", "lake-view"]),
    "ch3": ("ch007", ["specialized-forest", "wheel-view", "bike-overlook-rail", "pump-track", "jump-pov", "overlook-bike", "andre-cliffs", "singletrack-2024"]),
    "ch4": ("ch008", ["andre-orange", "andre-yellow", "andre-green", "flona-sign", "pov-grass", "uniao-arch-2018", "lake-view", "andre-cliffs"]),
    "ch5": ("ch009", ["singletrack-sky", "pov-forest", "crash", "rocky-descent", "red-road", "indio-professor", "group-climb", "golden-grass"]),
    "ch6": ("ch011", ["flona-sign", "lake-view", "golden-grass", "forest-singletrack", "pov-grass", "carolina-rider", "singletrack-sky"]),
    "ch7": ("ch012", ["golden-singletrack", "green-valley-rider", "creek-crossing", "waterfall-bike-2026", "valley-crest", "singletrack-2024", "carolina-rider"]),
    "ch8": ("ch013", ["rocky-descent", "pov-rocky", "uniao-arch-2018", "uniao-map", "uniao-mirante", "jump-pov", "red-road"]),
    "ch9": ("ch014", ["forest-bridge", "flona-sign", "forest-singletrack", "capybara", "pov-forest", "flowers", "golden-grass"]),
    "ch10": ("ch015", ["canyon-waterfall", "andre-cliffs", "bike-hikers", "bahia-pool", "valley-crest", "green-valley-rider", "andre-falls"]),
    "ch11": ("ch017", ["group-2018", "utopia-club", "group-arch", "group-pair", "group-dust", "wheel-view", "andre-green"]),
    "ch12": ("ch018", ["race-dust", "group-red-road", "group-dust", "group-arch", "group-climb", "andre-yellow"]),
    "ch13": ("ch019", ["pump-track", "jump-pov", "rocky-descent", "green-valley-rider", "singletrack-2024", "pov-rocky"]),
    "ch14": ("ch021", ["andre-yellow", "pedra-2026", "cartoon-andre", "uniao-mirante", "sunset-lake", "cartoon-lake-banner"]),
    "back": ("ch022", ["cartoon-lake-banner", "pedra-dos-amigos", "lone-tree-sunset", "andre-green", "indio-professor"]),
}

# Trail number -> the photo that is actually of (or nearest to) that trail.
TRAIL_PHOTO = {1: "flona-sign", 4: "forest-singletrack", 7: "forest-bridge", 9: "creek-crossing", 10: "waterfall-bike-2026", 14: "uniao-arch-2018"}

# Scene heading (lowercase substring) -> interactive widget.
WIDGETS = {"the gear checklist": "checklist", "the night before": "checklist", "morning of": "checklist", "at the trailhead": "checklist", "the pre-ride checklist": "checklist", "seasons": "seasons"}

# Scene heading (lowercase substring) -> question for André in director mode.
QUESTIONS = {
    "wildlife you": "Which animals have YOU actually met on a ride? Any capybara or anteater story?",
    "the waterfalls": "Your favorite waterfall to ride to, and which one is in your Jan 2026 photo (bike lying by the falls)?",
    "buying in bras": "Which bike shop do you trust in Brasília, and what bike do you ride today?",
    "the gear checklist": "Anything on this list you learned the hard way?",
    "trail-specific hazards": "The spider you found in your helmet (Dec 4): was that your bike helmet? It could be the perfect cartoon here.",
    "trail 10": "Is the waterfall in your Jan 2026 photo the Olaria falls? If not, which one?",
    "trail 14": "Your 2018 and 2019 photos are at Trilha União: what do you remember from that first União ride?",
    "rebas do cerrado": "Have you ridden with Rebas? A name from the crew would make this real.",
    "desafio das capivaras": "Have you raced Capivaras or BSB500? Add your Unaí 2015 story here?",
    "andré’s training philosophy": "Is this still how you train? What does a normal week look like for you now?",
    "a final word": "Anything you want to say to the reader that is not in the book yet?",
    "about the author": "Update for 2026: what should readers know about you today?",
}

INLINE_EM = re.compile(r"<em>(.*?)</em>", re.S)
TAG = re.compile(r"<[^>]+>")
BLOCK = re.compile(r"<(h1|h2|h3|p|ul|ol|blockquote|table)\b[^>]*>(.*?)</\1>", re.S)


def clean(fragment: str) -> str:
    s = INLINE_EM.sub(lambda m: "*" + TAG.sub("", m.group(1)).strip() + "*", fragment)
    s = TAG.sub("", s)
    s = html.unescape(s).replace(" ", " ")
    s = re.sub(r"\s+", " ", s).strip()
    return s.replace("**", "")


def words(scene: dict) -> int:
    return sum(len(p.split()) for p in scene["body"]) + sum(len(x.split()) for x in scene.get("list", [])) + sum(len(i.split()) for g in scene.get("groups", []) for i in g["items"])


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:32] or "scene"


def parse_chapter(cid: str, src: Path, pool: list[str]):
    raw = src.read_text(encoding="utf-8")
    scenes: list[dict] = []
    pending_note = None
    chapter_title = ""
    trail_no = None

    def new_scene(heading=None, kind="text"):
        nonlocal pending_note
        sc = {"heading": heading, "body": [], "kind": kind, "note": pending_note, "trail": trail_no}
        pending_note = None
        scenes.append(sc)
        return sc

    cur = None
    for tag, inner in BLOCK.findall(raw):
        text = clean(inner)
        if not text:
            continue
        if tag == "h1":
            chapter_title = re.sub(r"^Chapter \d+:\s*", "", text)
            cur = new_scene(chapter_title, "chapter")
            continue
        if tag == "h2":
            m = re.match(r"Trail (\d+):", text)
            trail_no = int(m.group(1)) if m else None
            cur = new_scene(text, "trail" if m else "text")
            continue
        if tag == "h3":
            if cur is None or words(cur) > 40 or cur.get("list"):
                cur = new_scene(text)
            else:
                cur["body"].append(f"*{text}*")
            continue
        if cur is None:
            cur = new_scene(None)
        if text.startswith("📸"):
            note = re.sub(r"^📸\s*", "", text).strip("*[] ")
            note = re.sub(r"^(Photo|Map illustration|Chapter closing|Opening spread|Full-page photo)\s*:\s*", "", note)
            if cur["body"] or cur.get("list"):
                pending_note = note
            else:
                cur["note"] = cur["note"] or note
            continue
        tip = re.match(r"André[’']s Tip:\s*(.*)", text)
        if tip:
            if cur.get("tip"):
                cur = new_scene(None)
            cur["tip"] = tip.group(1)
            continue
        rating = re.match(r"André[’']s Rating:\s*(.*)", text)
        if rating:
            cur["rating"] = rating.group(1)
            continue
        if tag == "p" and cur["kind"] == "trail" and re.match(r"<strong>Distance:", inner.strip()):
            parts = re.split(r"<strong>", inner)
            facts = []
            for part in parts[1:]:
                label, _, value = part.partition("</strong>")
                facts.append({"label": clean(label).rstrip(":"), "value": clean(value)})
            cur["facts"] = facts
            continue
        if tag in ("ul", "ol"):
            items = [clean(li) for li in re.findall(r"<li>(.*?)</li>", inner, re.S)]
            if cur["body"] and words(cur) > MAX_WORDS - 40:
                cur = new_scene(None)
            cur.setdefault("list", []).extend(i for i in items if i)
            continue
        if tag == "table":
            head = [clean(c) for c in re.findall(r"<th[^>]*>(.*?)</th>", inner, re.S)]
            rows = [[clean(c) for c in re.findall(r"<td[^>]*>(.*?)</td>", r, re.S)] for r in re.findall(r"<tr class=\"(?:odd|even)\">(.*?)</tr>", inner, re.S)]
            cur = new_scene(None)
            cur["table"] = {"head": head, "rows": rows}
            continue
        if tag == "blockquote":
            cur["quote"] = text
            continue
        if "☐" in text:
            title, *items = [x.strip() for x in text.split("☐")]
            cur.setdefault("groups", []).append({"title": title.rstrip(":"), "items": [i for i in items if i]})
            cur["checkbox"] = True
            continue
        if words(cur) + len(text.split()) > MAX_WORDS and (cur["body"] or cur.get("list") or cur.get("groups")):
            cur = new_scene(None)
        cur["body"].append(text)

    return chapter_title, [s for s in scenes if s["body"] or s.get("list") or s.get("table") or s.get("facts")]


def cast(cid: str, scenes: list[dict], pool: list[str]):
    art, text = [], {}
    i, prev, used = 0, None, set()
    for n, sc in enumerate(scenes):
        bg = TRAIL_PHOTO.get(sc["trail"]) if sc["trail"] else None
        if not bg:
            bg = pool[i % len(pool)]
            i += 1
            if bg == prev:
                bg = pool[i % len(pool)]
                i += 1
        prev = bg
        sid = f"{n:02d}-{slug(sc['heading'] or 'cont')}"
        while sid in used:
            sid += "x"
        used.add(sid)
        a = {"id": sid, "bg": bg}
        if sc["kind"] in ("chapter", "trail"):
            a["kind"] = sc["kind"]
        if sc["note"]:
            a["artNote"] = sc["note"]
        h = (sc["heading"] or "").lower()
        for key, w in WIDGETS.items():
            if key in h:
                a["widget"] = w
        for key, q in QUESTIONS.items():
            if key in h:
                a["question"] = q
        art.append(a)
        t = {"body": sc["body"]}
        if sc.get("checkbox"):
            a["widget"] = "checklist"
        for k in ("heading", "tip", "rating", "facts", "list", "groups", "table", "quote"):
            if sc.get(k):
                t[k] = sc[k]
        text[sid] = t
    return art, text


def trail_index(cid: str, art: list[dict], text: dict) -> list[dict]:
    """Every trail card's data, for the map and the quiz."""
    out = []
    for a in art:
        if a.get("kind") != "trail":
            continue
        t = text[a["id"]]
        f = {x["label"].lower(): x["value"] for x in t.get("facts", [])}
        m = re.match(r"Trail (\d+):\s*(.*)", t["heading"])
        gps = re.findall(r"-?\d+\.\d+", f.get("trailhead gps", ""))
        km = re.findall(r"\d+", f.get("distance", ""))
        climb = re.findall(r"\d[\d,]*", f.get("elevation gain", ""))
        out.append({
            "n": int(m.group(1)), "name": m.group(2), "chapter": cid, "scene": a["id"],
            "difficulty": f.get("difficulty", ""), "distance": f.get("distance", ""), "km": int(km[0]) if km else None,
            "climb": int(climb[0].replace(",", "")) if climb else None,
            "lat": float(gps[0]) if len(gps) > 1 else None, "lon": float(gps[1]) if len(gps) > 1 else None,
            "where": f.get("trailhead gps", ""), "water": f.get("water", ""), "rating": t.get("rating", ""),
        })
    return out


def main(src_dir: str):
    OUT.mkdir(parents=True, exist_ok=True)
    trails = []
    for cid, (fname, pool) in CHAPTERS.items():
        title, scenes = parse_chapter(cid, Path(src_dir) / f"{fname}.xhtml", pool)
        art, text = cast(cid, scenes, pool)
        trails += trail_index(cid, art, text)
        if cid == "ch6":
            art[1:1] = [{"id": "map", "bg": "campo-sujo", "widget": "map"}, {"id": "quiz", "bg": "golden-singletrack", "widget": "quiz"}]
            text["map"] = {"heading": "The Trail Map", "body": ["Every trail in this book, by where it starts. Tap a pin to jump to it."]}
            text["quiz"] = {"heading": "Which Trail Is for You?", "body": ["Four questions. One trail to start with."]}
        if cid == "back":
            title = title or "Back Matter"
        label = "" if cid == "back" else f"Chapter {cid[2:]}"
        (OUT / f"{cid}.json").write_text(json.dumps({"text": {"label": label, "title": title, "scenes": text}, "art": art}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(cid, title, len(art), "scenes", sum(len(" ".join(t["body"]).split()) for t in text.values()), "words")


    (OUT / "trails.json").write_text(json.dumps(trails, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(trails), "trails")


if __name__ == "__main__":
    main(sys.argv[1])
