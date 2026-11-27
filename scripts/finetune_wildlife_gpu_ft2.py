import shutil
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
INIT_WEIGHTS = BASE_DIR / "runs" / "wildlife_train" / "wildlife7_iguana_rf" / "weights" / "last.pt"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"


def save_outputs():
    run_best = RUN_PROJECT / "wildlife7_iguana_rf_ft2" / "weights" / "best.pt"
    if run_best.exists():
        target_main = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
        target_tagged = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v4_iguana_rf_ft2.pt"
        shutil.copy2(run_best, target_main)
        shutil.copy2(run_best, target_tagged)
        print(f"BEST_SAVED {target_main}")
        print(f"BEST_SAVED {target_tagged}")
    else:
        print("BEST_NOT_FOUND")


if __name__ == "__main__":
    model = YOLO(str(INIT_WEIGHTS))
    model.train(
        data=str(YAML_PATH),
        epochs=12,
        imgsz=640,
        batch=16,
        device=0,
        workers=4,
        optimizer="SGD",
        lr0=0.001,
        lrf=0.1,
        cos_lr=True,
        patience=12,
        plots=True,
        verbose=True,
        project=str(RUN_PROJECT),
        name="wildlife7_iguana_rf_ft2",
        exist_ok=True,
    )
    save_outputs()
