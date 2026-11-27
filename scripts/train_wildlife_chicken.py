"""Train YOLO11n on 8-species wildlife_quest dataset (adding class 7: chicken) on GPU.

Warm-starts from weights/wildlife_quest_best_v6_roboflow.pt (if present, else yolo11n.pt)
so all backbone/neck/box weights already tuned on the 7 wildlife species transfer cleanly
while expanding the classification head from 7 -> 8 classes.
"""
import shutil
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
RUN_NAME = "wildlife8_chicken"


def main():
    base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v6_roboflow.pt"
    if not base_weights.exists():
        base_weights = BASE_DIR / "yolo11n.pt"

    print("=" * 70)
    print("Training AI Wildlife Quest YOLO Model (8 Species: +Chicken)")
    print(f"   Data config  : {YAML_PATH}")
    print(f"   Init weights : {base_weights}")
    print(f"   Device       : 0 (NVIDIA GeForce RTX 4060 Laptop GPU)")
    print("=" * 70)

    OUTPUT_WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)
    RUN_PROJECT.mkdir(parents=True, exist_ok=True)

    # Backup current active weights before overwriting
    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    backup_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_backup_pre_chicken.pt"
    if target_weights.exists() and not backup_weights.exists():
        shutil.copy2(target_weights, backup_weights)
        print(f"   Backed up current weights -> {backup_weights.name}")

    model = YOLO(str(base_weights))

    model.train(
        data=str(YAML_PATH),
        epochs=25,
        imgsz=640,
        batch=32,
        device=0,
        workers=4,
        optimizer="auto",
        patience=10,
        plots=True,
        project=str(RUN_PROJECT),
        name=RUN_NAME,
        exist_ok=True,
    )

    run_best_weights = RUN_PROJECT / RUN_NAME / "weights" / "best.pt"
    tagged_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v7_chicken.pt"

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
