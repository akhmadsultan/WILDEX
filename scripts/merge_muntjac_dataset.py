"""Download and merge model-dev/barking-deer-7upgp (Muntjac / Barking Deer) into wildlife_quest & benchmark_v2.
Class: 'Deer' -> class 5 ('muntjac')
License: CC BY 4.0
"""
import hashlib
import json
import os
import shutil
from pathlib import Path
import yaml
from roboflow import Roboflow

BASE = Path(__file__).resolve().parent.parent
DS = BASE / "datasets" / "wildlife_quest"
RAW = DS / "raw_roboflow"
BENCH_V2 = BASE / "datasets" / "benchmark_v2"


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
    for root in (DS / "images", BENCH_V2):
        if not root.exists():
            continue
        for f in root.rglob("*.*"):
            if f.suffix.lower() in (".jpg", ".jpeg", ".png"):
                try:
                    s.add(md5_bytes(f))
                except Exception:
                    pass
    return s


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


def main():
    key = load_api_key()
    rf = Roboflow(api_key=key)
    dest_root = RAW / "barking-deer-7upgp"

    print("=== Downloading model-dev/barking-deer-7upgp/1 ===")
    if not (dest_root / "data.yaml").exists():
        if dest_root.exists():
            shutil.rmtree(dest_root)
        rf.workspace("model-dev").project("barking-deer-7upgp").version(1).download("yolov8", location=str(dest_root))
    
    zip_f = dest_root / "roboflow.zip"
    if zip_f.exists():
        zip_f.unlink()

    yaml_path = dest_root / "data.yaml"
    with open(yaml_path, "r", encoding="utf-8") as yf:
        data = yaml.safe_load(yf)
    names = data.get("names", {})
    if isinstance(names, list):
        names = {i: n for i, n in enumerate(names)}
    print("Classes in barking deer dataset:", names)

    # Class map: 'Deer' -> 5 (muntjac)
    id_map = {}
    for cid, cname in names.items():
        if cname.lower().strip() in ["deer", "barking deer", "muntjac"]:
            id_map[cid] = 5
    print("Class ID map:", id_map)

    seen = existing_hashes()
    stats = {"train": 0, "valid": 0, "test": 0}

    for split, is_bench in [("train", False), ("valid", False), ("test", True)]:
        img_dir, lbl_dir = find_split_paths(dest_root, split)
        if img_dir is None:
            print(f"Split {split} not found!")
            continue

        images = sorted(f for f in img_dir.iterdir() if f.suffix.lower() in (".jpg", ".jpeg", ".png"))
        if is_bench:
            out_img = BENCH_V2 / "muntjac"
            out_img.mkdir(parents=True, exist_ok=True)
            out_lbl = None
        else:
            sub = "val" if split == "valid" else "train"
            out_img = DS / "images" / sub
            out_lbl = DS / "labels" / sub
            out_lbl.mkdir(parents=True, exist_ok=True)

        kept = 0
        for img in images:
            h = md5_bytes(img)
            if h in seen:
                continue
            lbl = lbl_dir / (img.stem + ".txt")
            annos = []
            if lbl.exists():
                for line in lbl.read_text(encoding="utf-8").splitlines():
                    p = line.split()
                    if len(p) >= 5:
                        try:
                            src_id = int(p[0])
                        except ValueError:
                            continue
                        if src_id in id_map:
                            annos.append(f"{id_map[src_id]} {p[1]} {p[2]} {p[3]} {p[4]}")
            if not annos:
                continue

            seen.add(h)
            stem = f"muntjac_rf_{stats[split]:05d}"
            dst_img = out_img / f"{stem}{img.suffix.lower()}"
            shutil.copy2(img, dst_img)
            if out_lbl:
                (out_lbl / f"{stem}.txt").write_text("\n".join(annos) + "\n", encoding="utf-8")
            stats[split] += 1
            kept += 1

        print(f"Split {split}: kept {kept} of {len(images)}")

    print("=== Finished Merging Muntjac ===")
    print("Added stats:", stats)


if __name__ == "__main__":
    main()
