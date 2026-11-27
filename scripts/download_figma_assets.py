"""Download vector SVGs and PNG logo/images directly from Figma API for AI Wildlife Explorer."""
import os
import sys
import urllib.request
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
ICONS_DIR = BASE / "frontend" / "assets" / "icons"
IMAGES_DIR = BASE / "frontend" / "assets" / "images"
SILHOUETTES_DIR = IMAGES_DIR / "silhouettes"
CARDS_DIR = IMAGES_DIR / "cards"

for directory in (ICONS_DIR, IMAGES_DIR, SILHOUETTES_DIR, CARDS_DIR):
    directory.mkdir(parents=True, exist_ok=True)

FILE_KEY = "vECyYCjCYZv5XIiWTXV0oG"
TOKEN = os.getenv("FIGMA_TOKEN", "").strip()

# SVG Icons to export
SVG_MAP = {
    "4:6": ("icon-target.svg", ICONS_DIR),
    "4:110": ("icon-target-cream.svg", ICONS_DIR),
    "4:12": ("icon-search.svg", ICONS_DIR),
    "4:10": ("icon-trophy.svg", ICONS_DIR),
    "4:33": ("icon-trophy-orange.svg", ICONS_DIR),
    "4:90": ("icon-timer.svg", ICONS_DIR),
    "4:202": ("icon-cross.svg", ICONS_DIR),
    "4:231": ("icon-check.svg", ICONS_DIR),
}

# PNG Images to export (scale=2)
PNG_MAP = {
    "4:17": ("logo-hunt-n-fun.png", IMAGES_DIR, 2),
    "4:87": ("sample-iguana.png", IMAGES_DIR, 2),
    # Clue silhouettes
    "118:228": ("iguana.png", SILHOUETTES_DIR, 2),
    "118:486": ("goose.png", SILHOUETTES_DIR, 2),
    "118:491": ("duck.png", SILHOUETTES_DIR, 2),
    "118:493": ("pigeon.png", SILHOUETTES_DIR, 2),
    "118:494": ("peacock.png", SILHOUETTES_DIR, 2),
    "128:2": ("spotted_deer.png", SILHOUETTES_DIR, 2),
    "118:490": ("deer.png", SILHOUETTES_DIR, 2),
    "118:488": ("chicken.png", SILHOUETTES_DIR, 2),
    # Discovery card respiratory anatomy illustrations
    "101:16": ("iguana.png", CARDS_DIR, 2),
    "76:7": ("goose.png", CARDS_DIR, 2),
    "118:188": ("chicken.png", CARDS_DIR, 2),
    "118:190": ("deer.png", CARDS_DIR, 2),
    "118:192": ("spotted_deer.png", CARDS_DIR, 2),
    "118:194": ("peacock.png", CARDS_DIR, 2),
    "118:484": ("pigeon.png", CARDS_DIR, 2),
    "118:482": ("duck.png", CARDS_DIR, 2),
}


def download_file(url, target_path):
    req = urllib.request.Request(url, headers={"User-Agent": "AIWildlifeExplorer/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r, open(target_path, "wb") as f:
        f.write(r.read())
    print(f"Downloaded -> {target_path} ({target_path.stat().st_size} bytes)")


def main():
    if not TOKEN:
        print("Error: FIGMA_TOKEN environment variable is required.", file=sys.stderr)
        sys.exit(1)
    print("=== Exporting SVG Icons from Figma ===")
    svg_ids = ",".join(SVG_MAP.keys())
    url = f"https://api.figma.com/v1/images/{FILE_KEY}?ids={svg_ids}&format=svg"
    req = urllib.request.Request(url, headers={"X-Figma-Token": TOKEN})
    with urllib.request.urlopen(req, timeout=30) as r:
        res = json.loads(r.read().decode())
    
    for node_id, svg_url in res.get("images", {}).items():
        if svg_url and node_id in SVG_MAP:
            filename, out_dir = SVG_MAP[node_id]
            download_file(svg_url, out_dir / filename)

    print("\n=== Exporting PNG Images from Figma ===")
    png_ids = ",".join(PNG_MAP.keys())
    url = f"https://api.figma.com/v1/images/{FILE_KEY}?ids={png_ids}&format=png&scale=2"
    req = urllib.request.Request(url, headers={"X-Figma-Token": TOKEN})
    with urllib.request.urlopen(req, timeout=30) as r:
        res = json.loads(r.read().decode())
    
    for node_id, png_url in res.get("images", {}).items():
        if png_url and node_id in PNG_MAP:
            filename, out_dir, _ = PNG_MAP[node_id]
            download_file(png_url, out_dir / filename)

    print("\nAll Figma assets downloaded successfully!")


if __name__ == "__main__":
    main()
