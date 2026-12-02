/**
 * Detection Overlay Service - Renders friendly, high-contrast bounding boxes onto canvas.
 * Playful game-style tags with vibrant green for wildlife and blue for everyday objects.
 */
class DetectionOverlay {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.videoElement = null;
    this.currentDetections = [];
    this.isMirrored = false;
    this.highlightedIndex = -1;
    this._trackedTargets = [];
  }

  init(canvas, videoElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.videoElement = videoElement;
    this._trackedTargets = [];
  }

  setMirrored(mirrored) {
    // Mirror is applied by flipping box coordinates in draw() below,
    // NOT via CSS scaleX on the canvas (which would mirror the label text
    // backwards). Only the <video> element itself is CSS-mirrored.
    this.isMirrored = mirrored;
  }

  resizeToMatchVideo() {
    if (!this.canvas || !this.videoElement) return;

    const rect = this.videoElement.getBoundingClientRect();
    // Batasi DPR maks 1.5: kanvas full-screen di DPR 2-3 sangat mahal
    // di-redraw setiap frame deteksi. Garis box tebal jadi tidak terasa bedanya.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    // Resize hanya saat ukuran benar-benar berubah (bukan per frame)
    if (this.canvas.width === targetW && this.canvas.height === targetH &&
        this._lastRectW === rect.width && this._lastRectH === rect.height) {
      return;
    }
    this._lastRectW = rect.width;
    this._lastRectH = rect.height;
    this._lastDpr = dpr;

    this.canvas.width = targetW;
    this.canvas.height = targetH;
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
    this.ctx.scale(dpr, dpr);
  }

  clear() {
    if (!this.ctx || !this.canvas) return;
    const dpr = this._lastDpr || Math.min(window.devicePixelRatio || 1, 1.5);
    this.ctx.clearRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
    this._trackedTargets = [];
  }

  /**
   * Smooth bounding boxes across frames using IoU tracking and EMA smoothing,
   * keeping boxes alive for up to 1400ms if missed temporarily (anti-flicker persistence).
   */
  _smoothDetections(rawDetections) {
    const now = Date.now();
    const MAX_AGE_MS = 1400;
    const ALPHA = 0.65;

    const computeBoxIoU = (b1, b2) => {
      const ix1 = Math.max(b1.x1, b2.x1);
      const iy1 = Math.max(b1.y1, b2.y1);
      const ix2 = Math.min(b1.x2, b2.x2);
      const iy2 = Math.min(b1.y2, b2.y2);
      const iw = Math.max(0, ix2 - ix1);
      const ih = Math.max(0, iy2 - iy1);
      const inter = iw * ih;
      if (inter <= 0) return 0;
      const a1 = (b1.x2 - b1.x1) * (b1.y2 - b1.y1);
      const a2 = (b2.x2 - b2.x1) * (b2.y2 - b2.y1);
      return inter / (a1 + a2 - inter);
    };

    const updated = [];
    const matchedTrackIds = new Set();

    (rawDetections || []).forEach(det => {
      let bestIoU = 0.25;
      let bestTrackIdx = -1;

      this._trackedTargets.forEach((track, idx) => {
        if (track.class_name === det.class_name) {
          const iou = computeBoxIoU(track.bbox, det.bbox);
          if (iou > bestIoU) {
            bestIoU = iou;
            bestTrackIdx = idx;
          }
        }
      });

      if (bestTrackIdx >= 0) {
        matchedTrackIds.add(bestTrackIdx);
        const tr = this._trackedTargets[bestTrackIdx];
        tr.bbox = {
          x1: ALPHA * det.bbox.x1 + (1 - ALPHA) * tr.bbox.x1,
          y1: ALPHA * det.bbox.y1 + (1 - ALPHA) * tr.bbox.y1,
          x2: ALPHA * det.bbox.x2 + (1 - ALPHA) * tr.bbox.x2,
          y2: ALPHA * det.bbox.y2 + (1 - ALPHA) * tr.bbox.y2,
        };
        tr.confidence = ALPHA * det.confidence + (1 - ALPHA) * tr.confidence;
        tr.display_name = det.display_name;
        tr.category = det.category;
        tr.lastSeen = now;
        updated.push(tr);
      } else {
        const newTrack = {
          ...det,
          bbox: { ...det.bbox },
          lastSeen: now
        };
        updated.push(newTrack);
      }
    });

    this._trackedTargets.forEach((track, idx) => {
      if (!matchedTrackIds.has(idx) && (now - track.lastSeen) < MAX_AGE_MS) {
        updated.push(track);
      }
    });

    this._trackedTargets = updated;
    return updated;
  }

  draw(detections, backendWidth, backendHeight) {
    const smoothed = this._smoothDetections(detections);
    this.currentDetections = smoothed;
    this.resizeToMatchVideo();
    this.clear();

    if (!smoothed || smoothed.length === 0 || !this.videoElement) return;

    const rect = this.videoElement.getBoundingClientRect();
    const displayWidth = rect.width;
    const displayHeight = rect.height;

    const videoWidth = this.videoElement.videoWidth || backendWidth;
    const videoHeight = this.videoElement.videoHeight || backendHeight;

    if (!videoWidth || !videoHeight) return;

    // ── object-fit: COVER math ────────────────────────────────────────────
    // CSS video uses object-fit:cover (video fills & crops the frame).
    // Overlay must therefore use the same cover math, NOT contain:
    //   scale = max(displayW/videoW, displayH/videoH)
    //   offset = (display - scaledVideo) / 2   (may be negative = crop)
    const scale = Math.max(displayWidth / videoWidth, displayHeight / videoHeight);
    const scaledW = videoWidth * scale;
    const scaledH = videoHeight * scale;
    const offsetX = (displayWidth - scaledW) / 2;
    const offsetY = (displayHeight - scaledH) / 2;
    // det.bbox berada di ruang gambar capture (backendWidth x backendHeight,
    // maks 640px), BUKAN ruang kamera native — skala harus dari ukuran capture:
    const scaleX = scaledW / backendWidth;
    const scaleY = scaledH / backendHeight;

    const mirror = this.isMirrored;

    smoothed.forEach((det, idx) => {
      const isAnimal = det.category === 'animal';
      const isHighlighted = idx === this.highlightedIndex;

      // Coordinates (backend image space → display space)
      let x1 = offsetX + det.bbox.x1 * scaleX;
      let y1 = offsetY + det.bbox.y1 * scaleY;
      let x2 = offsetX + det.bbox.x2 * scaleX;
      let y2 = offsetY + det.bbox.y2 * scaleY;

      // Mirror: flip X around display center (video is CSS scaleX(-1))
      if (mirror) {
        const fx1 = displayWidth - x2;
        const fx2 = displayWidth - x1;
        x1 = fx1; x2 = fx2;
      }

      // Skip boxes completely outside the visible (cropped) area
      if (x2 < 0 || y2 < 0 || x1 > displayWidth || y1 > displayHeight) return;

      const w = Math.max(10, x2 - x1);
      const h = Math.max(10, y2 - y1);

      // Figma camera overlay style: lime dashed bounding box (#B5DE4B) + Grandstander bold label
      const strokeColor = isAnimal ? '#B5DE4B' : '#1CB0F6';
      const fillTranslucent = isAnimal ? 'rgba(181, 222, 75, 0.10)' : 'rgba(28, 176, 246, 0.10)';

      this.ctx.save();
      const ageMs = det.lastSeen ? (Date.now() - det.lastSeen) : 0;
      if (ageMs > 700) {
        this.ctx.globalAlpha = Math.max(0.35, 1 - (ageMs - 700) / 700);
      }

      // Dashed bounding box matching Figma Quest Mode & Explore Mode
      this.ctx.lineWidth = isHighlighted ? 3.5 : 3;
      this.ctx.strokeStyle = strokeColor;
      this.ctx.fillStyle = fillTranslucent;
      this.ctx.setLineDash([6, 6]);

      this.drawRoundedRect(x1, y1, w, h, 8);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Clean Grandstander label positioned directly above the box
      const confPct = Math.round((det.confidence || 0) * 100);
      const labelText = `${det.display_name} (${confPct}%)`;
      this.ctx.font = '700 22px "Grandstander", "Nunito", system-ui, sans-serif';
      const textMetrics = this.ctx.measureText(labelText);
      const labelX = Math.min(Math.max(8, x1), Math.max(8, displayWidth - textMetrics.width - 8));
      const labelY = Math.max(26, y1 - 8);

      this.ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      this.ctx.shadowBlur = 4;
      this.ctx.shadowOffsetX = 0;
      this.ctx.shadowOffsetY = 2;
      this.ctx.fillStyle = strokeColor;
      this.ctx.fillText(labelText, labelX, labelY);

      this.ctx.restore();
    });
  }

  drawRoundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + width - r, y);
    this.ctx.arcTo(x + width, y, x + width, y + r, r);
    this.ctx.lineTo(x + width, y + height - r);
    this.ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
    this.ctx.lineTo(x + r, y + height);
    this.ctx.arcTo(x, y + height, x, y + height - r, r);
    this.ctx.lineTo(x, y + r);
    this.ctx.arcTo(x, y, x + r, y, r);
    this.ctx.closePath();
  }
}

export const detectionOverlay = new DetectionOverlay();
