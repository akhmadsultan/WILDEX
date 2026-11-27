import os
import json
import time
import shutil
import random
import urllib.request
import urllib.parse
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "datasets" / "wildlife_quest"
IMAGES_DIR = DATASET_DIR / "images"
LABELS_DIR = DATASET_DIR / "labels"

HEADERS = {
    "User-Agent": "AIWildlifeExplorerTrainer/1.0 (https://github.com/wildlife; contact@wildlife.local)"
}

SPECIES_CONFIG = [
    {
        "id": 0,
        "name": "deer",
        "categories": ["Category:Rusa_timorensis", "Category:Cervus_elaphus"],
        "fallback_query": "Cervus deer animal photo"
    },
    {
        "id": 1,
        "name": "spotted_deer",
        "categories": ["Category:Axis_axis"],
        "fallback_query": "Axis axis chital spotted deer"
    },
    {
        "id": 2,
        "name": "peacock",
        "categories": ["Category:Pavo_muticus", "Category:Pavo_cristatus_mut._alba", "Category:Pavo_cristatus"],
        "fallback_query": "Pavo peacock green white peafowl"
    },
    {
        "id": 3,
        "name": "iguana",
        "categories": ["Category:Iguana_iguana"],
        "fallback_query": "Iguana iguana green lizard reptile"
    },
    {
        "id": 4,
        "name": "waterfowl",
        "categories": ["Category:Anser_anser", "Category:Anas_platyrhynchos", "Category:Branta_canadensis"],
        "fallback_query": "Anser goose Anas platyrhynchos duck waterfowl"
    },
    {
        "id": 5,
        "name": "muntjac",
        "categories": ["Category:Muntiacus_muntjak", "Category:Muntiacus_reevesi", "Category:Muntiacus"],
        "fallback_query": "Muntiacus muntjak barking deer animal"
    },
    {
        "id": 6,
        "name": "pigeon",
        "categories": ["Category:Columba_livia", "Category:Columbidae"],
        "fallback_query": "Columba livia pigeon dove bird"
    }
]


def fetch_image_urls(categories, fallback_query, target_count=35):
    found_urls = []
    bad_keywords = ["map", "distri", "range", "diagram", "drawing", "section", "skull", "skeleton", "stamp", "icon", "graph"]

    for cat in categories:
        time.sleep(1.0)
        encoded_title = urllib.parse.quote(cat)
        api_url = (
            f"https://commons.wikimedia.org/w/api.php"
            f"?action=query&format=json&generator=categorymembers"
            f"&gcmtitle={encoded_title}&gcmtype=file&gcmlimit=50"
            f"&prop=imageinfo&iiprop=url|mime|size"
        )
        req = urllib.request.Request(api_url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            pages = data.get("query", {}).get("pages", {})
            for _, page in pages.items():
                imageinfo = page.get("imageinfo", [])
                if not imageinfo:
                    continue
                info = imageinfo[0]
                url = info.get("url", "")
                mime = info.get("mime", "")
                size = info.get("size", 0)
                url_lower = url.lower()

                if any(bad in url_lower for bad in bad_keywords):
                    continue
                if ("jpeg" in mime or "png" in mime or "jpg" in url_lower) and 25_000 < size < 3_500_000:
                    found_urls.append(url)
                    if len(found_urls) >= target_count:
                        break
        except Exception as e:
            print(f"    [!] Error querying category {cat}: {e}")

        if len(found_urls) >= target_count:
            break

    # Fallback search if category had fewer images
    if len(found_urls) < target_count:
        time.sleep(0.5)
        encoded_query = urllib.parse.quote(fallback_query)
        api_url = (
            f"https://commons.wikimedia.org/w/api.php"
            f"?action=query&format=json&generator=search"
            f"&gsrsearch={encoded_query}&gsrnamespace=6&gsrlimit=50"
            f"&prop=imageinfo&iiprop=url|mime|size"
        )
        req = urllib.request.Request(api_url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            pages = data.get("query", {}).get("pages", {})
            for _, page in pages.items():
                imageinfo = page.get("imageinfo", [])
                if not imageinfo:
                    continue
                info = imageinfo[0]
                url = info.get("url", "")
                mime = info.get("mime", "")
                size = info.get("size", 0)
                url_lower = url.lower()

                if any(bad in url_lower for bad in bad_keywords):
                    continue
                if ("jpeg" in mime or "png" in mime or "jpg" in url_lower) and 25_000 < size < 3_500_000:
                    found_urls.append(url)
                    if len(found_urls) >= target_count:
                        break
        except Exception as e:
            print(f"    [!] Error in fallback search: {e}")

    return list(dict.fromkeys(found_urls))[:target_count]


def download_file(url, dest_path):
    time.sleep(0.4)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as response, open(dest_path, "wb") as out_file:
        out_file.write(response.read())


def prepare_dataset():
    print("=" * 70)
    print("📦 Building Wildlife Quest Dataset (7 Target Species)")
    print("=" * 70)

    # Initialize localization model for auto-labeling bounding boxes
    print("\n[1/4] Loading localization model for auto-annotation...")
    detector = YOLO("yolo11n.pt")

    # Setup directories
    for split in ["train", "val"]:
        (IMAGES_DIR / split).mkdir(parents=True, exist_ok=True)
        (LABELS_DIR / split).mkdir(parents=True, exist_ok=True)

    raw_temp_dir = DATASET_DIR / "raw_download"
    raw_temp_dir.mkdir(parents=True, exist_ok=True)

    total_images_processed = 0

    print("\n[2/4] Downloading curated photos and generating YOLO annotations...")

    for spec in SPECIES_CONFIG:
        cls_id = spec["id"]
        cls_name = spec["name"]

        existing_train = list((IMAGES_DIR / "train").glob(f"{cls_name}_*"))
        if len(existing_train) >= 14:
            print(f"\n--- Skipping [{cls_id}: {cls_name.upper()}], already has {len(existing_train)} train images. ---")
            total_images_processed += len(existing_train)
            continue

        print(f"\n--- Processing Class [{cls_id}: {cls_name.upper()}] ---")

        urls = fetch_image_urls(spec["categories"], spec["fallback_query"], target_count=20)
        print(f"  Found {len(urls)} candidates. Downloading and annotating...")

        downloaded_items = []
        for idx, url in enumerate(urls):
            ext = ".jpg" if "png" not in url.lower() else ".png"
            temp_img_path = raw_temp_dir / f"{cls_name}_{idx:03d}{ext}"
            try:
                download_file(url, temp_img_path)
            except Exception as dl_err:
                continue

            # Run class-agnostic localization to locate the creature in the image
            try:
                res = detector.predict(str(temp_img_path), conf=0.15, verbose=False)[0]
                boxes = res.boxes
                yolo_annotations = []

                if boxes is not None and len(boxes) > 0:
                    for b in boxes:
                        # Normalize coordinates
                        xywhn = b.xywhn[0].tolist()
                        # Avoid microscopic background noise boxes
                        if xywhn[2] > 0.08 and xywhn[3] > 0.08:
                            yolo_annotations.append(f"{cls_id} {xywhn[0]:.6f} {xywhn[1]:.6f} {xywhn[2]:.6f} {xywhn[3]:.6f}")

                # If no bounding box found by detector, use centered animal box fallback
                if not yolo_annotations:
                    yolo_annotations.append(f"{cls_id} 0.500000 0.500000 0.750000 0.750000")

                downloaded_items.append((temp_img_path, yolo_annotations))
            except Exception as pred_err:
                print(f"    [!] Error localizing {temp_img_path.name}: {pred_err}")

        # Split 80% train, 20% val
        random.seed(42)
        random.shuffle(downloaded_items)
        split_idx = int(len(downloaded_items) * 0.8)
        train_set = downloaded_items[:split_idx]
        val_set = downloaded_items[split_idx:]

        for img_path, annos in train_set:
            dest_img = IMAGES_DIR / "train" / img_path.name
            dest_lbl = LABELS_DIR / "train" / (img_path.stem + ".txt")
            shutil.copy2(img_path, dest_img)
            with open(dest_lbl, "w", encoding="utf-8") as lf:
                lf.write("\n".join(annos) + "\n")

        for img_path, annos in val_set:
            dest_img = IMAGES_DIR / "val" / img_path.name
            dest_lbl = LABELS_DIR / "val" / (img_path.stem + ".txt")
            shutil.copy2(img_path, dest_img)
            with open(dest_lbl, "w", encoding="utf-8") as lf:
                lf.write("\n".join(annos) + "\n")

        class_total = len(train_set) + len(val_set)
        total_images_processed += class_total
        print(f"  -> Finished {cls_name}: {len(train_set)} train images, {len(val_set)} val images.")

    # Cleanup temp download dir
    shutil.rmtree(raw_temp_dir, ignore_errors=True)

    print("\n[3/4] Generating data.yaml configuration file...")
    yaml_content = f"""# AI Wildlife Explorer — 7 Quest Animals Dataset Configuration
path: {DATASET_DIR.as_posix()}
train: images/train
val: images/val

names:
  0: deer
  1: spotted_deer
  2: peacock
  3: iguana
  4: waterfowl
  5: muntjac
  6: pigeon
"""
    yaml_path = DATASET_DIR / "data.yaml"
    with open(yaml_path, "w", encoding="utf-8") as yf:
        yf.write(yaml_content)

    print(f"  Saved: {yaml_path}")
    print("\n[4/4] Dataset Preparation Complete!")
    print(f"  Total annotated images: {total_images_processed}")
    print("=" * 70)


if __name__ == "__main__":
    prepare_dataset()
