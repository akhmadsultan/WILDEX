"""Merge 5 Roboflow Universe datasets into the wildlife_quest dataset.

Sources (all public, CC BY 4.0):
  - model-dev-oreic/spotted-deer v1  -> class 1 (spotted_deer)
  - peacock-qoibg/peacock-tgsej v8   -> class 2 (peacock)
  - jeonjuuniv/deer-hqp4i v1         -> class 0 (deer)  (class "0" excluded)
  - yolov8obj/duck-swan v2           -> class 4 (waterfowl)
  - uncocos/pigeon-v8l3q v6          -> class 6 (pigeon)

Routing: train -> images/train, valid -> images/val, test -> datasets/benchmark_v2/<bench_key>/
Image md5-deduped vs existing train/val/benchmark and against each other.
Labels are remapped to wildlife_quest class ids; images with no surviving box are dropped.
Also downsamples the iguana train split to TARGET_IGUANA_TRAIN images
(excess moved to datasets/wildlife_quest/iguana_downsampled/).

Requires: roboflow SDK (pip install roboflow --no-deps) and ROBOFLOW_API_KEY in .env
"""
import hashlib
import json
import os
import random
import shutil
import sys
from pathlib import Path

import yaml
from roboflow import Roboflow

BASE = Path(__file__).resolve().parent.parent
DS = BASE / "datasets" / "wildlife_quest"
RAW = DS / "raw_roboflow"
BENCH_V2 = BASE / "datasets" / "benchmark_v2"
BENCH_OLD = BASE / "datasets" / "benchmark"
TARGET_IGUANA_TRAIN = 1500
SEED = 42

SPECIES = [
    dict(ws="model-dev-oreic", proj="spotted-deer", ver=1, prefix="spotted_deer_rf_", target=1,
         bench_key="spotted_deer", name_map={"deer": 1},
         display="Spotted-deer (model-dev-oreic)",
         url="https://universe.roboflow.com/model-dev-oreic/spotted-deer/dataset/1"),
    dict(ws="peacock-qoibg", proj="peacock-tgsej", ver=8, prefix="peacock_rf_", target=2,
         bench_key="peacock", name_map={"peacock": 2},
         display="peacock (peacock-qoibg)",
         url="https://universe.roboflow.com/peacock-qoibg/peacock-tgsej/dataset/8"),
    dict(ws="jeonjuuniv", proj="deer-hqp4i", ver=1, prefix="deer_rf_", target=0,
         bench_key="deer",
         name_map={"elk": 0, "deers": 0, "waterdeer": 0, "roedeer": 0,
                   "roe deer": 0, "doe": 0, "deer": 0},
         display="deer (jeonjuuniv)",
         url="https://universe.roboflow.com/jeonjuuniv/deer-hqp4i/dataset/1"),
    dict(ws="yolov8obj", proj="duck-swan", ver=2, prefix="waterfowl_rf_", target=4,
         bench_key="waterfowl", name_map={"duck": 4, "swan": 4},
         display="duck&swan (yolov8obj)",
         url="https://universe.roboflow.com/yolov8obj/duck-swan/dataset/2"),
    dict(ws="uncocos", proj="pigeon-v8l3q", ver=6, prefix="pigeon_rf_", target=6,
         bench_key="pigeon", name_map={"pigeon": 6},
         display="Pigeon (uncocos)",
         url="https://universe.roboflow.com/uncocos/pigeon-v8l3q/dataset/6"),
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
        # SDK returns early without downloading if the location already exists
        ds = (rf.workspace(spec["ws"]).project(spec["proj"])
              .version(spec["ver"]).download("yolov8", location=str(dest_root)))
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
        images = sorted(f for f in img_dir.iterdir()
                        if f.suffix.lower() in (".jpg", ".jpeg", ".png"))
        if bench:
            out_img = BENCH_V2 / spec["bench_key"]
            out_img.mkdir(parents=True, exist_ok=True)
            out_lbl = None
        else:
            sub = "val" if split == "valid" else "train"
            out_img = DS / "images" / sub
            out_lbl = DS / "labels" / sub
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

    src = RAW / spec["proj"]
    import_meta = {
        "source": "Roboflow Universe",
        "workspace": spec["ws"],
        "project": spec["proj"],
        "version": spec["ver"],
        "url": spec["url"],
        "license": "CC BY 4.0",
        "format_downloaded": "yolov8",
        "label_remap": f"named classes -> wildlife_quest class {spec['target']}",
        "filename_prefix": spec["prefix"],
        "merged_to_wildlife_quest": {
            "train_added": stats["train"][0],
            "val_added": stats["valid"][0],
            "benchmark_v2_added": stats["test"][0],
        },
    }
    (RAW / f"SOURCE_IMPORT_{spec['proj']}.json").write_text(
        json.dumps(import_meta, indent=2), encoding="utf-8")
    return stats


def downsample_iguana():
    train_img = DS / "images" / "train"
    train_lbl = DS / "labels" / "train"
    keep_dst = DS / "iguana_downsampled"
    imgs = sorted(f for f in train_img.iterdir()
                  if f.name.startswith("iguana_") and f.suffix.lower() in (".jpg", ".jpeg", ".png"))
    if len(imgs) <= TARGET_IGUANA_TRAIN:
        print(f"\niguana train already {len(imgs)} <= {TARGET_IGUANA_TRAIN}, nothing to move")
        return
    random.seed(SEED)
    keep = set(random.sample([f.name for f in imgs], TARGET_IGUANA_TRAIN))
    moved = 0
    for f in imgs:
        if f.name in keep:
            continue
        dst_img = keep_dst / "images" / "train" / f.name
        dst_lbl = keep_dst / "labels" / "train" / (f.stem + ".txt")
        dst_img.parent.mkdir(parents=True, exist_ok=True)
        dst_lbl.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(f), str(dst_img))
        lbl = train_lbl / (f.stem + ".txt")
        if lbl.exists():
            shutil.move(str(lbl), str(dst_lbl))
        moved += 1
    print(f"\niguana train downsampled: moved {moved} images to {keep_dst} (kept {TARGET_IGUANA_TRAIN})")


def count_images():
    names = {0: "deer", 1: "spotted_deer", 2: "peacock", 3: "iguana",
             4: "waterfowl", 5: "muntjac", 6: "pigeon"}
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
                print("benchmark_v2/" + d.name,
                      sum(1 for f in d.iterdir()
                          if f.suffix.lower() in (".jpg", ".jpeg", ".png")))


def main():
    key = load_api_key()
    rf = Roboflow(api_key=key)
    seen = existing_hashes()
    print(f"existing hashes: {len(seen)}")
    summary = {}
    for spec in SPECIES:
        summary[spec["proj"]] = process_dataset(spec, rf, seen)
    downsample_iguana()
    print("\n=== FINAL COUNTS ===")
    count_images()
    out = BASE / "datasets" / "roboflow_merge_summary.json"
    out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"summary -> {out}")


if __name__ == "__main__":
    main()
