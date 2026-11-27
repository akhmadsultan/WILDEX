import time
from pathlib import Path

import cv2

BASE_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = BASE_DIR / "datasets" / "wildlife_quest" / "images" / "train"
OUT_DIR.mkdir(parents=True, exist_ok=True)

MAX_IMAGES = 60
INTERVAL_S = 2.0
DURATION_S = 180.0

# Streak penghitungan waktu mula dari running, dan komentar(User DV) script:
# press 'q' for early stop or wait until done.

cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)
if not cap.isOpened():
    cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise SystemExit("GAK BISA buka kamera. Tutup aplikasi lain yang memakai webcam lalu coba lagi.")

saved = 0
t_start = time.time()
last_saved = 0.0
print("Mulai record. Arahkan kamera ke handuk/bantal/kamar. Tekan 'q' untuk berhenti lebih awal.")
try:
    while saved < MAX_IMAGES and (time.time() - t_start) < DURATION_S:
        ok, frame = cap.read()
        if not ok or frame is None:
            continue
        small = cv2.resize(frame, (960, int(960 * frame.shape[0] / frame.shape[1])))
        cv2.putText(
            small,
            f"NEGATIF ON  tersimpan: {saved}/{MAX_IMAGES}  (q utk stop)",
            (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (0, 200, 0),
            2,
        )
        cv2.imshow("Cam", small)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
        if time.time() - last_saved >= INTERVAL_S:
            ts = int(time.time() * 1000)
            out = OUT_DIR / f"neg_user_{ts}_{saved:03d}.jpg"
            cv2.imwrite(str(out), frame)
            saved += 1
            last_saved = time.time()
finally:
    cap.release()
    cv2.destroyAllWindows()

print(f"SELESAI - {saved} gambar negatif tersimpan di {OUT_DIR}")
