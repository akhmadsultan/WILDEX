# Dataset Credits — WILDEX

The wildlife_quest dataset is composed of images from the following sources.
All Roboflow Universe datasets below are public and licensed under **CC BY 4.0**.

## Roboflow Universe (object detection, yolov8 export)

| Dataset | URL | License | Quest class |
|---|---|---|---|
| Spotted-deer (model-dev-oreic) v1 | https://universe.roboflow.com/model-dev-oreic/spotted-deer/dataset/1 | CC BY 4.0 | spotted_deer |
| peacock (peacock-qoibg) v8 | https://universe.roboflow.com/peacock-qoibg/peacock-tgsej/dataset/8 | CC BY 4.0 | peacock |
| deer (jeonjuuniv) v1 | https://universe.roboflow.com/jeonjuuniv/deer-hqp4i/dataset/1 | CC BY 4.0 | deer (all named classes merged; class "0" excluded) |
| duck&swan (yolov8obj) v2 | https://universe.roboflow.com/yolov8obj/duck-swan/dataset/2 | CC BY 4.0 | goose (swan) & duck (duck) |
| Large Birds (swedishwildanimals) v1 | https://universe.roboflow.com/swedishwildanimals/large-birds/dataset/1 | CC BY 4.0 | goose (Swan, Canadian Geese, Adult/Baby Canada Goose) & duck (Mallard, Female Mallard) |
| CritterCompass (crittercompass) v11 | https://universe.roboflow.com/crittercompass/crittercompass/dataset/11 | CC BY 4.0 | goose (6 goose species) & duck (Mallard) |
| Chickens and Ducks (yolo-ndyef) v3 | https://universe.roboflow.com/yolo-ndyef/chickens-and-ducks/dataset/3 | CC BY 4.0 | duck & chicken |
| duck chicken bird (katakkwackjib) v1 | https://universe.roboflow.com/katakkwackjib/duck-chicken-bird/dataset/1 | CC BY 4.0 | duck & chicken |
| Pigeon (uncocos) v6 | https://universe.roboflow.com/uncocos/pigeon-v8l3q/dataset/6 | CC BY 4.0 | pigeon |
| Iguana (yolov8-8bfn8) v6 — merged earlier | https://universe.roboflow.com/yolov8-8bfn8/iguana-i4rax/dataset/6 | CC BY 4.0 | iguana |
| Spotting_Chicken (yolotrain) v5 | https://universe.roboflow.com/yolotrain/spotting_chicken/dataset/5 | CC BY 4.0 | chicken (rooster + hen merged) |
| Chicken Detection and Tracking (chickens) v12 | https://universe.roboflow.com/chickens/chicken-detection-and-tracking/dataset/12 | Public Domain | chicken (rooster remapped) |
| Duck Detector (applied-robotic-concepts) v1 | https://universe.roboflow.com/applied-robotic-concepts/duck-detector/dataset/1 | CC BY 4.0 | duck (domestic & farm ducks, base-deduped) |
| Pateros-Ducks 2 (vitors-workspace-fgsfb) v4 | https://universe.roboflow.com/vitors-workspace-fgsfb/pateros-ducks-2/dataset/4 | CC BY 4.0 | duck (Pateros domestic ducks) |
| Duck Detection and Counting (duck-count-detection) v4 | https://universe.roboflow.com/duck-count-detection/duck-detection-and-counting/dataset/4 | CC BY 4.0 | duck (Muscovy & Pateros) |
| Peacock (psg-tech-lxlc6) v5 | https://universe.roboflow.com/psg-tech-lxlc6/peacock-7qkue/dataset/5 | CC BY 4.0 | peacock |
| Peacock Detection (research-project-swjoo) v1 | https://universe.roboflow.com/research-project-swjoo/peacock-detection-elb7k/dataset/1 | CC BY 4.0 | peacock (MalePeacock & Female Peacock) |
| Peafowl 2 (wiings) v1 | https://universe.roboflow.com/wiings/peafowl2/dataset/1 | CC BY 4.0 | peacock (Indian-Peafowl) |
| Chicken Detection (poultry-detection) v1 | https://universe.roboflow.com/poultry-detection/chicken-detection-xdhcf/dataset/1 | CC BY 4.0 | chicken (Home, Orpington, Poland, Susseks) |
| CritterCompass (crittercompass) v11 — Domestic Chicken | https://universe.roboflow.com/crittercompass/crittercompass/dataset/11 | CC BY 4.0 | chicken (Domestic Chicken) |

## Wikimedia Commons / Openverse

The remaining images (non-Roboflow classes) were collected from Wikimedia Commons
and Openverse via the download scripts in `scripts/` (see each script header for
the source queries and license notes).

## Notes

- Labels from Roboflow were remapped to the wildlife_quest class ids
  (see `scripts/merge_roboflow_datasets.py`).
- Images were md5-deduplicated against the existing train/val/benchmark sets.
- Each Roboflow `test` split was held out into `datasets/benchmark_v2/` and is
  never used for training.
- The legacy `datasets/benchmark/` is retained for reference; it contains exact
  duplicates of some train/val images and should not be used as the primary metric.
