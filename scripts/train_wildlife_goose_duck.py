"""Train YOLO11n on 9-class wildlife_quest dataset (splitting waterfowl -> goose & duck) on GPU.

Warm-starts from weights/wildlife_quest_best_v7_chicken.pt (if present, else wildlife_quest_best.pt / yolo11n.pt)
while expanding the classification head from 8 -> 9 classes:
  0: deer, 1: spotted_deer, 2: peacock, 3: iguana, 4: goose, 5: muntjac, 6: pigeon, 7: chicken, 8: duck
"""
import shutil
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
RUN_NAME = "wildlife9_goose_duck"


def main():
    base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v7_chicken.pt"
    if not base_weights.exists():
        base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    if not base_weights.exists():
        base_weights = BASE_DIR / "yolo11n.pt"

    print("=" * 70)
    print("Training AI Wildlife Quest YOLO Model (9 Classes: Split Goose & Duck)")
    print(f"   Data config  : {YAML_PATH}")
    print(f"   Init weights : {base_weights}")
    print("   Device       : 0 (NVIDIA GeForce RTX 4060 Laptop GPU)")
    print("=" * 70)

    OUTPUT_WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)
    RUN_PROJECT.mkdir(parents=True, exist_ok=True)

    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    backup_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_backup_pre_goose_duck.pt"
    if target_weights.exists() and not backup_weights.exists():
        shutil.copy2(target_weights, backup_weights)
        print(f"   Backed up current weights -> {backup_weights.name}")

    model = YOLO(str(base_weights))

    model.train(
        data=str(YAML_PATH),
        epochs=25,
        imgsz=640,
        batch=24,
        device=0,
        workers=1,
        optimizer="auto",
        patience=10,
        plots=True,
        project=str(RUN_PROJECT),
        name=RUN_NAME,
        exist_ok=True,
    )

    run_best_weights = RUN_PROJECT / RUN_NAME / "weights" / "best.pt"
    tagged_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v8_goose_duck.pt"

    if run_best_weights.exists():
        shutil.copy2(run_best_weights, target_weights)
        shutil.copy2(run_best_weights, tagged_weights)
        print("\n" + "=" * 70)
        print("Training Successful! Best model saved to:")
        print(f"   -> {target_weights} ({target_weights.stat().st_size / 1e6:.2f} MB)")
        print(f"   -> {tagged_weights}")
        print("=" * 70)
    else:
        print(f"[!] Warning: best.pt not found at expected location: {run_best_weights}")


if __name__ == "__main__":
    main()
