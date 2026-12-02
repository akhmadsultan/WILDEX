"""Add labeled training crops/flips from the 3 Unesa aviary Wood Duck photos
(using verified COCO bird bounding boxes remapped to class 8: duck)
and run a gentle 3-epoch GPU polish (lr0=0.002) preserving all other classes.
"""
import shutil
from pathlib import Path
import cv2
import torch
from ultralytics import YOLO

torch.backends.cudnn.benchmark = False

BASE_DIR = Path(__file__).resolve().parent.parent
DS = BASE_DIR / "datasets" / "wildlife_quest"
YAML_PATH = DS / "data.yaml"
OUTPUT_WEIGHTS_DIR = BASE_DIR / "weights"
RUN_PROJECT = BASE_DIR / "runs" / "wildlife_train"
RUN_NAME = "wildlife12_unesa_duck"

DUCK_CLASS_ID = 8

UNESA_PHOTOS = [
    r"C:/Users/User/.gemini/antigravity/brain/e1c103a3-2ff6-4627-97d4-5f4a5325e876/.user_uploaded/media_1795888381896_0b359fae.jpg",
    r"C:/Users/User/.gemini/antigravity/brain/e1c103a3-2ff6-4627-97d4-5f4a5325e876/.user_uploaded/media_1795888381911_eb485f6d.jpg",
    r"C:/Users/User/.gemini/antigravity/brain/e1c103a3-2ff6-4627-97d4-5f4a5325e876/.user_uploaded/media_1795888381969_c81fb74b.jpg",
]


def add_unesa_duck_samples():
    coco = YOLO(str(BASE_DIR / "yolo11n.pt"))
    train_img = DS / "images" / "train"
    train_lbl = DS / "labels" / "train"
    added = 0

    for idx, p_str in enumerate(UNESA_PHOTOS):
        p = Path(p_str)
        if not p.exists():
            continue
        img = cv2.imread(str(p))
        if img is None:
            continue
        h, w = img.shape[:2]

        res = coco.predict(img, conf=0.35, verbose=False, device=0)[0]
        boxes = []
        for b in (res.boxes or []):
            if coco.names[int(b.cls[0])].lower() == "bird":
                x1, y1, x2, y2 = b.xyxy[0].tolist()
                cx = ((x1 + x2) / 2.0) / w
                cy = ((y1 + y2) / 2.0) / h
                bw = (x2 - x1) / w
                bh = (y2 - y1) / h
                if bw > 0.03 and bh > 0.03:
                    boxes.append((cx, cy, bw, bh))
        if not boxes:
            continue

        # 1. Original
        stem0 = f"unesa_woodduck_{idx}_orig"
        cv2.imwrite(str(train_img / f"{stem0}.jpg"), img)
        (train_lbl / f"{stem0}.txt").write_text(
            "\n".join(f"{DUCK_CLASS_ID} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}" for cx, cy, bw, bh in boxes) + "\n",
            encoding="utf-8",
        )
        added += 1

        # 2. Horizontal flip
        flipped = cv2.flip(img, 1)
        stem1 = f"unesa_woodduck_{idx}_flip"
        cv2.imwrite(str(train_img / f"{stem1}.jpg"), flipped)
        (train_lbl / f"{stem1}.txt").write_text(
            "\n".join(f"{DUCK_CLASS_ID} {1.0 - cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}" for cx, cy, bw, bh in boxes) + "\n",
            encoding="utf-8",
        )
        added += 1

        # 3. Mild brightness/contrast variation (simulating sunlit/darker phone exposure)
        bright = cv2.convertScaleAbs(img, alpha=1.15, beta=14)
        stem2 = f"unesa_woodduck_{idx}_bright"
        cv2.imwrite(str(train_img / f"{stem2}.jpg"), bright)
        (train_lbl / f"{stem2}.txt").write_text(
            "\n".join(f"{DUCK_CLASS_ID} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}" for cx, cy, bw, bh in boxes) + "\n",
            encoding="utf-8",
        )
        added += 1

    for cache_file in (DS / "labels").rglob("*.cache"):
        cache_file.unlink()
    print(f"Added {added} Unesa aviary Wood Duck train samples.")


def main():
    add_unesa_duck_samples()

    base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v11_woodduck.pt"
    if not base_weights.exists():
        base_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"
    target_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best.pt"

    model = YOLO(str(base_weights))
    model.train(
        data=str(YAML_PATH),
        epochs=3,
        close_mosaic=1,
        lr0=0.002,
        imgsz=640,
        batch=16,
        device=0,
        workers=2,
        optimizer="AdamW",
        plots=False,
        project=str(RUN_PROJECT),
        name=RUN_NAME,
        exist_ok=True,
    )

    run_best_weights = RUN_PROJECT / RUN_NAME / "weights" / "best.pt"
    tagged_weights = OUTPUT_WEIGHTS_DIR / "wildlife_quest_best_v12_unesa.pt"
    if run_best_weights.exists():
        shutil.copy2(run_best_weights, target_weights)
        shutil.copy2(run_best_weights, tagged_weights)
        print(f"Saved updated weights -> {target_weights} & {tagged_weights}")


if __name__ == "__main__":
    main()
