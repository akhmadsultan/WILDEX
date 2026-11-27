import sys
import shutil
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"


def train_wildlife_model(epochs=50, imgsz=640, batch=16):
    print("=" * 70)
    print("🚀 Training AI Wildlife Quest YOLO Model (7 Target Species)")
    print(f"   Data config : {YAML_PATH}")
    print(f"   Epochs      : {epochs}")
    print(f"   Image Size  : {imgsz}")
    print(f"   Batch Size  : {batch}")
    print("=" * 70)

    OUTPUT_WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)

    # Initialize from YOLO11n pretrained backbone (yolo11s collapsed in previous run: mAP50 0.143)
    model = YOLO("yolo11n.pt")

    # Clean existing training run directory to keep clean
    run_project = BASE_DIR / "runs" / "wildlife_train"
    if run_project.exists():
        shutil.rmtree(run_project, ignore_errors=True)

    # Train
    results = model.train(
        data=str(YAML_PATH),
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        device=0,
        workers=4,
        optimizer="auto",
        patience=25,
        plots=True,
        project=str(run_project),
        name="wildlife7"
    )

    # Copy the best weights to weights/wildlife_quest_best.pt
    run_best_weights = run_project / "wildlife7" / "weights" / "best.pt"
    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"

    if run_best_weights.exists():
        shutil.copy2(run_best_weights, target_weights)
        print("\n" + "=" * 70)
        print(f"🎉 Training Successful! Best model saved to:")
        print(f"   -> {target_weights} ({target_weights.stat().st_size / 1e6:.2f} MB)")
        print("=" * 70)
    else:
        print(f"[!] Warning: best.pt not found at expected location: {run_best_weights}")


if __name__ == "__main__":
    train_wildlife_model(epochs=50, imgsz=640, batch=16)
