"""Fetch clean real-world outdoor duck photos from Openverse (train-only augmentation for class 8: duck).

Requires BOTH YOLO-World ('duck'/'mallard') AND COCO yolo11n ('bird') consensus,
rejects illustrations/toys/food/giant >85% boxes, and MD5-deduplicates against train/val/benchmark.
"""
import hashlib
import json
import shutil
import urllib.parse
import urllib.request
from pathlib import Path

import cv2
from ultralytics import YOLO

BASE = Path(__file__).resolve().parent.parent
DS = BASE / "datasets" / "wildlife_quest"
RAW = DS / "raw_openverse_duck"
BENCH_OLD = BASE / "datasets" / "benchmark"
BENCH_V2 = BASE / "datasets" / "benchmark_v2"

DUCK_CLASS_ID = 8
TARGET_DUCK_ADDED = 250

BAD_WORDS = [
    "rubber", "toy", "plush", "bath", "lego", "cartoon", "illustration", "drawing",
    "painting", "tattoo", "icon", "logo", "meat", "roast", "cooked", "dish", "food",
    "soup", "noodle", "feather", "egg", "nest", "skull", "skeleton", "bone", "statue",
    "sculpture", "decoy", "wood", "wooden", "ceramic", "sign", "chart", "diagram",
    "goose", "swan", "pelican", "flamingo", "heron", "crane", "pigeon", "seagull",
]

QUERIES = [
    "mallard duck swimming pond",
    "Anas platyrhynchos duck",
    "white pekin duck grass",
    "domestic duck farm",
    "muscovy duck outdoor",
    "indian runner duck",
    "wood duck aix sponsa",
    "mandarin duck water",
]


def md5_bytes(path: Path) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def existing_hashes() -> set:
    s = set()
    for root in (DS / "images", BENCH_OLD, BENCH_V2):
        if not root.exists():
            continue
        for f in root.rglob("*.*"):
            if f.suffix.lower() in (".jpg", ".jpeg", ".png"):
                try:
                    s.add(md5_bytes(f))
                except Exception:
                    pass
    return s


def ov_search(query: str, page: int, per: int = 50) -> dict:
    url = (
        f"https://api.openverse.org/v1/images/?q={urllib.parse.quote(query)}"
        f"&per_page={per}&page={page}&fields=url,title"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "AIWildlifeExplorer/1.0"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))


def iou(b1, b2) -> float:
    x1 = max(b1[0] - b1[2] / 2, b2[0] - b2[2] / 2)
    y1 = max(b1[1] - b1[3] / 2, b2[1] - b2[3] / 2)
    x2 = min(b1[0] + b1[2] / 2, b2[0] + b2[2] / 2)
    y2 = min(b1[1] + b1[3] / 2, b2[1] + b2[3] / 2)
    inter = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    if inter <= 0:
        return 0.0
    a1 = b1[2] * b1[3]
    a2 = b2[2] * b2[3]
    return inter / max(1e-9, a1 + a2 - inter)


def main():
    seen = existing_hashes()
    RAW.mkdir(parents=True, exist_ok=True)
    coco = YOLO(str(BASE / "yolo11n.pt"))
    world = YOLO(str(BASE / "yolov8s-worldv2.pt"))
    world.set_classes(["duck", "mallard", "goose", "swan", "chicken"])

    train_img = DS / "images" / "train"
    train_lbl = DS / "labels" / "train"

    added = 0
    for q in QUERIES:
        if added >= TARGET_DUCK_ADDED:
            break
        for page in range(1, 6):
            if added >= TARGET_DUCK_ADDED:
                break
            try:
                data = ov_search(q, page)
            except Exception as e:
                print(f"search err {q} p{page}: {e}")
                break
            results = data.get("results", [])
            if not results:
                break
            for idx, r in enumerate(results):
                if added >= TARGET_DUCK_ADDED:
                    break
                title = (r.get("title") or "").lower()
                url = r.get("url") or ""
                if any(b in title for b in BAD_WORDS):
                    continue
                if not url.lower().split("?")[0].endswith((".jpg", ".jpeg")):
                    continue

                tmp = RAW / f"tmp_{added}_{idx}.jpg"
                try:
                    req = urllib.request.Request(url, headers={"User-Agent": "AIWildlifeExplorer/1.0"})
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        tmp.write_bytes(resp.read())
                except Exception:
                    tmp.unlink(missing_ok=True)
                    continue

                if tmp.stat().st_size < 20_000:
                    tmp.unlink(missing_ok=True)
                    continue
                h = md5_bytes(tmp)
                if h in seen:
                    tmp.unlink(missing_ok=True)
                    continue

                img = cv2.imread(str(tmp))
                if img is None or min(img.shape[:2]) < 240:
                    tmp.unlink(missing_ok=True)
                    continue

                # Require world 'duck'/'mallard' and NO 'goose'/'swan'/'chicken'
                wr = world.predict(img, conf=0.35, verbose=False, device=0)[0]
                if wr.boxes is None or len(wr.boxes) == 0:
                    tmp.unlink(missing_ok=True)
                    continue
                w_classes = [world.names[int(b.cls[0])].lower() for b in wr.boxes]
                if any(c in ("goose", "swan", "chicken") for c in w_classes):
                    tmp.unlink(missing_ok=True)
                    continue
                duck_boxes = [
                    b.xywhn[0].tolist()
                    for b in wr.boxes
                    if world.names[int(b.cls[0])].lower() in ("duck", "mallard")
                ]
                if not duck_boxes:
                    tmp.unlink(missing_ok=True)
                    continue

                # Also verify COCO sees 'bird' overlapping at least one duck box
                cr = coco.predict(img, conf=0.25, verbose=False, device=0)[0]
                bird_boxes = [
                    b.xywhn[0].tolist()
                    for b in (cr.boxes or [])
                    if coco.names[int(b.cls[0])].lower() == "bird"
                ]
                if not bird_boxes:
                    tmp.unlink(missing_ok=True)
                    continue

                # Filter valid boxes (reasonable size, overlapping COCO bird)
                valid_boxes = []
                for db in duck_boxes:
                    area = db[2] * db[3]
                    if area < 0.02 or area > 0.85:
                        continue
                    if any(iou(db, bb) >= 0.35 for bb in bird_boxes):
                        valid_boxes.append(db)

                if not valid_boxes:
                    tmp.unlink(missing_ok=True)
                    continue

                stem = f"duck_ov_{added:05d}"
                shutil.copy2(tmp, train_img / f"{stem}.jpg")
                annos = [f"{DUCK_CLASS_ID} {b[0]:.6f} {b[1]:.6f} {b[2]:.6f} {b[3]:.6f}" for b in valid_boxes]
                (train_lbl / f"{stem}.txt").write_text("\n".join(annos) + "\n", encoding="utf-8")
                seen.add(h)
                added += 1
                tmp.unlink(missing_ok=True)
                if added % 25 == 0:
                    print(f"  added {added}/{TARGET_DUCK_ADDED} (last: {title[:45]!r})")

    shutil.rmtree(RAW, ignore_errors=True)
    for cache_file in (DS / "labels").glob("*.cache"):
        cache_file.unlink()
    print(f"Finished adding {added} clean Openverse duck train images.")


if __name__ == "__main__":
    main()
