/**
 * Detection Overlay Service - Renders High-DPI bounding boxes onto canvas.
 */
class DetectionOverlay {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.videoElement = null;
    this.currentDetections = [];
    this.isMirrored = false;
    this.highlightedIndex = -1;
  }

  init(canvas, videoElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.videoElement = videoElement;
  }

  setMirrored(mirrored) {
    this.isMirrored = mirrored;
    if (this.canvas) {
      if (this.isMirrored) {
        this.canvas.classList.add('mirrored');
      } else {
        this.canvas.classList.remove('mirrored');
      }
    }
  }

  resizeToMatchVideo() {
    if (!this.canvas || !this.videoElement) return;

    const rect = this.videoElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0); // reset
    this.ctx.scale(dpr, dpr);
  }

  clear() {
    if (!this.ctx || !this.canvas) return;
    const dpr = window.devicePixelRatio || 1;
    this.ctx.clearRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
  }

  draw(detections, backendWidth, backendHeight) {
    this.currentDetections = detections || [];
    this.resizeToMatchVideo();
    this.clear();

    if (!detections || detections.length === 0 || !this.videoElement) return;

    const rect = this.videoElement.getBoundingClientRect();
    const displayWidth = rect.width;
    const displayHeight = rect.height;

    // Calculate actual video content rectangle inside object-fit: contain
    const videoWidth = this.videoElement.videoWidth || backendWidth;
    const videoHeight = this.videoElement.videoHeight || backendHeight;

    if (!videoWidth || !videoHeight) return;

    const videoAspect = videoWidth / videoHeight;
    const displayAspect = displayWidth / displayHeight;

    let renderWidth, renderHeight, offsetX, offsetY;

    if (displayAspect > videoAspect) {
      renderHeight = displayHeight;
      renderWidth = renderHeight * videoAspect;
      offsetX = (displayWidth - renderWidth) / 2;
      offsetY = 0;
    } else {
      renderWidth = displayWidth;
      renderHeight = renderWidth / videoAspect;
      offsetX = 0;
      offsetY = (displayHeight - renderHeight) / 2;
    }

    const scaleX = renderWidth / backendWidth;
    const scaleY = renderHeight / backendHeight;

    detections.forEach((det, idx) => {
      const isAnimal = det.category === 'animal';
      const isHighlighted = idx === this.highlightedIndex;

      // Scaled coordinates
      const x1 = offsetX + det.bbox.x1 * scaleX;
      const y1 = offsetY + det.bbox.y1 * scaleY;
      const x2 = offsetX + det.bbox.x2 * scaleX;
      const y2 = offsetY + det.bbox.y2 * scaleY;
      const w = x2 - x1;
      const h = y2 - y1;

      // Color palette
      const primaryColor = isAnimal ? '#10b981' : '#0ea5e9';
      const glowColor = isAnimal ? 'rgba(16, 185, 129, 0.4)' : 'rgba(14, 165, 233, 0.4)';
      const bgColor = isAnimal ? 'rgba(13, 40, 24, 0.85)' : 'rgba(10, 25, 40, 0.85)';

      this.ctx.save();

      // Bounding box style
      this.ctx.lineWidth = isHighlighted ? 3 : 2;
      this.ctx.strokeStyle = primaryColor;
      this.ctx.shadowColor = glowColor;
      this.ctx.shadowBlur = isHighlighted ? 12 : 6;

      // Draw rounded rectangle
      this.drawRoundedRect(x1, y1, w, h, 6);
      this.ctx.stroke();

      // Subtle translucent box fill
      this.ctx.fillStyle = isAnimal ? 'rgba(16, 185, 129, 0.08)' : 'rgba(14, 165, 233, 0.08)';
      this.ctx.fill();

      // Draw label pill
      const labelText = `${det.display_name} ${(det.confidence * 100).toFixed(0)}%`;
      this.ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
      const textMetrics = this.ctx.measureText(labelText);
      const pillWidth = textMetrics.width + 16;
      const pillHeight = 22;
      const pillY = Math.max(offsetY, y1 - pillHeight - 4);

      this.ctx.shadowBlur = 0;
      this.ctx.fillStyle = bgColor;
      this.ctx.strokeStyle = primaryColor;
      this.ctx.lineWidth = 1;
      this.drawRoundedRect(x1, pillY, pillWidth, pillHeight, 4);
      this.ctx.fill();
      this.ctx.stroke();

      // Label text
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillText(labelText, x1 + 8, pillY + 15);

      this.ctx.restore();
    });
  }

  drawRoundedRect(x, y, width, height, radius) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius, y);
    this.ctx.lineTo(x + width - radius, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    this.ctx.lineTo(x + width, y + height - radius);
    this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    this.ctx.lineTo(x + radius, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    this.ctx.lineTo(x, y + radius);
    this.ctx.quadraticCurveTo(x, y, x + radius, y);
    this.ctx.closePath();
  }
}

export const detectionOverlay = new DetectionOverlay();
