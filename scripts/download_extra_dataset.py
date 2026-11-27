"""Download extra JPG photos from Wikimedia Commons until each quest class
reaches TARGET_TOTAL images (train+val). JPG-only, hash-deduped vs existing
train/val/benchmark, auto-labeled with class-agnostic COCO boxes.
Images with no detected box are SKIPPED (no centered fallback box)."""
import hashlib, json, random, shutil, time, urllib.parse, urllib.request
from pathlib import Path
import cv2
from ultralytics import YOLO

BASE = Path(__file__).resolve().parent.parent
DS = BASE / "datasets" / "wildlife_quest"
BENCH = BASE / "datasets" / "benchmark"
RAW = DS / "raw_extra"
TARGET_TOTAL = 50  # ideal: 50 images per class total (train+val)

HEADERS = {"User-Agent": "AIWildlifeExplorerTrainer/1.0 (https://github.com/wildlife; contact@wildlife.local)"}
BAD = ["map", "distri", "range", "diagram", "drawing", "section", "skull", "skeleton", "stamp", "icon", "graph", "chart", "logo", "illustration", "painting", "fossil", "bone", "histology", "micrograph"]

SPECIES = [
    (0, "deer", ["Category:Rusa_timorensis", "Category:Cervus_elaphus", "Category:Rusa"], "Rusa timorensis deer"),
    (1, "spotted_deer", ["Category:Axis_axis", "Category:Chital"], "Axis axis chital spotted deer"),
    (2, "peacock", ["Category:Pavo_muticus", "Category:Pavo_cristatus", "Category:Pavo_cristatus_mut._alba", "Category:Indian_peafowl"], "Pavo peacock peafowl"),
    (3, "iguana", ["Category:Iguana_iguana", "Category:Green_iguana"], "Iguana iguana green lizard"),
    (4, "waterfowl", ["Category:Anser_anser", "Category:Anas_platyrhynchos", "Category:Branta_canadensis", "Category:Cygnus_olor"], "goose duck swan waterfowl"),
    (5, "muntjac", ["Category:Muntiacus_muntjak", "Category:Muntiacus_reevesi", "Category:Muntiacus"], "Muntiacus muntjac barking deer"),
    (6, "pigeon", ["Category:Columba_livia", "Category:Rock_pigeon", "Category:Columbidae"], "Columba livia pigeon dove"),
]

def md5(p: Path) -> str:
    h = hashlib.md5()
    h.update(p.read_bytes())
    return h.hexdigest()

def existing_hashes():
    s = set()
    for root in [DS / "images", BENCH]:
        for f in root.rglob("*.*"):
            if f.suffix.lower() in (".jpg", ".jpeg", ".png"):
                try: s.add(md5(f))
                except Exception: pass
    return s

def count_existing():
    counts = {}
    for split in ("train", "val"):
        for f in (DS / "images" / split).glob("*.*"):
            for _, name, *_ in SPECIES:
                if f.name.startswith(name + "_"):
                    counts[name] = counts.get(name, 0) + 1
    return counts

def fetch_candidates(categories, fallback_query, limit=120):
    urls = []
    for cat in categories:
        time.sleep(0.6)
        api = (f"https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=categorymembers"
               f"&gcmtitle={urllib.parse.quote(cat)}&gcmtype=file&gcmlimit=100&prop=imageinfo&iiprop=url|mime|size")
        try:
            req = urllib.request.Request(api, headers=HEADERS)
            data = json.loads(urllib.request.urlopen(req, timeout=20).read().decode())
            for page in data.get("query", {}).get("pages", {}).values():
                info = (page.get("imageinfo") or [{}])[0]
                url, mime, size = info.get("url", ""), info.get("mime", ""), info.get("size", 0)
                low = url.lower()
                if mime != "image/jpeg": continue
                if any(b in low for b in BAD): continue
                if not (30000 < size < 8000000): continue
                urls.append(url)
        except Exception as e:
            print(f"    [!] category {cat}: {e}")
    if len(urls) < 20:
        time.sleep(0.6)
        api = (f"https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search"
               f"&gsrsearch={urllib.parse.quote(fallback_query)}&gsrnamespace=6&gsrlimit=100&prop=imageinfo&iiprop=url|mime|size")
        try:
            req = urllib.request.Request(api, headers=HEADERS)
            data = json.loads(urllib.request.urlopen(req, timeout=20).read().decode())
            for page in data.get("query", {}).get("pages", {}).values():
                info = (page.get("imageinfo") or [{}])[0]
                url, mime, size = info.get("url", ""), info.get("mime", ""), info.get("size", 0)
                low = url.lower()
                if mime != "image/jpeg": continue
                if any(b in low for b in BAD): continue
                if not (30000 < size < 8000000): continue
                urls.append(url)
        except Exception as e:
            print(f"    [!] search {fallback_query}: {e}")
    return list(dict.fromkeys(urls))

def main():
    counts = count_existing()
    print(f"Existing total per class: {counts}  target={TARGET_TOTAL}")
    seen = existing_hashes()
    print(f"Existing hashes for dedup: {len(seen)}")
    RAW.mkdir(parents=True, exist_ok=True)
    detector = YOLO(str(BASE / "yolo11n.pt"))
    random.seed(42)
    for cls_id, name, cats, query in SPECIES:
        have = counts.get(name, 0)
        need = TARGET_TOTAL - have
        if need <= 0:
            print(f"[{name}] already {have}, skip"); continue
        print(f"\n--- [{cls_id}: {name}] have={have} need={need} ---")
        urls = fetch_candidates(cats, query)
        print(f"  candidates: {len(urls)}")
        kept = []  # (path, annotations)
        for idx, url in enumerate(urls):
            if len(kept) >= need + 15:  # buffer for split rounding
                break
            dest = RAW / f"{name}_cand_{idx:03d}.jpg"
            try:
                req = urllib.request.Request(url, headers=HEADERS)
                dest.write_bytes(urllib.request.urlopen(req, timeout=25).read())
            except Exception:
                continue
            h = md5(dest)
            if h in seen:
                dest.unlink(missing_ok=True); continue
            img = cv2.imread(str(dest))
            if img is None or min(img.shape[:2]) < 200:
                dest.unlink(missing_ok=True); continue
            res = detector.predict(str(dest), conf=0.15, verbose=False)[0]
            annos = []
            if res.boxes is not None:
                for b in res.boxes:
                    x, y, w, hh = b.xywhn[0].tolist()
                    if w > 0.08 and hh > 0.08:
                        annos.append(f"{cls_id} {x:.6f} {y:.6f} {w:.6f} {hh:.6f}")
            if not annos:
                dest.unlink(missing_ok=True); continue
            seen.add(h)
            kept.append((dest, annos))
            print(f"  + kept {len(kept)}/{need}: {dest.name} boxes={len(annos)}")
        random.shuffle(kept)
        split = int(len(kept) * 0.8)
        for i, (src, annos) in enumerate(kept):
            split_name = "train" if i < split else "val"
            dst = DS / "images" / split_name / f"{name}_extra_{i:03d}.jpg"
            lbl = DS / "labels" / split_name / f"{name}_extra_{i:03d}.txt"
            if dst.exists():
                continue
            shutil.copy2(src, dst)
            lbl.write_text("\n".join(annos) + "\n", encoding="utf-8")
        print(f"  -> added train={split} val={len(kept)-split} for {name}")
    shutil.rmtree(RAW, ignore_errors=True)
    print("\nFinal counts:", count_existing())

if __name__ == "__main__":
    main()
