"""Merge verified Roboflow Universe datasets to fix field-testing gaps:
  - Class 8 (duck):   applied-robotic-concepts/duck-detector v1 (base-deduped),
                      vitors-workspace-fgsfb/pateros-ducks-2 v4,
                      duck-count-detection/duck-detection-and-counting v4
  - Class 2 (peacock): psg-tech-lxlc6/peacock-7qkue v5,
                      research-project-swjoo/peacock-detection-elb7k v1,
                      wiings/peafowl2 v1,
                      wiings/peafowl-8aorl v1
  - Class 7 (chicken): poultry-detection/chicken-detection-xdhcf v1,
                      crittercompass/crittercompass v11 ('Domestic Chicken' class)

Converts polygon labels (if any) to axis-aligned YOLO bounding boxes,
MD5-deduplicates against train/val/benchmark/benchmark_v2, and removes .cache files.
"""
import hashlib
import shutil
from collections import Counter
from pathlib import Path

import yaml

BASE = Path(__file__).resolve().parent.parent
DS = BASE / "datasets" / "wildlife_quest"
RAW = DS / "raw_roboflow"
BENCH_V2 = BASE / "datasets" / "benchmark_v2"
BENCH_OLD = BASE / "datasets" / "benchmark"

PEACOCK_ID = 2
CHICKEN_ID = 7
DUCK_ID = 8

SOURCES = [
    dict(
        folder="duck-detector-v1",
        prefix="rf_dd1",
        name_map={"duck": DUCK_ID},
        bench_key="duck",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="pateros-ducks-2-v4",
        prefix="rf_pat2",
        name_map={"pateros": DUCK_ID},
        bench_key="duck",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="duck-count-v4",
        prefix="rf_dc4",
        name_map={"muscovy": DUCK_ID, "pateros": DUCK_ID},
        bench_key="duck",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="peacock-psg-v5",
        prefix="rf_pea_psg",
        name_map={"peacock": PEACOCK_ID},
        bench_key="peacock",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="peacock-swjoo-v1",
        prefix="rf_pea_sw",
        name_map={
            "peacock": PEACOCK_ID,
            "male peacock": PEACOCK_ID,
            "malepeacock": PEACOCK_ID,
            "female peacock": PEACOCK_ID,
        },
        bench_key="peacock",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="peafowl2-v1",
        prefix="rf_pf2",
        name_map={"indian-peafowl": PEACOCK_ID},
        bench_key="peacock",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="peafowl-8aorl-v1",
        prefix="rf_pf8",
        name_map={"indian-peafowl": PEACOCK_ID},
        bench_key="peacock",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="chicken-xdhcf-v1",
        prefix="rf_chk_xd",
        name_map={
            "home_chicken": CHICKEN_ID,
            "orpington_chicken": CHICKEN_ID,
            "poland_chicken": CHICKEN_ID,
            "susseks_chicken": CHICKEN_ID,
        },
        bench_key="chicken",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
    dict(
        folder="crittercompass",
        prefix="rf_cc_chk",
        name_map={"domestic chicken": CHICKEN_ID},
        bench_key="chicken",
        dedupe_rf_base=True,
        keep_only_mapped=True,
    ),
]


def md5_bytes(path: Path) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def collect_existing_hashes() -> set:
    hashes = set()
    for root in (DS / "images", BENCH_OLD, BENCH_V2):
        if not root.exists():
            continue
        for p in root.rglob("*.*"):
            if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                try:
                    hashes.add(md5_bytes(p))
                except OSError:
                    pass
    return hashes


def parse_names(yaml_path: Path) -> dict:
    data = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
    names = data.get("names", {})
    if isinstance(names, dict):
        return {int(k): str(v).strip().lower() for k, v in names.items()}
    if isinstance(names, list):
        return {i: str(v).strip().lower() for i, v in enumerate(names)}
    raise ValueError(f"Unsupported names format in {yaml_path}")


def to_yolo_bbox(parts: list) -> str | None:
    """Convert 5-token YOLO bbox or polygon annotation into 4-float YOLO bbox string."""
    if len(parts) == 5:
        cx, cy, bw, bh = map(float, parts[1:5])
        if bw <= 0 or bh <= 0:
            return None
        return f"{cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}"
    if len(parts) >= 7 and len(parts) % 2 == 1:
        coords = [float(x) for x in parts[1:]]
        xs = coords[0::2]
        ys = coords[1::2]
        x1 = max(0.0, min(1.0, min(xs)))
        y1 = max(0.0, min(1.0, min(ys)))
        x2 = max(0.0, min(1.0, max(xs)))
        y2 = max(0.0, min(1.0, max(ys)))
        bw = x2 - x1
        bh = y2 - y1
        if bw <= 0.005 or bh <= 0.005:
            return None
        cx = (x1 + x2) / 2.0
        cy = (y1 + y2) / 2.0
        return f"{cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}"
    return None


def main():
    seen_hashes = collect_existing_hashes()
    print(f"Existing MD5 image hashes indexed: {len(seen_hashes)}")

    added_per_class = Counter()
    stats = []

    for src in SOURCES:
        root = RAW / src["folder"]
        yml = root / "data.yaml"
        if not yml.exists():
            print(f"[SKIP] Missing {yml}")
            continue

        id_to_name = parse_names(yml)
        base_seen = set()
        counts = Counter()

        for split_in, split_out in [("train", "train"), ("valid", "val"), ("test", "bench")]:
            img_dir = root / split_in / "images"
            lbl_dir = root / split_in / "labels"
            if not img_dir.exists() or not lbl_dir.exists():
                continue

            for img_path in sorted(img_dir.iterdir()):
                if img_path.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
                    continue

                if src["dedupe_rf_base"]:
                    base_key = img_path.stem.split(".rf.")[0]
                    if base_key in base_seen:
                        continue

                lbl_path = lbl_dir / (img_path.stem + ".txt")
                if not lbl_path.exists():
                    continue

                remapped_lines = []
                target_ids = set()
                for raw_line in lbl_path.read_text(encoding="utf-8").splitlines():
                    parts = raw_line.strip().split()
                    if len(parts) < 5:
                        continue
                    try:
                        orig_id = int(float(parts[0]))
                    except ValueError:
                        continue
                    orig_name = id_to_name.get(orig_id, "")
                    new_id = src["name_map"].get(orig_name)
                    if new_id is None:
                        continue
                    bbox_str = to_yolo_bbox(parts)
                    if not bbox_str:
                        continue
                    remapped_lines.append(f"{new_id} {bbox_str}")
                    target_ids.add(new_id)

                if not remapped_lines:
                    continue

                h = md5_bytes(img_path)
                if h in seen_hashes:
                    continue
                seen_hashes.add(h)
                if src["dedupe_rf_base"]:
                    base_seen.add(img_path.stem.split(".rf.")[0])

                out_stem = f"{src['prefix']}_{split_in}_{counts[split_out]:05d}"
                if split_out == "bench":
                    bench_dir = BENCH_V2 / src["bench_key"]
                    bench_dir.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(img_path, bench_dir / f"{out_stem}{img_path.suffix.lower()}")
                    counts["bench"] += 1
                else:
                    out_img = DS / "images" / split_out / f"{out_stem}{img_path.suffix.lower()}"
                    out_lbl = DS / "labels" / split_out / f"{out_stem}.txt"
                    out_img.parent.mkdir(parents=True, exist_ok=True)
                    out_lbl.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(img_path, out_img)
                    out_lbl.write_text("\n".join(remapped_lines) + "\n", encoding="utf-8")
                    counts[split_out] += 1
                    if split_out == "train":
                        for tid in target_ids:
                            added_per_class[tid] += 1

        stats.append((src["folder"], dict(counts)))
        print(f"  Merged {src['folder']:22s} -> {dict(counts)}")

    # Clear stale Ultralytics .cache files
    for cache_file in (DS / "labels").rglob("*.cache"):
        cache_file.unlink()
        print(f"  Removed stale cache: {cache_file}")

    print("\nTrain images added per target class:")
    print(f"  peacock (2): +{added_per_class[PEACOCK_ID]}")
    print(f"  chicken (7): +{added_per_class[CHICKEN_ID]}")
    print(f"  duck    (8): +{added_per_class[DUCK_ID]}")


if __name__ == "__main__":
    main()
