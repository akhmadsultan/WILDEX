import time, json, sys
from pathlib import Path
BASE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE))
from fastapi.testclient import TestClient
from main import app
BENCH = BASE / "datasets" / "benchmark"

QUESTS = [
    (1, "Rusa", ["deer"], {"deer"}),
    (2, "Rusa Tutul", ["spotted_deer"], {"spotted deer"}),
    (3, "Merak Hijau & Putih", ["peacock", "green_peacock", "white_peacock"], {"peacock", "green peacock", "white peacock"}),
    (4, "Iguana", ["iguana"], {"iguana"}),
    (5, "Angsa & Bebek", ["duck", "goose"], {"goose", "duck", "swan", "waterfowl"}),
    (6, "Kijang", ["muntjac"], {"muntjac"}),
    (7, "Merpati", ["pigeon"], {"pigeon", "dove"}),
]

def main():
    with TestClient(app) as client:
        print("health:", client.get("/api/health").json())
        print("STRICT RETEST: JPG only, exact only, POST /api/detect conf=0.35 (production default)\n")
        for order, name, folders, exact in QUESTS:
            imgs = []
            for f in folders:
                imgs += sorted((BENCH / f).glob("*.jpg"))
            hit = 0
            for img in imgs:
                t0 = time.perf_counter()
                with img.open("rb") as fh:
                    r = client.post("/api/detect?conf=0.35", files={"file": (img.name, fh, "image/jpeg")})
                ms = (time.perf_counter() - t0) * 1000
                if r.status_code != 200:
                    print(f"  {img.parent.name}/{img.name}: HTTP {r.status_code} {r.text[:120]}")
                    continue
                dets = r.json().get("detections", [])
                classes = [d["class_name"].lower() for d in dets]
                matched = [c for c in classes if c in exact]
                ok = bool(matched)
                hit += ok
                top = f"{classes[0]}:{dets[0]['confidence']:.2f}" if dets else "NONE"
                print(f"  {img.parent.name}/{img.name}: {'EXACT '+str(matched) if ok else 'MISS'} top={top} all={classes} {ms:.0f}ms")
            pct = hit / len(imgs) * 100 if imgs else 0
            verdict = "LOLOS" if pct >= 75 else "GAGAL"
            print(f"{order}. {name}: {hit}/{len(imgs)} ({pct:.0f}%) exact -> {verdict}\n")

if __name__ == "__main__":
    main()
