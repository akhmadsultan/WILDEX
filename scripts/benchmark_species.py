import asyncio
import time
import json
import sys
from pathlib import Path
from collections import defaultdict

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from app.model_manager import model_manager
from app.services.detection_service import detection_service

BASE_DIR = Path(__file__).resolve().parent.parent

# Support custom benchmark dir via CLI arg or env, defaulting to benchmark_v2 if present
benchmark_arg = None
for arg in sys.argv[1:]:
    if not arg.startswith("-"):
        benchmark_arg = arg
        break

if benchmark_arg:
    BENCHMARK_DIR = Path(benchmark_arg)
elif (BASE_DIR / "datasets" / "benchmark_v2").exists():
    BENCHMARK_DIR = BASE_DIR / "datasets" / "benchmark_v2"
else:
    BENCHMARK_DIR = BASE_DIR / "datasets" / "benchmark"

REPORT_FILE = BENCHMARK_DIR / "benchmark_results.json"

# Ground Truth Species -> Expected specific and generic labels
EXPECTED_LABELS = {
    "deer": {
        "specific": ["deer"],
        "generic": ["sheep", "cow", "horse", "muntjac", "spotted_deer", "spotted deer"],
    },
    "spotted_deer": {
        "specific": ["spotted_deer", "spotted deer", "chital", "axis deer"],
        "generic": ["deer"],
    },
    "muntjac": {
        "specific": ["muntjac"],
        "generic": ["deer", "sheep"],
    },
    "green_peacock": {
        "specific": ["green peacock", "peacock"],
        "generic": ["bird"],
    },
    "white_peacock": {
        "specific": ["white peacock", "peacock"],
        "generic": ["bird"],
    },
    "peacock": {
        "specific": ["peacock"],
        "generic": ["bird"],
    },
    "goose": {
        "specific": ["goose", "swan"],
        "generic": ["duck", "bird"],
    },
    "duck": {
        "specific": ["duck", "mallard"],
        "generic": ["goose", "bird"],
    },
    "waterfowl": {
        "specific": ["goose", "duck", "swan", "angsa", "bebek"],
        "generic": ["bird"],
    },
    "iguana": {
        "specific": ["iguana"],
        "generic": ["lizard", "reptile"],
    },
    "pigeon": {
        "specific": ["pigeon", "dove"],
        "generic": ["bird"],
    },
    "chicken": {
        "specific": ["chicken", "rooster", "hen"],
        "generic": ["bird"],
    },
}


async def run_benchmark():
    print("=" * 70)
    print("🔍 AI Wildlife Explorer — Species Detection Benchmark")
    print("=" * 70)

    # Ensure model is initialized
    print("\n[1/3] Initializing Unified YOLO Model...")
    model_manager.initialize()
    print(f"  Active model: {model_manager.model_name}")
    print(f"  Inference device: {model_manager.device}")
    print(f"  Total classes loaded: {len(model_manager.class_names)}")

    results_by_species = defaultdict(list)
    latencies = []

    species_folders = [d for d in BENCHMARK_DIR.iterdir() if d.is_dir()]
    total_images = sum(len(list(d.glob("*.*"))) for d in species_folders)

    print(f"\n[2/3] Evaluating {total_images} images across {len(species_folders)} species classes...\n")

    for species_dir in sorted(species_folders):
        species_key = species_dir.name
        expected = EXPECTED_LABELS.get(species_key, {"specific": [species_key], "generic": []})

        image_files = sorted([f for f in species_dir.iterdir() if f.suffix.lower() in [".jpg", ".jpeg", ".png"]])
        if not image_files:
            continue

        print(f"--- Evaluating [{species_key.upper()}] ({len(image_files)} images) ---")

        for img_path in image_files:
            with open(img_path, "rb") as f:
                img_bytes = f.read()

            t0 = time.perf_counter()
            detection_res = await detection_service.detect_from_bytes(
                image_bytes=img_bytes,
                confidence_threshold=0.25,
                prefer_world=True
            )
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            latencies.append(elapsed_ms)

            detections = detection_res.detections
            top_det = detections[0] if detections else None

            # Check matching category
            detected_classes = [d.class_name.lower().strip() for d in detections]
            top_class = top_det.class_name.lower().strip() if top_det else "NONE"
            top_conf = top_det.confidence if top_det else 0.0

            is_exact = any(c in expected["specific"] for c in detected_classes)
            is_generic = any(c in expected["generic"] for c in detected_classes) and not is_exact
            is_miss = not (is_exact or is_generic)

            status_str = "EXACT MATCH" if is_exact else ("GENERIC MATCH" if is_generic else "MISLABELED/MISSED")

            print(f"  Image: {img_path.name[:25]:25} -> Top: {top_class:15} (conf: {top_conf:.2f}) [{status_str}] in {elapsed_ms:.1f}ms")

            results_by_species[species_key].append({
                "image": img_path.name,
                "top_class": top_class,
                "top_conf": top_conf,
                "all_detections": [{"class": d.class_name, "conf": d.confidence} for d in detections],
                "is_exact": is_exact,
                "is_generic": is_generic,
                "is_miss": is_miss,
                "latency_ms": round(elapsed_ms, 2)
            })

    # Summary Report
    print("\n" + "=" * 70)
    print("📊 BENCHMARK EVALUATION RESULTS & CONFUSION REPORT")
    print("=" * 70)
    print(f"{'Species':16} | {'Count':5} | {'Exact':7} | {'Generic':8} | {'Miss':6} | {'Avg Conf':8} | {'Status':10}")
    print("-" * 70)

    summary_data = {}

    for species_key, records in results_by_species.items():
        total = len(records)
        exact_count = sum(1 for r in records if r["is_exact"])
        generic_count = sum(1 for r in records if r["is_generic"])
        miss_count = sum(1 for r in records if r["is_miss"])
        avg_conf = sum(r["top_conf"] for r in records) / max(1, total)

        exact_pct = (exact_count / total) * 100
        generic_pct = (generic_count / total) * 100

        if exact_pct >= 75:
            verdict = "✅ JELAS"
        elif exact_pct + generic_pct >= 75:
            verdict = "⚠️ GENERIK"
        else:
            verdict = "❌ AMBIGU"

        print(f"{species_key:16} | {total:5} | {exact_count:2} ({exact_pct:3.0f}%) | {generic_count:2} ({generic_pct:3.0f}%) | {miss_count:2}     | {avg_conf:8.2f} | {verdict:10}")

        summary_data[species_key] = {
            "total_images": total,
            "exact_matches": exact_count,
            "exact_pct": round(exact_pct, 1),
            "generic_matches": generic_count,
            "generic_pct": round(generic_pct, 1),
            "misses": miss_count,
            "avg_confidence": round(avg_conf, 3),
            "verdict": verdict,
            "records": records
        }

    avg_lat = sum(latencies) / max(1, len(latencies))
    print("-" * 70)
    print(f"Average Inference Latency: {avg_lat:.1f} ms per image (Device: {model_manager.device})")
    print("=" * 70)

    # Save to JSON
    with open(REPORT_FILE, "w", encoding="utf-8") as f:
        json.dump({
            "timestamp": time.time(),
            "device": model_manager.device,
            "avg_latency_ms": round(avg_lat, 2),
            "summary": summary_data
        }, f, indent=2)

    print(f"\nReport successfully saved to: {REPORT_FILE}")


if __name__ == "__main__":
    asyncio.run(run_benchmark())
