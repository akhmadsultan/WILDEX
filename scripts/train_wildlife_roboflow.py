"""Train YOLO11n on balanced 7-species wildlife_quest dataset on GPU.
Includes newly merged Roboflow datasets for spotted deer, peacock, deer, waterfowl, pigeon.
"""
import shutil
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
RUN_NAME = "wildlife7_roboflow"


def main():
    print("=" * 70)
    print("🚀 Training AI Wildlife Quest YOLO Model (7 Target Species - Roboflow Merged)")
    print(f"   Data config : {YAML_PATH}")
    print(f"   Model base  : yolo11n.pt")
    print(f"   Device      : 0 (NVIDIA RTX GPU)")
    print("=" * 70)

    OUTPUT_WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)
    RUN_PROJECT.mkdir(parents=True, exist_ok=True)

    model = YOLO("yolo11n.pt")

    results = model.train(
        data=str(YAML_PATH),
        epochs=40,
        imgsz=640,
        batch=32,
        device=0,
        workers=4,
        optimizer="auto",
        patience=15,
        plots=True,
        project=str(RUN_PROJECT),
        name=RUN_NAME,
        exist_ok=True,
    )

    run_best_weights = RUN_PROJECT / RUN_NAME / "weights" / "best.pt"
    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    tagged_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v6_roboflow.pt"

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
