/**
 * Camera Service - Manages browser webcam stream and devices.
 */
class CameraService {
  constructor() {
    this.stream = null;
    this.videoElement = null;
    this.activeDeviceId = null;
    this.availableDevices = [];
    this.isMirrored = false;
    this.state = 'idle'; // 'idle', 'requesting', 'active', 'stopped', 'error'
    this.onStateChange = null;

    // Zoom state
    this.currentZoom = 1.0;
    this.minZoom = 1.0;
    this.maxZoom = 1.0;
    this.zoomStep = 0.1;
    this.hasNativeZoom = false;
    this.onZoomChange = null;

    // Gesture tracking
    this._touchDistStart = 0;
    this._zoomAtTouchStart = 1.0;
    this._touchStartPos = null;
    this._touchStartTime = 0;
    this._isPinching = false;
  }

  setState(newState, detail = '') {
    this.state = newState;
    if (typeof this.onStateChange === 'function') {
      this.onStateChange(newState, detail);
    }
  }

  async getDevices() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        return [];
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.availableDevices = devices.filter(d => d.kind === 'videoinput');
      return this.availableDevices;
    } catch (err) {
      console.warn('Could not enumerate video devices:', err);
      return [];
    }
  }

  showFocusRing(x, y, parentElement) {
    if (!parentElement) return;
    const ring = document.createElement('div');
    ring.className = 'camera-focus-ring';
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    parentElement.appendChild(ring);

    setTimeout(() => {
      if (ring && ring.parentNode) {
        ring.parentNode.removeChild(ring);
      }
    }, 850);
  }

  attachFocusHandlers(videoElement) {
    if (!videoElement) return;
    videoElement.style.cursor = 'crosshair';

    // Click handler (Desktop or single mouse click)
    videoElement.onclick = async (e) => {
      if (this._isPinching) return;
      await this.triggerFocusAt(e.clientX, e.clientY, videoElement);
    };

    // Touch handlers for mobile (Tap to focus + Pinch to zoom)
    const getTouchDist = (touches) => {
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };

    const container = videoElement.parentElement || videoElement;

    container.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        // Pinch start
        this._isPinching = true;
        this._touchDistStart = getTouchDist(e.touches);
        this._zoomAtTouchStart = this.currentZoom;
      } else if (e.touches.length === 1) {
        this._isPinching = false;
        this._touchStartTime = Date.now();
        this._touchStartPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && this._touchDistStart > 0) {
        this._isPinching = true;
        const currentDist = getTouchDist(e.touches);
        const scale = currentDist / this._touchDistStart;
        const targetZoom = this._zoomAtTouchStart * scale;
        this.setZoom(targetZoom);
      }
    }, { passive: true });

    container.addEventListener('touchend', async (e) => {
      if (e.touches.length === 0) {
        if (!this._isPinching && this._touchStartPos) {
          const elapsed = Date.now() - this._touchStartTime;
          const endTouch = e.changedTouches[0];
          if (endTouch && elapsed < 350) {
            const dist = Math.hypot(endTouch.clientX - this._touchStartPos.x, endTouch.clientY - this._touchStartPos.y);
            if (dist < 15) {
              await this.triggerFocusAt(endTouch.clientX, endTouch.clientY, videoElement);
            }
          }
        }
        setTimeout(() => { this._isPinching = false; }, 100);
        this._touchStartPos = null;
        this._touchDistStart = 0;
      }
    }, { passive: true });
  }

  async triggerFocusAt(clientX, clientY, videoElement) {
    if (!this.stream || !videoElement) return;
    const track = this.stream.getVideoTracks()[0];
    if (!track) return;

    const rect = videoElement.getBoundingClientRect();
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    const normX = Math.max(0, Math.min(1, relX / rect.width));
    const normY = Math.max(0, Math.min(1, relY / rect.height));

    this.showFocusRing(relX, relY, videoElement.parentElement || videoElement);

    try {
      const capabilities = track.getCapabilities ? track.getCapabilities() : {};
      const focusModes = capabilities.focusMode || [];

      const advanced = [];

      // 1. Try pointsOfInterest if supported
      if (capabilities.pointsOfInterest) {
        advanced.push({
          pointsOfInterest: [{ x: normX, y: normY }]
        });
      }

      // 2. Trigger auto-focus sweep (single-shot or continuous reset)
      if (focusModes.includes('single-shot')) {
        advanced.push({ focusMode: 'single-shot' });
      } else if (focusModes.includes('continuous')) {
        advanced.push({ focusMode: 'continuous' });
      } else if (focusModes.includes('manual')) {
        advanced.push({ focusMode: 'manual', pointsOfInterest: [{ x: normX, y: normY }] });
      }

      if (advanced.length > 0) {
        await track.applyConstraints({ advanced });
      }
    } catch (err) {
      console.debug('Native tap-to-focus error/unsupported:', err);
    }
  }

  setupZoomCapabilities() {
    if (!this.stream) return;
    const track = this.stream.getVideoTracks()[0];
    if (!track) return;

    try {
      const capabilities = track.getCapabilities ? track.getCapabilities() : {};
      const settings = track.getSettings ? track.getSettings() : {};

      if (capabilities.zoom) {
        this.hasNativeZoom = true;
        this.minZoom = capabilities.zoom.min || 1.0;
        this.maxZoom = Math.min(capabilities.zoom.max || 5.0, 5.0); // limit max to 5x for stability
        this.zoomStep = capabilities.zoom.step || 0.1;
        this.currentZoom = settings.zoom || this.minZoom;
      } else {
        // Digital zoom fallback
        this.hasNativeZoom = false;
        this.minZoom = 1.0;
        this.maxZoom = 3.5;
        this.zoomStep = 0.1;
        this.currentZoom = 1.0;
      }

      if (typeof this.onZoomChange === 'function') {
        this.onZoomChange(this.currentZoom, this.maxZoom);
      }
    } catch (err) {
      console.debug('Error querying zoom capabilities:', err);
    }
  }

  async setZoom(targetZoom) {
    const clamped = Math.max(this.minZoom, Math.min(this.maxZoom, Math.round(targetZoom * 10) / 10));
    this.currentZoom = clamped;

    if (this.hasNativeZoom && this.stream) {
      const track = this.stream.getVideoTracks()[0];
      if (track) {
        try {
          await track.applyConstraints({
            advanced: [{ zoom: clamped }]
          });
        } catch (err) {
          console.debug('Failed to apply native zoom constraint:', err);
        }
      }
    } else if (this.videoElement) {
      // Digital fallback via CSS scale transform
      const mirrorTransform = this.isMirrored ? 'scaleX(-1) ' : '';
      this.videoElement.style.transform = `${mirrorTransform}scale(${clamped})`;
      this.videoElement.style.transformOrigin = 'center center';
    }

    if (typeof this.onZoomChange === 'function') {
      this.onZoomChange(this.currentZoom, this.maxZoom);
    }
    return this.currentZoom;
  }

  cycleZoomPreset() {
    // Quick toggle presets: 1x -> 2x -> 3x (or max) -> 1x
    const presets = [1.0, 2.0, 3.0].filter(z => z <= this.maxZoom);
    if (!presets.includes(1.0)) presets.unshift(1.0);

    let nextPreset = presets[0];
    for (let i = 0; i < presets.length; i++) {
      if (presets[i] > this.currentZoom + 0.1) {
        nextPreset = presets[i];
        break;
      }
    }
    return this.setZoom(nextPreset);
  }

  async start(videoElement, preferredDeviceId = null) {
    this.videoElement = videoElement;
    this.attachFocusHandlers(videoElement);
    this.setState('requesting', 'Meminta izin kamera...');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.setState('error', 'Browser tidak mendukung akses kamera (getUserMedia).');
      throw new Error('getUserMedia not supported');
    }

    // Stop existing stream if running
    this.stop();

    const constraints = {
      audio: false,
      video: {
        width: { ideal: 1280, max: 1920 },
        height: { ideal: 720, max: 1080 }
      }
    };

    if (preferredDeviceId) {
      constraints.video.deviceId = { exact: preferredDeviceId };
    } else {
      // Default to environment (rear) camera on phones, fallback to user
      constraints.video.facingMode = { ideal: 'environment' };
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.videoElement.srcObject = this.stream;
      try {
        await this.videoElement.play();
      } catch (playErr) {
        console.debug('video.play() deferred (element may be hidden):', playErr);
      }

      // Retrieve actual active device & setup focus / zoom capabilities
      const tracks = this.stream.getVideoTracks();
      if (tracks.length > 0) {
        const track = tracks[0];
        const settings = track.getSettings();
        this.activeDeviceId = settings.deviceId || null;

        // Proactively set continuous autofocus on phone camera
        try {
          const caps = track.getCapabilities ? track.getCapabilities() : {};
          if (caps.focusMode && caps.focusMode.includes('continuous')) {
            await track.applyConstraints({
              advanced: [{ focusMode: 'continuous' }]
            });
          }
        } catch (focusErr) {
          console.debug('Continuous autofocus constraint skipped:', focusErr);
        }

        this.setupZoomCapabilities();
      }

      await this.getDevices();
      this.setState('active', 'Kamera aktif');
      return this.stream;
    } catch (err) {
      let message = 'Gagal mengakses kamera.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        message = 'Izin akses kamera ditolak oleh pengguna.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        message = 'Tidak ada perangkat kamera yang ditemukan.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        message = 'Kamera sedang digunakan oleh aplikasi lain.';
      }
      this.setState('error', message);
      throw err;
    }
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => {
        track.stop();
      });
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
    this.setState('stopped', 'Kamera dimatikan');
  }

  async switchCamera(newDeviceId) {
    if (!newDeviceId || newDeviceId === this.activeDeviceId) return;
    return this.start(this.videoElement, newDeviceId);
  }

  toggleMirror() {
    this.isMirrored = !this.isMirrored;
    if (this.videoElement) {
      if (this.isMirrored) {
        this.videoElement.classList.add('mirrored');
      } else {
        this.videoElement.classList.remove('mirrored');
      }
    }
    return this.isMirrored;
  }

  captureFrameBlob(quality = 0.75, maxDim = 640) {
    if (!this.videoElement || this.state !== 'active') return null;

    const video = this.videoElement;
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    if (!vw || !vh) return null;

    // Calculate aspect-ratio preserved dimensions fitting inside maxDim (matches YOLO native 640)
    let targetW = vw;
    let targetH = vh;
    if (vw > maxDim || vh > maxDim) {
      if (vw >= vh) {
        targetW = maxDim;
        targetH = Math.round((vh / vw) * maxDim);
      } else {
        targetH = maxDim;
        targetW = Math.round((vw / vh) * maxDim);
      }
    }

    // Reuse offscreen canvas to eliminate garbage collection stutter and reduce memory overhead
    if (!this.offscreenCanvas) {
      this.offscreenCanvas = document.createElement('canvas');
      this.offscreenCtx = this.offscreenCanvas.getContext('2d', { alpha: false });
    }

    if (this.offscreenCanvas.width !== targetW || this.offscreenCanvas.height !== targetH) {
      this.offscreenCanvas.width = targetW;
      this.offscreenCanvas.height = targetH;
    }

    // If digital zoom fallback is active (no native optical/hardware zoom)
    if (!this.hasNativeZoom && this.currentZoom > 1.0) {
      const cropW = vw / this.currentZoom;
      const cropH = vh / this.currentZoom;
      const cropX = (vw - cropW) / 2;
      const cropY = (vh - cropH) / 2;
      this.offscreenCtx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);
    } else {
      this.offscreenCtx.drawImage(video, 0, 0, targetW, targetH);
    }

    return new Promise(resolve => {
      this.offscreenCanvas.toBlob(blob => resolve(blob), 'image/jpeg', quality);
    });
  }
}

export const camera = new CameraService();
