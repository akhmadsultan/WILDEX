
from ultralytics import YOLO
import cv2

# Load model YOLO pretrained COCO
model = YOLO("yolo11n.pt")

# Buka webcam laptop
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    raise RuntimeError("Kamera tidak dapat dibuka. Periksa webcam kamu.")

print("AI Wildlife Explorer aktif. Tekan Q untuk keluar.")

while True:
    ret, frame = cap.read()

    if not ret:
        print("Gagal membaca frame kamera.")
        break

    results = model.predict(
        source=frame,
        conf=0.35,
        verbose=False
    )

    annotated_frame = results[0].plot()

    cv2.imshow("AI Wildlife Explorer - YOLO", annotated_frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
