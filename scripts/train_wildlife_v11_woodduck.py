"""Short 6-epoch GPU polish on wildlife_quest after adding Wood Duck / perched duck images."""
import shutil
from pathlib import Path
import torch
from ultralytics import YOLO

torch.backends.cudnn.benchmark = False

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
RUN_NAME = "wildlife11_woodduck"


def main():
    base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v10_fieldfix.pt"
    if not base_weights.exists():
        base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"

    OUTPUT_WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)
    RUN_PROJECT.mkdir(parents=True, exist_ok=True)
    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"

    model = YOLO(str(base_weights))
    model.train(
        data=str(YAML_PATH),
        epochs=6,
        close_mosaic=2,
        imgsz=640,
        batch=16,
        device=0,
        workers=2,
        optimizer="auto",
        patience=5,
        plots=True,
        project=str(RUN_PROJECT),
        name=RUN_NAME,
        exist_ok=True,
    )

    run_best_weights = RUN_PROJECT / RUN_NAME / "weights" / "best.pt"
    tagged_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v11_woodduck.pt"
    if run_best_weights.exists():
        shutil.copy2(run_best_weights, target_weights)
        shutil.copy2(run_best_weights, tagged_weights)
        print(f"Saved updated weights -> {target_weights} & {tagged_weights}")


if __name__ == "__main__":
    main()
