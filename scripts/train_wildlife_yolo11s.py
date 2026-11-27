"""Fine-tune the best wildlife model on the complete 7-species dataset (with 1,300+ Muntjac images added).
Uses YOLO11s backbone or the trained best weights to refine features, including muntjac.
"""
import shutil
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
RUN_NAME = "wildlife7_yolo11s_muntjac"


def main():
    print("=" * 70)
    print("🚀 Training AI Wildlife Quest Model with Complete 7-Species (Muntjac Merged)")
    print(f"   Data config : {YAML_PATH}")
    print(f"   Model base  : yolo11s.pt")
    print(f"   Device      : 0 (NVIDIA RTX GPU)")
    print("=" * 70)

    OUTPUT_WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)
    RUN_PROJECT.mkdir(parents=True, exist_ok=True)

    # Use yolo11s.pt for deeper feature representation of all 7 wildlife classes
    model = YOLO("yolo11s.pt")

    results = model.train(
        data=str(YAML_PATH),
        epochs=25,
        imgsz=640,
        batch=16,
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
    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    tagged_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v7_yolo11s_muntjac.pt"

    if run_best_weights.exists():
        shutil.copy2(run_best_weights, target_weights)
        shutil.copy2(run_best_weights, tagged_weights)
        print("\n" + "=" * 70)
        print("🎉 Training Successful! Best model saved to:")
        print(f"   -> {target_weights} ({target_weights.stat().st_size / 1e6:.2f} MB)")
        print(f"   -> {tagged_weights}")
        print("=" * 70)
    else:
        print(f"[!] Warning: best.pt not found at expected location: {run_best_weights}")


if __name__ == "__main__":
    main()
