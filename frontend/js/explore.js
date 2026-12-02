/**
 * Explore Mode Controller - Manages real-time AI object detection loop,
 * mobile camera stream, bbox overlay, and camera controls.
 * Explore mode shows bbox + label + confidence only. No discovery cards or XP.
 */
import { camera } from './camera.js';
import { api } from './api.js';
import { detectionOverlay } from './detection-overlay.js?v=20261128e';
import { storage } from './storage.js';
import { ui } from './ui.js';

class ExploreController {
  constructor() {
    this.isRunning = false;
    this.inFlight = false;
    this.loopTimer = null;
    this.sessionStartTime = null;
    this.sessionId = null;
    this.currentMode = 'explore'; // 'explore' or 'quest'
    this._visibilityHandler = null;

    // Metrics
    this.totalFrames = 0;
    this.totalDetectionsCount = 0;
    this.observedClasses = new Set();
    this.latencies = [];

    // Elements
    this.videoEl = null;
    this.canvasEl = null;
  }

  async init() {
    // Default to explore camera IDs (quest uses its own IDs via startCameraSession)
    this.videoEl = document.getElementById('explore-camera-feed');
    this.canvasEl = document.getElementById('explore-detection-canvas');

    // Hook for quest mode detection forwarding (set by QuestAdventureController)
    this.onQuestDetections = null;

    if (this.canvasEl && this.videoEl) {
      detectionOverlay.init(this.canvasEl, this.videoEl);
    }

    window.addEventListener('resize', () => {
      if (this.isRunning) {
        detectionOverlay.resizeToMatchVideo();
      }
    });

    // Camera state changes
    camera.onStateChange = (state, message) => {
      this.updateHudBadges(state, message);
    };

    // Confidence slider in settings
    const confSlider = document.getElementById('conf-threshold-slider');
    const confValue = document.getElementById('conf-threshold-val');
    if (confSlider) {
      const savedConf = storage.getPreference('confidenceThreshold', 0.35);
      confSlider.value = Math.round(savedConf * 100);
      if (confValue) confValue.textContent = `${Math.round(savedConf * 100)}%`;

      confSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) / 100.0;
        if (confValue) confValue.textContent = `${e.target.value}%`;
        storage.setPreference('confidenceThreshold', val);
      });
    }

    // Camera switch buttons
    const switchBtns = document.querySelectorAll('.action-switch-camera');
    switchBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        await this.handleSwitchCamera();
      });
    });

    // Mirror toggle buttons
    const mirrorBtns = document.querySelectorAll('.action-toggle-mirror');
    mirrorBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const isMirrored = camera.toggleMirror();
        detectionOverlay.setMirrored(isMirrored);
        storage.setPreference('mirrored', isMirrored);
        ui.showToast(isMirrored ? 'Mode Cermin Aktif' : 'Mode Cermin Nonaktif', 'info');
      });
    });

    // Zoom buttons binding (1x / 2x pills)
    this.initZoomControls();

    // Hook camera zoom state change to update UI buttons
    camera.onZoomChange = (currentZoom) => {
      this.updateZoomButtonsUi(currentZoom);
    };

    // Global visibilitychange listener for auto-resume when returning to browser
    document.addEventListener('visibilitychange', () => {
      this.handleVisibilityChange();
    });
  }

  initZoomControls() {
    const zoomContainers = document.querySelectorAll('.camera-zoom-pill');
    zoomContainers.forEach(container => {
      const btns = container.querySelectorAll('.camera-zoom-btn');
      btns.forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const targetZoom = parseFloat(btn.dataset.zoom) || 1.0;
          await camera.setZoom(targetZoom);
        });
      });
    });
  }

  updateZoomButtonsUi(currentZoom) {
    const zoomBtns = document.querySelectorAll('.camera-zoom-btn');
    zoomBtns.forEach(btn => {
      const zVal = parseFloat(btn.dataset.zoom) || 1.0;
      const isClose = Math.abs(zVal - currentZoom) < 0.3;
      btn.classList.toggle('active', isClose);
    });
  }

  async handleVisibilityChange() {
    if (document.hidden) {
      // Tab/App moved to background: pause camera stream to save battery and avoid lockup
      if (this.isRunning) {
        this._wasRunningBeforeHide = true;
        this._lastActiveMode = this.currentMode;
        this._lastVideoId = this.videoEl ? this.videoEl.id : null;
        this._lastCanvasId = this.canvasEl ? this.canvasEl.id : null;
        this.pauseCameraSession();
      }
    } else {
      // Returned from background / another app
      if (this._wasRunningBeforeHide) {
        this._wasRunningBeforeHide = false;
        // Verify user is still on an active camera screen
        const activeScreen = document.querySelector('.game-screen.active');
        const activeId = activeScreen ? activeScreen.id : '';
        const isCameraScreen = activeId === 'screen-quest-gameplay' || activeId === 'screen-explore-gameplay';

        if (isCameraScreen && this._lastVideoId && this._lastCanvasId) {
          try {
            await this.startCameraSession(this._lastActiveMode || 'explore', this._lastVideoId, this._lastCanvasId);
          } catch (err) {
            console.warn('Auto-resume camera failed on visibility return:', err);
          }
        }
      }
    }
  }

  pauseCameraSession() {
    this.isRunning = false;
    clearTimeout(this.loopTimer);
    camera.stop();
    detectionOverlay.clear();
    this.updateHudBadges('stopped', 'Kamera Dijeda');
  }

  updateHudBadges(state, message) {
    const statusDots = document.querySelectorAll('.camera-status-dot');
    const statusTexts = document.querySelectorAll('.camera-status-text');

    statusTexts.forEach(el => { el.textContent = message || state; });
    statusDots.forEach(dot => {
      dot.className = 'camera-status-dot';
      if (state === 'active') dot.classList.add('status-active');
      else if (state === 'requesting') dot.classList.add('status-requesting');
      else if (state === 'error') dot.classList.add('status-error');
    });
  }

  async startCameraSession(mode = 'explore', targetVideoId = 'camera-feed', targetCanvasId = 'detection-canvas') {
    this.currentMode = mode;
    this.videoEl = document.getElementById(targetVideoId);
    this.canvasEl = document.getElementById(targetCanvasId);

    if (this.canvasEl && this.videoEl) {
      detectionOverlay.init(this.canvasEl, this.videoEl);
    }

    try {
      const preferredDevice = storage.getPreference('selectedCameraId', null);
      await camera.start(this.videoEl, preferredDevice);

      const isMirrored = storage.getPreference('mirrored', false);
      if (isMirrored) {
        camera.isMirrored = false;
        camera.toggleMirror();
        detectionOverlay.setMirrored(true);
      }

      this.isRunning = true;
      this.sessionStartTime = Date.now();
      this.totalFrames = 0;
      this.totalDetectionsCount = 0;
      this.observedClasses.clear();
      this.latencies = [];

      try {
        const sessRes = await api.startSession(mode);
        this.sessionId = sessRes.session_id;
      } catch (_) {
        this.sessionId = `sess_${Date.now()}`;
      }

      window.addEventListener('pagehide', () => this.stopCameraSession(), { once: true });

      this.scheduleNextFrame(100);
      ui.showToast('Kamera terhubung! AI siap mendeteksi.', 'success');
    } catch (err) {
      console.error('Camera start error:', err);
      ui.showToast('Gagal mengakses kamera. Periksa izin di browsermu.', 'error');
      throw err;
    }
  }

  stopCameraSession() {
    this.isRunning = false;
    this._wasRunningBeforeHide = false;
    clearTimeout(this.loopTimer);
    camera.stop();
    detectionOverlay.clear();
    this.updateHudBadges('stopped', 'Kamera Dimatikan');
  }

  scheduleNextFrame(delay = 60) {
    if (!this.isRunning) return;
    this.loopTimer = setTimeout(() => this.processFrame(), delay);
  }

  async processFrame() {
    if (!this.isRunning || this.inFlight) return;

    this.inFlight = true;
    try {
      // Quest: capture dengan resolusi 640px/jpg 0.75 agar detail tekstur
      // bulu merak, sisik iguana, atau layar monitor tetap tajam terbaca YOLO.
      const isQuest = this.currentMode === 'quest';
      const blob = await camera.captureFrameBlob(isQuest ? 0.75 : 0.75, isQuest ? 640 : 640);
      if (!blob) {
        this.inFlight = false;
        this.scheduleNextFrame(60);
        return;
      }

      // Quest mode uses conf=0.20 so raw candidate detections reach backend, where per-class
      // thresholds (e.g. peacock: 0.24, duck: 0.25, chicken: 0.25, iguana: 0.50) are enforced.
      // Explore (yolo11n): pakai slider user (default 0.35).
      const conf = this.currentMode === 'quest'
        ? 0.20
        : storage.getPreference('confidenceThreshold', 0.35);
      const startTime = performance.now();
      // Pass mode so backend routes to the correct model:
      //   'explore' → yolo11n (COCO 80)
      //   'quest'   → yolov8s-worldv2 (QUEST_SPECIES_CLASSES)
      // Quest: kirim target aktif agar backend menyempitkan prompt YOLO-World
      // dan melabel ulang deteksi mentah ke hewan quest tersebut.
      const questTarget = this.currentMode === 'quest' && typeof window.__getQuestTarget === 'function'
        ? window.__getQuestTarget()
        : null;
      const response = await api.detectFrame(blob, conf, this.currentMode, questTarget);
      const totalRoundTrip = performance.now() - startTime;

      if (response && response.success) {
        this.totalFrames += 1;
        this.latencies.push(response.inference_time_ms);

        // Update latency chips
        const latencyChips = document.querySelectorAll('.latency-chip-val');
        latencyChips.forEach(chip => {
          chip.textContent = `${response.inference_time_ms} ms (${Math.round(totalRoundTrip)} ms total)`;
        });

        // Draw overlay
        detectionOverlay.draw(response.detections, response.image_width, response.image_height);

        // Process detections
        this.handleDetections(response.detections);

        // If quest mode active, forward to quest adventure controller
        if (this.currentMode === 'quest' && typeof this.onQuestDetections === 'function') {
          this.onQuestDetections(response.detections, response.image_width, response.image_height);
        }
      }
    } catch (err) {
      console.warn('Frame processing error:', err);
    } finally {
      this.inFlight = false;
      const interval = storage.getPreference('captureIntervalMs', 60);
      this.scheduleNextFrame(interval);
    }
  }

  handleDetections(detections) {
    if (!detections || detections.length === 0) return;

    detections.forEach(det => {
      this.totalDetectionsCount += 1;
      this.observedClasses.add(det.class_name);
    });

    // In Explore mode: no bottom-sheet, no XP, no discovery card.
    // Bounding boxes + labels + confidence are shown via detectionOverlay.draw() in processFrame().
    // Nothing extra to do here.
  }

  async handleSwitchCamera() {
    try {
      const devices = await camera.getDevices();
      if (devices.length < 2) {
        ui.showToast('Hanya ada 1 kamera yang terdeteksi di perangkat ini.', 'info');
        return;
      }

      const currentId = camera.activeDeviceId;
      const currentIndex = devices.findIndex(d => d.deviceId === currentId);
      const nextDevice = devices[(currentIndex + 1) % devices.length];

      storage.setPreference('selectedCameraId', nextDevice.deviceId);
      await camera.switchCamera(nextDevice.deviceId);
      ui.showToast(`Kamera diganti: ${nextDevice.label || 'Kamera Baru'}`, 'info');
    } catch (err) {
      ui.showToast('Gagal mengganti kamera.', 'error');
    }
  }
}

export const explore = new ExploreController();
