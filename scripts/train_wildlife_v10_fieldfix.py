"""Fine-tune 9-class WILDEX Quest YOLO11n model on GPU with expanded
domestic duck, closed-tail/female peacock, and home/hen chicken datasets.

Warm-starts from weights/wildlife_quest_best.pt (v9_goose_duck checkpoint).
"""
import shutil
from pathlib import Path
import torch
from ultralytics import YOLO

torch.backends.cudnn.benchmark = False

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
RUN_NAME = "wildlife10_fieldfix"


def main():
    base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v8_goose_duck.pt"
    if not base_weights.exists():
        base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    if not base_weights.exists():
        base_weights = BASE_DIR / "yolo11n.pt"

    print("=" * 70)
    print("Fine-tuning WILDEX Quest YOLO Model (v10 Field-Fix)")
    print(f"   Data config  : {YAML_PATH}")
    print(f"   Init weights : {base_weights}")
    print("   Device       : 0 (NVIDIA GeForce RTX 4060 Laptop GPU)")
    print("=" * 70)

    OUTPUT_WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)
    RUN_PROJECT.mkdir(parents=True, exist_ok=True)

    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    backup_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_backup_pre_fieldfix.pt"
    if target_weights.exists() and not backup_weights.exists():
        shutil.copy2(target_weights, backup_weights)
        print(f"   Backed up current weights -> {backup_weights.name}")

    model = YOLO(str(base_weights))

    model.train(
        data=str(YAML_PATH),
        epochs=12,
        close_mosaic=4,
        imgsz=640,
        batch=16,
        device=0,
        workers=2,
        optimizer="auto",
        patience=8,
        plots=True,
        project=str(RUN_PROJECT),
        name=RUN_NAME,
        exist_ok=True,
    )

    run_best_weights = RUN_PROJECT / RUN_NAME / "weights" / "best.pt"
    tagged_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v10_fieldfix.pt"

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
