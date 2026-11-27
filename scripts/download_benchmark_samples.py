import os
import json
import time
import urllib.request
import urllib.parse
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = BASE_DIR / "datasets" / "benchmark"

HEADERS = {
    "User-Agent": "AIWildlifeExplorerBenchmark/1.0 (https://github.com/wildlife; contact@wildlife.local)"
}

SPECIES_CATEGORIES = {
    "deer": ["Category:Rusa_timorensis", "Category:Cervus_elaphus"],
    "spotted_deer": ["Category:Axis_axis"],
    "muntjac": ["Category:Muntiacus_muntjak", "Category:Muntiacus_reevesi"],
    "green_peacock": ["Category:Pavo_muticus"],
    "white_peacock": ["Category:Pavo_cristatus_mut._alba"],
    "peacock": ["Category:Pavo_cristatus"],
    "goose": ["Category:Anser_anser", "Category:Branta_canadensis"],
    "duck": ["Category:Anas_platyrhynchos"],
    "iguana": ["Category:Iguana_iguana"],
    "pigeon": ["Category:Columba_livia"],
}


def get_category_image_urls(category_title: str, limit: int = 5):
    time.sleep(1.2)
    encoded_title = urllib.parse.quote(category_title)
    api_url = (
        f"https://commons.wikimedia.org/w/api.php"
        f"?action=query&format=json&generator=categorymembers"
        f"&gcmtitle={encoded_title}&gcmtype=file&gcmlimit={limit * 3}"
        f"&prop=imageinfo&iiprop=url|mime|size"
    )

    req = urllib.request.Request(api_url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except Exception as e:
        print(f"  [!] Failed to query category {category_title}: {e}")
        return []

    pages = data.get("query", {}).get("pages", {})
    urls = []
    for page_id, page in pages.items():
        imageinfo = page.get("imageinfo", [])
        if not imageinfo:
            continue
        info = imageinfo[0]
        mime = info.get("mime", "")
        url = info.get("url", "")
        size = info.get("size", 0)

        # Only real photos (skip maps, illustrations, diagrams, ranges)
        bad_keywords = ["map", "distri", "range", "diagram", "drawing", "section", "skull", "skeleton", "stamp", "icon"]
        url_lower = url.lower()
        if any(bad in url_lower for bad in bad_keywords):
            continue

        if ("jpeg" in mime or "png" in mime or "jpg" in url_lower) and 20_000 < size < 12_000_000:
            urls.append(url)
            if len(urls) >= limit:
                break

    return urls


def search_fallback_urls(query_term: str, limit: int = 5):
    time.sleep(1.2)
    encoded_query = urllib.parse.quote(query_term)
    api_url = (
        f"https://commons.wikimedia.org/w/api.php"
        f"?action=query&format=json&generator=search"
        f"&gsrsearch={encoded_query}&gsrnamespace=6&gsrlimit={limit * 2}"
        f"&prop=imageinfo&iiprop=url|mime|size"
    )

    req = urllib.request.Request(api_url, headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except Exception as e:
        print(f"  [!] Failed search for {query_term}: {e}")
        return []

    pages = data.get("query", {}).get("pages", {})
    urls = []
    for page_id, page in pages.items():
        imageinfo = page.get("imageinfo", [])
        if not imageinfo:
            continue
        info = imageinfo[0]
        mime = info.get("mime", "")
        url = info.get("url", "")
        size = info.get("size", 0)

        bad_keywords = ["map", "distri", "range", "diagram", "drawing", "section", "skull", "skeleton", "stamp", "icon"]
        url_lower = url.lower()
        if any(bad in url_lower for bad in bad_keywords):
            continue

        if ("jpeg" in mime or "png" in mime or "jpg" in url_lower) and 20_000 < size < 12_000_000:
            urls.append(url)
            if len(urls) >= limit:
                break

    return urls


def download_file(url: str, dest_path: Path):
    time.sleep(1.2)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as response, open(dest_path, "wb") as out_file:
        out_file.write(response.read())


def main():
    print(f"Downloading benchmark test images to: {OUTPUT_DIR}")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    summary = {}

    for species_key, categories in SPECIES_CATEGORIES.items():
        species_dir = OUTPUT_DIR / species_key
        species_dir.mkdir(parents=True, exist_ok=True)
        print(f"\nFetching samples for: [{species_key}]...")

        found_urls = []
        for cat in categories:
            urls = get_category_image_urls(cat, limit=4)
            found_urls.extend(urls)
            if len(found_urls) >= 4:
                break

        if len(found_urls) < 3:
            print(f"  Category yielded few results, trying text search fallback for '{species_key}'...")
            fallback_query = species_key.replace("_", " ") + " animal"
            fallback_urls = search_fallback_urls(fallback_query, limit=4)
            found_urls.extend(fallback_urls)

        # Deduplicate
        unique_urls = list(dict.fromkeys(found_urls))[:4]
        downloaded = 0

        for idx, url in enumerate(unique_urls):
            ext = ".jpg" if "png" not in url.lower() else ".png"
            dest = species_dir / f"{species_key}_{idx + 1:02d}{ext}"
            try:
                print(f"  Downloading [{idx + 1}/{len(unique_urls)}]: {url[:70]}...")
                download_file(url, dest)
                downloaded += 1
            except Exception as dl_err:
                print(f"  [!] Failed download: {dl_err}")

        summary[species_key] = downloaded
        print(f"  -> Total downloaded for {species_key}: {downloaded} images")

    print("\n" + "=" * 50)
    print("Benchmark Download Summary:")
    for k, v in summary.items():
        print(f"  - {k:15}: {v} images")
    print("=" * 50)


if __name__ == "__main__":
    main()
