import shutil
from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
YAML_PATH = BASE_DIR / "datasets" / "wildlife_quest" / "data.yaml"
INIT_WEIGHTS = BASE_DIR / "weights" / "wildlife_quest_best_pre_iguana_rf.pt"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"

model = YOLO(str(INIT_WEIGHTS))

results = model.train(
    data=str(YAML_PATH),
    epochs=5,
    imgsz=640,
    batch=8,
    device="cpu",
    workers=0,
    optimizer="auto",
    patience=5,
    plots=True,
    verbose=True,
    project=str(RUN_PROJECT),
    name="wildlife7_iguana_rf",
    exist_ok=True,
)

run_best = RUN_PROJECT / "wildlife7_iguana_rf" / "weights" / "best.pt"

if run_best.exists():
    target_main = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    target_tagged = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v3_iguana_rf.pt"
    shutil.copy2(run_best, target_main)
    shutil.copy2(run_best, target_tagged)
    print(f"BEST_SAVED {target_main}")
    print(f"BEST_SAVED {target_tagged}")
else:
    print("BEST_NOT_FOUND")
