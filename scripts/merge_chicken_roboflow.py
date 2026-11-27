"""Merge 2 Roboflow Universe chicken datasets (Option A) into the wildlife_quest dataset.

Sources:
  - yolotrain/spotting_chicken v5                 -> class 7 (chicken) [rooster, hen]
  - chickens/chicken-detection-and-tracking v12   -> class 7 (chicken) [rooster/chicken]

Routing:
  train -> datasets/wildlife_quest/images/train + labels/train
  valid -> datasets/wildlife_quest/images/val   + labels/val
  test  -> datasets/benchmark_v2/chicken/

Image md5-deduped vs existing train/val/benchmark and against each other.
Labels are remapped to wildlife_quest class 7 (chicken); images with no surviving box are dropped.
Also removes stale Ultralytics .cache files so the next training run rescans all labels.

Requires: roboflow SDK (in .venv-gpu) and ROBOFLOW_API_KEY in .env
"""
import hashlib
import json
import shutil
from pathlib import Path

import yaml
from roboflow import Roboflow

BASE = Path(__file__).resolve().parent.parent
DS = BASE / "datasets" / "wildlife_quest"
RAW = DS / "raw_roboflow"
BENCH_V2 = BASE / "datasets" / "benchmark_v2"
BENCH_OLD = BASE / "datasets" / "benchmark"

CHICKEN_CLASS_ID = 7

CHICKEN_SOURCES = [
    dict(
        ws="yolotrain",
        proj="spotting_chicken",
        ver=5,
        prefix="chicken_rf_spot_",
        target=CHICKEN_CLASS_ID,
        bench_key="chicken",
        name_map={"rooster": CHICKEN_CLASS_ID, "hen": CHICKEN_CLASS_ID, "chicken": CHICKEN_CLASS_ID},
        display="Spotting_Chicken (yolotrain)",
        license="CC BY 4.0",
        url="https://universe.roboflow.com/yolotrain/spotting_chicken/dataset/5",
    ),
    dict(
        ws="chickens",
        proj="chicken-detection-and-tracking",
        ver=12,
        prefix="chicken_rf_track_",
        target=CHICKEN_CLASS_ID,
        bench_key="chicken",
        name_map={"rooster": CHICKEN_CLASS_ID, "chicken": CHICKEN_CLASS_ID, "chickens": CHICKEN_CLASS_ID, "hen": CHICKEN_CLASS_ID},
        display="Chicken Detection and Tracking (chickens)",
        license="Public Domain",
        url="https://universe.roboflow.com/chickens/chicken-detection-and-tracking/dataset/12",
    ),
]


def md5_bytes(path: Path) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def load_api_key() -> str:
    for line in (BASE / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("ROBOFLOW_API_KEY="):
            return line.split("=", 1)[1].strip().strip("<>")
    raise SystemExit("ROBOFLOW_API_KEY not found in .env")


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


def yaml_class_names(yaml_path: Path):
    with open(yaml_path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)
    names = data.get("names", {})
    if isinstance(names, dict):
        return {int(k): str(v) for k, v in names.items()}
    if isinstance(names, list):
        return {i: str(n) for i, n in enumerate(names)}
    raise SystemExit(f"Unsupported names in {yaml_path}")


def find_split_paths(root: Path, split: str):
    names = [split]
    if split == "valid":
        names.extend(["val"])
    elif split == "val":
        names.extend(["valid"])

    for n in names:
        base = root / n
        if (base / "images").exists() and (base / "labels").exists():
            return base / "images", base / "labels"
        if base.exists() and any(f.is_file() and f.suffix.lower() in (".jpg", ".jpeg", ".png") for f in base.iterdir()):
            lbl = base / "labels" if (base / "labels").exists() else base
            return base, lbl
    return None, None


def process_dataset(spec: dict, rf: Roboflow, seen: set):
    name = f"{spec['ws']}/{spec['proj']}/{spec['ver']}"
    print(f"\n=== {name} -> class {spec['target']} ({spec['display']}) ===")
    dest_root = RAW / spec["proj"]
    if (dest_root / "data.yaml").exists():
        print("  already downloaded")
    else:
        if dest_root.exists():
            shutil.rmtree(dest_root)
        ds = (
            rf.workspace(spec["ws"])
            .project(spec["proj"])
            .version(spec["ver"])
            .download("yolov8", location=str(dest_root))
        )
        print(f"  downloaded to {ds.location}")

    zip_file = dest_root / "roboflow.zip"
    if zip_file.exists():
        zip_file.unlink()

    yaml_path = dest_root / "data.yaml"
    if not yaml_path.exists():
        raise SystemExit(f"data.yaml not found under {dest_root}")
    names = yaml_class_names(yaml_path)
    print(f"  classes: {names}")

    id_map = {}
    for cid, cname in names.items():
        key = cname.lower().strip()
        if key in spec["name_map"]:
            id_map[cid] = spec["name_map"][key]
    print(f"  id_map: { {names[c]: t for c, t in id_map.items()} }")
    if not id_map:
        raise SystemExit(f"No classes mapped for {name}")

    stats = {"train": [0, 0], "valid": [0, 0], "test": [0, 0]}
    for split, bench in (("train", False), ("valid", False), ("test", True)):
        img_dir, lbl_dir = find_split_paths(dest_root, split)
        if img_dir is None:
            print(f"  split {split}: MISSING, skipped")
            continue
        images = sorted(
            f for f in img_dir.iterdir()
            if f.suffix.lower() in (".jpg", ".jpeg", ".png")
        )
        if bench:
            out_img = BENCH_V2 / spec["bench_key"]
            out_img.mkdir(parents=True, exist_ok=True)
            out_lbl = None
        else:
            sub = "val" if split == "valid" else "train"
            out_img = DS / "images" / sub
            out_lbl = DS / "labels" / sub
            out_img.mkdir(parents=True, exist_ok=True)
            out_lbl.mkdir(parents=True, exist_ok=True)

        kept = dup = nolabel = 0
        for img in images:
            h = md5_bytes(img)
            if h in seen:
                dup += 1
                continue
            lbl = lbl_dir / (img.stem + ".txt")
            annos = []
            if lbl.exists():
                for line in lbl.read_text(encoding="utf-8").splitlines():
                    p = line.split()
                    if len(p) < 5:
                        continue
                    try:
                        src = int(p[0])
                    except ValueError:
                        continue
                    if src not in id_map:
                        continue
                    annos.append(f"{id_map[src]} {p[1]} {p[2]} {p[3]} {p[4]}")
            if not annos:
                nolabel += 1
                continue
            seen.add(h)
            idx = stats[split][0]
            stem = f"{spec['prefix']}{idx:05d}"
            dst_img = out_img / f"{stem}{img.suffix.lower()}"
            shutil.copy2(img, dst_img)
            if out_lbl:
                (out_lbl / f"{stem}.txt").write_text("\n".join(annos) + "\n", encoding="utf-8")
            stats[split][0] += 1
            kept += 1
        stats[split][1] = len(images)
        print(f"  {split}: kept={kept} dup={dup} nolabel={nolabel} (of {len(images)})")

    import_meta = {
        "source": "Roboflow Universe",
        "workspace": spec["ws"],
        "project": spec["proj"],
        "version": spec["ver"],
        "url": spec["url"],
        "license": spec["license"],
        "format_downloaded": "yolov8",
        "label_remap": f"named classes -> wildlife_quest class {spec['target']} (chicken)",
        "filename_prefix": spec["prefix"],
        "merged_to_wildlife_quest": {
            "train_added": stats["train"][0],
            "val_added": stats["valid"][0],
            "benchmark_v2_added": stats["test"][0],
        },
    }
    RAW.mkdir(parents=True, exist_ok=True)
    (RAW / f"SOURCE_IMPORT_{spec['proj']}.json").write_text(
        json.dumps(import_meta, indent=2), encoding="utf-8"
    )
    return stats


def clear_label_caches():
    for cache_file in (DS / "labels").glob("*.cache"):
        cache_file.unlink()
        print(f"Removed stale cache: {cache_file}")


def count_images():
    names = {
        0: "deer",
        1: "spotted_deer",
        2: "peacock",
        3: "iguana",
        4: "waterfowl",
        5: "muntjac",
        6: "pigeon",
        7: "chicken",
    }
    for split in ("train", "val"):
        d = DS / "images" / split
        counts = {n: 0 for n in names.values()}
        other = 0
        for f in d.iterdir():
            matched = False
            for n in names.values():
                if f.name.startswith(n + "_"):
                    counts[n] += 1
                    matched = True
                    break
            if not matched:
                other += 1
        print(split, counts, "other(neg):", other, "total:", sum(counts.values()) + other)
    if BENCH_V2.exists():
        for d in sorted(BENCH_V2.iterdir()):
            if d.is_dir():
                print(
                    "benchmark_v2/" + d.name,
                    sum(1 for f in d.iterdir() if f.suffix.lower() in (".jpg", ".jpeg", ".png")),
                )


def main():
    key = load_api_key()
    rf = Roboflow(api_key=key)
    seen = existing_hashes()
    print(f"existing hashes: {len(seen)}")
    summary = {}
    for spec in CHICKEN_SOURCES:
        summary[spec["proj"]] = process_dataset(spec, rf, seen)
    clear_label_caches()
    print("\n=== FINAL COUNTS ===")
    count_images()
    out = BASE / "datasets" / "roboflow_chicken_merge_summary.json"
    out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"summary -> {out}")


if __name__ == "__main__":
    main()
