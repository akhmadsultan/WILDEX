import time
import cv2
import numpy as np
import logging
from typing import Optional, List

from app.config import settings
from app.exceptions import InvalidImageException, ImageTooLargeException, ModelNotLoadedException
from app.model_manager import model_manager
from app.repositories.content_repository import content_repository
from app.schemas import DetectionResponse, DetectionItem, BoundingBox

logger = logging.getLogger("ai_wildlife.detection_service")

# Generic parent class -> Specific child species mapping
HIERARCHICAL_CLASSES = {
    "bird": {"pigeon", "dove", "peacock", "green peacock", "white peacock", "goose", "duck", "swan", "eagle", "chicken", "rooster", "hen"},
    "peacock": {"green peacock", "white peacock"},
    "deer": {"spotted deer", "muntjac"},
    "horse": {"muntjac", "zebra"},
    "cow": {"muntjac", "deer", "spotted deer"},
    "sheep": {"muntjac", "deer", "spotted deer"},
    "bear": {"iguana", "muntjac"},
    "elephant": {"iguana"},
    "cat": {"lion", "tiger", "leopard"},
    "dog": {"wolf"}
}


def compute_iou(b1: BoundingBox, b2: BoundingBox) -> float:
    """Compute Intersection-over-Union between two bounding boxes."""
    ix1 = max(b1.x1, b2.x1)
    iy1 = max(b1.y1, b2.y1)
    ix2 = min(b1.x2, b2.x2)
    iy2 = min(b1.y2, b2.y2)

    inter_w = max(0.0, ix2 - ix1)
    inter_h = max(0.0, iy2 - iy1)
    inter_area = inter_w * inter_h

    if inter_area <= 0.0:
        return 0.0

    area1 = (b1.x2 - b1.x1) * (b1.y2 - b1.y1)
    area2 = (b2.x2 - b2.x1) * (b2.y2 - b2.y1)
    union_area = area1 + area2 - inter_area
    if union_area <= 0.0:
        return 0.0

    return inter_area / union_area


def suppress_hierarchical_duplicates(items: List[DetectionItem], iou_threshold: float = 0.5) -> List[DetectionItem]:
    """
    Suppress generic overlapping classes in favor of more fine-grained species
    (e.g., keep 'pigeon' and drop 'bird' if they overlap on the same creature).
    Also deduplicates exact identical/synonym classes with heavy overlap.
    """
    if len(items) <= 1:
        return items

    # Sort by specificity first (specific species beat generic parents), then confidence
    generic_parents = set(HIERARCHICAL_CLASSES.keys())
    sorted_items = sorted(
        items,
        key=lambda x: (x.class_name.lower().strip() not in generic_parents, x.confidence),
        reverse=True
    )
    suppressed_indices = set()

    n = len(sorted_items)
    for i in range(n):
        if i in suppressed_indices:
            continue
        c1 = sorted_items[i].class_name.lower().strip()

        for j in range(i + 1, n):
            if j in suppressed_indices:
                continue
            c2 = sorted_items[j].class_name.lower().strip()

            iou = compute_iou(sorted_items[i].bbox, sorted_items[j].bbox)
            if iou < iou_threshold:
                continue

            # Case 1: item i is generic parent, item j is specific child
            if c1 in HIERARCHICAL_CLASSES and c2 in HIERARCHICAL_CLASSES[c1]:
                suppressed_indices.add(i)
                break

            # Case 2: item j is generic parent, item i is specific child
            if c2 in HIERARCHICAL_CLASSES and c1 in HIERARCHICAL_CLASSES[c2]:
                suppressed_indices.add(j)
                continue

            # Hierarchical pairs are handled by Case 1/2 above; never let Case 3
            # delete a specific detection in favor of a generic one
            if (c1 in HIERARCHICAL_CLASSES and c2 in HIERARCHICAL_CLASSES[c1]) or (
                c2 in HIERARCHICAL_CLASSES and c1 in HIERARCHICAL_CLASSES[c2]
            ):
                continue

            # Case 3: Same class or heavy duplicate overlap (IoU >= 0.70)
            if c1 == c2 or iou >= 0.70:
                # Keep item i (higher confidence), suppress item j
                suppressed_indices.add(j)

    return [sorted_items[k] for k in range(n) if k not in suppressed_indices]


class DetectionService:
    def __init__(self):
        self.max_bytes = settings.max_upload_size_mb * 1024 * 1024

    async def detect_from_bytes(
        self,
        image_bytes: bytes,
        confidence_threshold: Optional[float] = None,
        prefer_world: bool = False,
        target: Optional[str] = None,
    ) -> DetectionResponse:
        # Validate payload size
        if not image_bytes or len(image_bytes) == 0:
            raise InvalidImageException("Empty image data provided.")

        if len(image_bytes) > self.max_bytes:
            raise ImageTooLargeException(f"Image size exceeds limit of {settings.max_upload_size_mb}MB.")

        # Decode image safely with OpenCV
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None or img.size == 0:
            raise InvalidImageException("Failed to decode image. Ensure format is valid JPEG, PNG, or WebP.")

        h, w = img.shape[:2]
        if h <= 0 or w <= 0:
            raise InvalidImageException(f"Invalid image dimensions: {w}x{h}")

        # Peningkatan kontras adaptif dinamis (CLAHE ringan) untuk mengatasi pencahayaan redup atau silau layar
        try:
            lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
            l_channel, a_channel, b_channel = cv2.split(lab)
            clahe = cv2.createCLAHE(clipLimit=1.8, tileGridSize=(8, 8))
            cl = clahe.apply(l_channel)
            limg = cv2.merge((cl, a_channel, b_channel))
            img = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)
        except Exception as e:
            logger.debug("CLAHE enhancement skipped: %s", e)

        # Check model loaded
        if not model_manager.is_loaded:
            raise ModelNotLoadedException("YOLO model is not ready.")

        target_classes = None
        target_animal = None
        if prefer_world and target:
            target_animal = content_repository.get_quest_animal(target)
            if target_animal:
                target_classes = content_repository.get_quest_detection_classes(target)

        # Quest (model wildlife fine-tuned / fallback YOLO-World):
        # Jika target hewan ditentukan, gunakan ambang per-kelas target (misal peacock: 0.30, iguana: 0.35)
        # agar target spesifik tidak terpotong di level YOLO inference awal.
        if prefer_world:
            if confidence_threshold is not None:
                conf = confidence_threshold
            elif target_animal:
                conf = settings.quest_class_min_confidence.get(
                    target_animal["animal_id"], settings.quest_confidence_threshold
                )
            else:
                conf = settings.quest_confidence_threshold
            conf = max(0.05, min(0.95, float(conf)))
        else:
            conf = confidence_threshold if confidence_threshold is not None else settings.confidence_threshold
            conf = max(0.05, min(0.95, float(conf)))

        start_time = time.perf_counter()

        predict_res = await model_manager.predict_async(
            image_np=img,
            conf=conf,
            # Quest YOLO-World uses a smaller input size (≈58% fewer pixels than 640)
            # for speed; the fine-tuned wildlife detector was trained at 640 and is
            # fast enough on CPU, so it infers at full scale for max accuracy.
            imgsz=(settings.inference_img_size if model_manager.quest_model_type == "wildlife" else settings.quest_inference_img_size) if prefer_world else settings.inference_img_size,
            prefer_world=prefer_world,
            target=target if prefer_world else None,
            target_classes=target_classes,
        )

        # Unpack — third element is always [] (kept for interface compatibility)
        results, active_names, _unused_quest_boxes = predict_res

        inference_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)

        detections: List[DetectionItem] = []

        if results and len(results) > 0:
            result = results[0]
            boxes = result.boxes

            if boxes is not None and len(boxes) > 0:
                for box in boxes:
                    cls_id = int(box.cls[0].item())
                    cls_name = active_names.get(cls_id, f"class_{cls_id}")
                    score = float(box.conf[0].item())

                    xyxy = box.xyxy[0].tolist()
                    # Clip coordinates to image boundary
                    x1 = max(0.0, min(float(w), xyxy[0]))
                    y1 = max(0.0, min(float(h), xyxy[1]))
                    x2 = max(0.0, min(float(w), xyxy[2]))
                    y2 = max(0.0, min(float(h), xyxy[3]))

                    category = content_repository.get_category_for_class(cls_name)
                    display_name = content_repository.get_display_name_for_class(cls_name)

                    detections.append(
                        DetectionItem(
                            class_id=cls_id,
                            class_name=cls_name,
                            display_name=display_name,
                            category=category,
                            confidence=round(score, 3),
                            bbox=BoundingBox(
                                x1=round(x1, 1),
                                y1=round(y1, 1),
                                x2=round(x2, 1),
                                y2=round(y2, 1),
                            )
                        )
                    )

        # ── Quest post-processing: map every detection to the active target ──
        # Raw YOLO-World labels outside the 7 quest animals (e.g. 'horse',
        # 'sheep', 'cat') are relabeled to the nearest quest animal, and
        # only the single best-confidence box for the active target is kept.
        # This prevents "Rusa" terdeteksi sebagai Kuda + Rusa Tutul sekaligus.
        if prefer_world and detections:
            if target_animal:
                target_id = target_animal["animal_id"]
                target_min_conf = settings.quest_class_min_confidence.get(
                    target_id, settings.quest_confidence_threshold
                )
                mapped: List[DetectionItem] = []
                for det in detections:
                    # Only keep detections that belong to the active target
                    if content_repository.matches_quest_target(det.class_name, target_id):
                        # Always enforce per-class minimum threshold in Quest mode
                        # so low-conf noise (e.g. iguana ghost-scan) cannot slip through
                        if det.confidence < target_min_conf:
                            continue
                        det.class_name = target_id
                        det.display_name = target_animal["common_name"]
                        det.category = "animal"
                        mapped.append(det)
                detections = mapped
                # Keep only the highest-confidence box (best coverage of the body)
                if detections:
                    detections = [max(detections, key=lambda d: d.confidence)]
            else:
                # No target known (legacy): relabel each detection to its
                # nearest quest animal; drop labels outside the 7 animals.
                relabeled: List[DetectionItem] = []
                for det in detections:
                    nearest = content_repository.map_detection_to_quest_animal(det.class_name)
                    if nearest:
                        qa = content_repository.get_quest_animal(nearest)
                        det.class_name = nearest
                        det.display_name = qa["common_name"] if qa else det.display_name
                        det.category = "animal"
                        relabeled.append(det)
                # Deduplicate: one box per quest animal (highest confidence)
                best_by_animal: dict = {}
                for det in relabeled:
                    cur = best_by_animal.get(det.class_name)
                    if cur is None or det.confidence > cur.confidence:
                        best_by_animal[det.class_name] = det
                detections = list(best_by_animal.values())

        # Hierarchical suppression: Explore uses COCO hierarchy;
        # Quest use per-target filtering above (no generic-parent suppression).
        if not prefer_world:
            detections = suppress_hierarchical_duplicates(detections, iou_threshold=0.50)

        # Sort detections by confidence descending
        detections.sort(key=lambda d: d.confidence, reverse=True)

        # Count animals and objects accurately from final filtered detections
        animal_count = sum(1 for d in detections if d.category == "animal")
        object_count = sum(1 for d in detections if d.category != "animal")

        return DetectionResponse(
            success=True,
            detections=detections,
            count=len(detections),
            animal_count=animal_count,
            object_count=object_count,
            image_width=w,
            image_height=h,
            inference_time_ms=inference_time_ms,
            timestamp=time.time()
        )


detection_service = DetectionService()
