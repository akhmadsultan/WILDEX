"""Extra dataset v2 via Openverse (CC Flickr photos). JPG only, dedup,
labeled by World+FT union (generic bird/deer boxes in species-specific
search images are labeled as the target species). No fallback box."""
import hashlib, json, random, shutil, time, urllib.request
from pathlib import Path
import cv2
from ultralytics import YOLO

BASE = Path(__file__).resolve().parent.parent
DS = BASE / "datasets" / "wildlife_quest"
BENCH = BASE / "datasets" / "benchmark"
RAW = DS / "raw_extra2"
TARGET_TOTAL = 50
BAD = ["tattoo", "feather", "microscope", "map", "illustration", "painting", "statue", "sculpture", "fossil", "bone", "egg", "drawing", "icon", "logo", "cartoon", "stuffed", "museum specimen", "skeleton", "skull"]

SPECIES = [
    (0, "deer", ["Rusa timorensis deer", "deer animal forest", "sambar deer"], {"deer", "bird", "horse", "cow", "sheep", "spotted deer", "muntjac"}),
    (1, "spotted_deer", ["chital spotted deer", "Axis axis deer", "spotted deer animal"], {"spotted deer", "deer", "horse", "cow", "sheep"}),
    (2, "peacock", ["peacock Pavo cristatus", "green peacock", "peacock bird", "white peacock"], {"peacock", "green peacock", "white peacock", "bird"}),
    (3, "iguana", ["green iguana", "Iguana iguana lizard"], {"iguana", "bird", "cat", "dog"}),
    (4, "waterfowl", ["goose animal", "duck animal swan", "Anser goose", "duck swan lake"], {"goose", "duck", "swan", "waterfowl", "bird"}),
    (5, "muntjac", ["muntjac deer", "barking deer Muntiacus", "muntjac animal"], {"muntjac", "deer", "spotted deer", "horse", "cow", "sheep", "dog"}),
    (6, "pigeon", ["pigeon Columba livia", "dove pigeon bird", "rock pigeon"], {"pigeon", "dove", "bird"}),
]

def md5(p): 
    h=hashlib.md5(); h.update(p.read_bytes()); return h.hexdigest()

def existing():
    s=set()
    for root in [DS/"images", BENCH]:
        for f in root.rglob("*.*"):
            if f.suffix.lower() in (".jpg",".jpeg",".png"):
                try: s.add(md5(f))
                except Exception: pass
    return s

def counts():
    c={}
    for split in ("train","val"):
        for f in (DS/"images"/split).glob("*.*"):
            for _,n,*_ in SPECIES:
                if f.name.startswith(n+"_"): c[n]=c.get(n,0)+1
    return c

def ov_search(query, page, per=50):
    url = f"https://api.openverse.org/v1/images/?q={urllib.request.quote(query)}&per_page={per}&page={page}&fields=url,title,foreign_landing_url"
    req = urllib.request.Request(url, headers={"User-Agent":"AIWildlifeExplorer/1.0"})
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode())

def main():
    cnt = counts(); print(f"Existing: {cnt} target={TARGET_TOTAL}")
    seen = existing(); print(f"hashes: {len(seen)}")
    RAW.mkdir(parents=True, exist_ok=True)
    world = YOLO(str(BASE/"yolov8s-worldv2.pt"))
    quest = YOLO(str(BASE/"weights"/"wildlife_quest_best.pt"))
    random.seed(42)
    for cls_id, name, queries, world_ok in SPECIES:
        have = cnt.get(name,0); need = TARGET_TOTAL-have
        if need<=0: print(f"[{name}] skip {have}"); continue
        print(f"\n--- [{name}] have={have} need={need} ---")
        kept=[]
        for q in queries:
            if len(kept)>=need+10: break
            for page in range(1,7):
                if len(kept)>=need+10: break
                try: data = ov_search(q, page)
                except Exception as e: print(f"  search fail {q} p{page}: {e}"); break
                results = data.get("results",[])
                if not results: break
                for r in results:
                    if len(kept)>=need+10: break
                    title=(r.get("title") or "").lower(); url=r.get("url") or ""
                    if any(b in title for b in BAD): continue
                    if not url.lower().split("?")[0].endswith((".jpg",".jpeg")): continue
                    dest = RAW/f"{name}_c{len(kept)}_{page}_{hash(url)%9999}.jpg"
                    try:
                        req=urllib.request.Request(url, headers={"User-Agent":"AIWildlifeExplorer/1.0"})
                        dest.write_bytes(urllib.request.urlopen(req,timeout=25).read())
                    except Exception: continue
                    if dest.stat().st_size<25000: dest.unlink(missing_ok=True); continue
                    h=md5(dest)
                    if h in seen: dest.unlink(missing_ok=True); continue
                    img=cv2.imread(str(dest))
                    if img is None or min(img.shape[:2])<200: dest.unlink(missing_ok=True); continue
                    boxes=[]  # (cls_name, conf, xywhn)
                    # World union
                    try:
                        wr = world.predict(str(dest), conf=0.20, verbose=False)[0]
                        if wr.boxes is not None:
                            for b in wr.boxes:
                                cn = world.names[int(b.cls[0])].lower()
                                if cn in world_ok:
                                    boxes.append((cn, float(b.conf[0]), b.xywhn[0].tolist()))
                    except Exception: pass
                    # FT model
                    try:
                        qr = quest.predict(str(dest), conf=0.20, verbose=False)[0]
                        if qr.boxes is not None:
                            for b in qr.boxes:
                                cn_raw = quest.names[int(b.cls[0])].lower()
                                cn = cn_raw.replace("_"," ")
                                # FT class must match target species (or its exact name)
                                if cn_raw==name or cn in {s.replace("_"," ") for s in world_ok}:
                                    boxes.append((cn, float(b.conf[0]), b.xywhn[0].tolist()))
                    except Exception: pass
                    if not boxes:
                        dest.unlink(missing_ok=True); continue
                    # dedupe boxes IoU approx by center distance: keep highest conf per similar center
                    boxes.sort(key=lambda x:-x[1])
                    final=[]
                    for cn,cf,xy in boxes:
                        if any(abs(xy[0]-f[2][0])<0.1 and abs(xy[1]-f[2][1])<0.1 for f in final): continue
                        final.append((cn,cf,xy))
                    annos=[f"{cls_id} {x:.6f} {y:.6f} {w:.6f} {hh:.6f}" for _,_,(x,y,w,hh) in final]
                    seen.add(h); kept.append((dest,annos))
                    print(f"  + {len(kept)}/{need} {title[:40]!r} boxes={len(final)} {[f[0] for f in final]}")
        random.shuffle(kept)
        split=int(len(kept)*0.8)
        for i,(src,annos) in enumerate(kept):
            sp="train" if i<split else "val"
            dst=DS/"images"/sp/f"{name}_extra2_{i:03d}.jpg"; lbl=DS/"labels"/sp/f"{name}_extra2_{i:03d}.txt"
            if dst.exists(): continue
            shutil.copy2(src,dst); lbl.write_text("\n".join(annos)+"\n",encoding="utf-8")
        print(f"  -> added train={split} val={len(kept)-split}")
    shutil.rmtree(RAW, ignore_errors=True)
    print("\nFinal:", counts())

if __name__=="__main__": main()
