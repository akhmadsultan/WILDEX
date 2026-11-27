"""Split legacy class 4 (waterfowl) into separate classes:
  - 4: goose (Angsa — goose & swan)
  - 8: duck  (Bebek — duck & mallard)

Clean real-world Roboflow Universe sources (all CC BY 4.0):
  - yolov8obj/duck-swan v2             -> swan (4: goose), duck (8: duck)
  - swedishwildanimals/large-birds v1  -> Swan / Canada Goose variants (4: goose), Mallard (8: duck)
  - crittercompass/crittercompass v11  -> Goose variants (4: goose), Mallard (8: duck)
  - yolo-ndyef/chickens-and-ducks v3   -> duck (8: duck), chicken (7: chicken)
  - katakkwackjib/duck-chicken-bird v1 -> duck (8: duck), chicken (7: chicken)

Cleans out any prior waterfowl_*, goose_rf_*, duck_rf_* files and legacy benchmark_v2/waterfowl
before rebuilding clean goose and duck splits.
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
BACKUP_DIR = DS / "waterfowl_legacy_backup"
BENCH_V2 = BASE / "datasets" / "benchmark_v2"
BENCH_OLD = BASE / "datasets" / "benchmark"

GOOSE_CLASS_ID = 4
CHICKEN_CLASS_ID = 7
DUCK_CLASS_ID = 8

SOURCES = [
    dict(
        ws="yolov8obj",
        proj="duck-swan",
        ver=2,
        prefix="ds",
        name_map={"swan": GOOSE_CLASS_ID, "duck": DUCK_CLASS_ID},
        require_any={GOOSE_CLASS_ID, DUCK_CLASS_ID},
        skip_if_unmapped=False,
        display="duck&swan (yolov8obj)",
        license="CC BY 4.0",
        url="https://universe.roboflow.com/yolov8obj/duck-swan/dataset/2",
    ),
    dict(
        ws="swedishwildanimals",
        proj="large-birds",
        ver=1,
        prefix="lb",
        name_map={
            "swan": GOOSE_CLASS_ID,
            "canadian geese": GOOSE_CLASS_ID,
            "adult canada goose": GOOSE_CLASS_ID,
            "baby canada goose": GOOSE_CLASS_ID,
            "goose": GOOSE_CLASS_ID,
            "mallard": DUCK_CLASS_ID,
            "female mallard": DUCK_CLASS_ID,
            "duck": DUCK_CLASS_ID,
        },
        require_any={GOOSE_CLASS_ID, DUCK_CLASS_ID},
        skip_if_unmapped=False,
        display="Large Birds (swedishwildanimals)",
        license="CC BY 4.0",
        url="https://universe.roboflow.com/swedishwildanimals/large-birds/dataset/1",
    ),
    dict(
        ws="crittercompass",
        proj="crittercompass",
        ver=11,
        prefix="cc",
        name_map={
            "bar headed goose": GOOSE_CLASS_ID,
            "canada goose": GOOSE_CLASS_ID,
            "chinese goose": GOOSE_CLASS_ID,
            "domestic goose": GOOSE_CLASS_ID,
            "egyptian goose": GOOSE_CLASS_ID,
            "greylag goose": GOOSE_CLASS_ID,
            "mallard": DUCK_CLASS_ID,
        },
        require_any={GOOSE_CLASS_ID, DUCK_CLASS_ID},
        skip_if_unmapped=True,
        display="CritterCompass (crittercompass)",
        license="CC BY 4.0",
        url="https://universe.roboflow.com/crittercompass/crittercompass/dataset/11",
    ),
    dict(
        ws="yolo-ndyef",
        proj="chickens-and-ducks",
        ver=3,
        prefix="cd",
        name_map={"duck": DUCK_CLASS_ID, "chicken": CHICKEN_CLASS_ID},
        require_any={DUCK_CLASS_ID},
        skip_if_unmapped=False,
        display="Chickens and Ducks (yolo-ndyef)",
        license="CC BY 4.0",
        url="https://universe.roboflow.com/yolo-ndyef/chickens-and-ducks/dataset/3",
    ),
    dict(
        ws="katakkwackjib",
        proj="duck-chicken-bird",
        ver=1,
        prefix="dcb",
        name_map={"duck": DUCK_CLASS_ID, "chicken": CHICKEN_CLASS_ID},
        require_any={DUCK_CLASS_ID},
        skip_if_unmapped=True,
        display="duck chicken bird (katakkwackjib)",
        license="CC BY 4.0",
        url="https://universe.roboflow.com/katakkwackjib/duck-chicken-bird/dataset/1",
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


def clean_prior_waterfowl_splits():
    # Archive legacy waterfowl_* if any remain
    moved = 0
    for split in ("train", "val"):
        img_dir = DS / "images" / split
        lbl_dir = DS / "labels" / split
        out_img = BACKUP_DIR / "images" / split
        out_lbl = BACKUP_DIR / "labels" / split
        out_img.mkdir(parents=True, exist_ok=True)
        out_lbl.mkdir(parents=True, exist_ok=True)

        for img in sorted(img_dir.glob("waterfowl_*")):
            shutil.move(str(img), str(out_img / img.name))
            lbl = lbl_dir / (img.stem + ".txt")
            if lbl.exists():
                shutil.move(str(lbl), str(out_lbl / lbl.name))
            moved += 1

        # Remove previously generated goose_rf_* / duck_rf_* / duck_ov_* so rebuild is idempotent
        for prefix in ("goose_rf_", "duck_rf_", "duck_ov_"):
            for img in list(img_dir.glob(f"{prefix}*")):
                img.unlink(missing_ok=True)
                (lbl_dir / (img.stem + ".txt")).unlink(missing_ok=True)

    for bdir in ("waterfowl", "goose", "duck"):
        p = BENCH_V2 / bdir
        if p.exists():
            shutil.rmtree(p)

    # Remove rejected toy/noisy raw downloads
    for bad in ("duck-detector", "duck-dataset", "duck-detect-v1"):
        p = RAW / bad
        if p.exists():
            shutil.rmtree(p)

    if moved:
        print(f"Archived {moved} legacy waterfowl_* images/labels -> {BACKUP_DIR}")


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
    print(f"\n=== {name} ({spec['display']}) ===")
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

    stats = {
        "train": {"goose": 0, "duck": 0, "total_raw": 0},
        "valid": {"goose": 0, "duck": 0, "total_raw": 0},
        "test": {"goose": 0, "duck": 0, "total_raw": 0},
    }

    for split, bench in (("train", False), ("valid", False), ("test", True)):
        img_dir, lbl_dir = find_split_paths(dest_root, split)
        if img_dir is None:
            print(f"  split {split}: MISSING, skipped")
            continue

        images = sorted(
            f for f in img_dir.iterdir()
            if f.suffix.lower() in (".jpg", ".jpeg", ".png")
        )
        stats[split]["total_raw"] = len(images)

        kept = dup = skipped = 0
        for img in images:
            h = md5_bytes(img)
            if h in seen:
                dup += 1
                continue
            lbl = lbl_dir / (img.stem + ".txt")
            annos = []
            cls_ids = set()
            has_unmapped = False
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
                        has_unmapped = True
                        continue
                    dst_cls = id_map[src]
                    cls_ids.add(dst_cls)
                    annos.append(f"{dst_cls} {p[1]} {p[2]} {p[3]} {p[4]}")

            if not annos or not (cls_ids & spec["require_any"]):
                skipped += 1
                continue
            if spec.get("skip_if_unmapped") and has_unmapped:
                skipped += 1
                continue

            has_goose = GOOSE_CLASS_ID in cls_ids
            has_duck = DUCK_CLASS_ID in cls_ids

            if bench:
                # Single-species folders in benchmark_v2
                if has_goose and has_duck:
                    skipped += 1
                    continue
                if has_goose:
                    bench_key = "goose"
                elif has_duck:
                    bench_key = "duck"
                else:
                    skipped += 1
                    continue
                out_img = BENCH_V2 / bench_key
                out_img.mkdir(parents=True, exist_ok=True)
                idx = stats[split][bench_key]
                stem = f"{bench_key}_rf_{spec['prefix']}_{idx:05d}"
                shutil.copy2(img, out_img / f"{stem}{img.suffix.lower()}")
                stats[split][bench_key] += 1
                seen.add(h)
                kept += 1
            else:
                sub = "val" if split == "valid" else "train"
                out_img = DS / "images" / sub
                out_lbl = DS / "labels" / sub
                out_img.mkdir(parents=True, exist_ok=True)
                out_lbl.mkdir(parents=True, exist_ok=True)
                primary = "duck" if has_duck else "goose"
                idx = stats[split][primary]
                stem = f"{primary}_rf_{spec['prefix']}_{idx:05d}"
                shutil.copy2(img, out_img / f"{stem}{img.suffix.lower()}")
                (out_lbl / f"{stem}.txt").write_text("\n".join(annos) + "\n", encoding="utf-8")
                if has_goose:
                    stats[split]["goose"] += 1
                if has_duck:
                    stats[split]["duck"] += 1
                seen.add(h)
                kept += 1

        print(f"  {split}: kept={kept} dup={dup} skipped={skipped} (goose={stats[split]['goose']}, duck={stats[split]['duck']}, raw={len(images)})")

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
        4: "goose",
        5: "muntjac",
        6: "pigeon",
        7: "chicken",
        8: "duck",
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
    clean_prior_waterfowl_splits()
    key = load_api_key()
    rf = Roboflow(api_key=key)
    seen = existing_hashes()
    print(f"existing hashes (clean base): {len(seen)}")

    summary = {}
    for spec in SOURCES:
        summary[spec["proj"]] = process_dataset(spec, rf, seen)

    clear_label_caches()
    print("\n=== FINAL COUNTS ===")
    count_images()
    out = BASE / "datasets" / "roboflow_waterfowl_split_summary.json"
    out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"summary -> {out}")


if __name__ == "__main__":
    main()
