"""Fetch ~150 clean outdoor foliage/fence/park background images (negative samples)
from Openverse, verified to contain zero animals/birds/reptiles by both YOLO11n and YOLO-World.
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
RAW = DS / "raw_openverse_neg"
BENCH_OLD = BASE / "datasets" / "benchmark"
BENCH_V2 = BASE / "datasets" / "benchmark_v2"

TARGET_NEG = 150
ANIMAL_COCO_CLASSES = {"bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe"}
BAD_WORDS = [
    "bird", "duck", "chicken", "hen", "rooster", "goose", "swan", "peacock", "peafowl",
    "pigeon", "dove", "deer", "iguana", "lizard", "reptile", "animal", "wildlife", "zoo",
]
QUERIES = [
    "green tree leaves foliage sunlight",
    "wire mesh fence park garden",
    "tropical green bush leaves closeup",
    "wooden fence grass garden path",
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
                except OSError:
                    pass
    return s


def ov_search(query: str, page: int, per: int = 50) -> dict:
    url = f"https://api.openverse.org/v1/images/?q={urllib.parse.quote(query)}&per_page={per}&page={page}&fields=url,title"
    req = urllib.request.Request(url, headers={"User-Agent": "AIWildlifeExplorer/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def main():
    seen = existing_hashes()
    RAW.mkdir(parents=True, exist_ok=True)
    coco = YOLO(str(BASE / "yolo11n.pt"))
    world = YOLO(str(BASE / "yolov8s-worldv2.pt"))
    world.set_classes(["deer", "peacock", "iguana", "goose", "duck", "pigeon", "chicken", "lizard", "bird"])

    train_img = DS / "images" / "train"
    train_lbl = DS / "labels" / "train"

    added = 0
    for q in QUERIES:
        if added >= TARGET_NEG:
            break
        for page in range(1, 5):
            if added >= TARGET_NEG:
                break
            try:
                data = ov_search(q, page)
            except Exception as e:
                print(f"search err {q} p{page}: {e}")
                break
            for idx, r in enumerate(data.get("results", [])):
                if added >= TARGET_NEG:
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
                    with urllib.request.urlopen(req, timeout=12) as resp:
                        tmp.write_bytes(resp.read())
                except Exception:
                    tmp.unlink(missing_ok=True)
                    continue

                if tmp.stat().st_size < 15_000:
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

                cr = coco.predict(img, conf=0.20, verbose=False, device=0)[0]
                if cr.boxes is not None and any(coco.names[int(b.cls[0])].lower() in ANIMAL_COCO_CLASSES for b in cr.boxes):
                    tmp.unlink(missing_ok=True)
                    continue

                wr = world.predict(img, conf=0.25, verbose=False, device=0)[0]
                if wr.boxes is not None and len(wr.boxes) > 0:
                    tmp.unlink(missing_ok=True)
                    continue

                stem = f"neg_foliage_{added:05d}"
                shutil.copy2(tmp, train_img / f"{stem}.jpg")
                (train_lbl / f"{stem}.txt").write_text("", encoding="utf-8")
                seen.add(h)
                added += 1
                tmp.unlink(missing_ok=True)
                if added % 25 == 0:
                    print(f"  added {added}/{TARGET_NEG}")

    shutil.rmtree(RAW, ignore_errors=True)
    for cache_file in (DS / "labels").rglob("*.cache"):
        cache_file.unlink()
    print(f"Finished adding {added} verified foliage/fence negative images.")


if __name__ == "__main__":
    main()
