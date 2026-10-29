/**
 * Explore Mode Controller - Manages real-time AI object detection loop and UI feed.
 */
import { camera } from './camera.js';
import { api } from './api.js';
import { detectionOverlay } from './detection-overlay.js';
import { storage } from './storage.js';
import { ui } from './ui.js';

class ExploreController {
  constructor() {
    this.isRunning = false;
    this.inFlight = false;
    this.loopTimer = null;
    this.sessionStartTime = null;
    this.sessionId = null;
    
    // Session metrics
    this.totalFrames = 0;
    this.totalDetectionsCount = 0;
    this.observedClasses = new Set();
    this.observedAnimalClasses = new Set();
    this.observedObjectClasses = new Set();
    this.latencies = [];

    // Elements cache
    this.videoEl = null;
    this.canvasEl = null;
    this.statusBadgeEl = null;
    this.fpsBadgeEl = null;
    this.detectionListEl = null;
    this.totalCountEl = null;
    this.animalCountEl = null;
    this.objectCountEl = null;
    this.confSliderEl = null;
    this.confValueEl = null;
  }

  init() {
    this.videoEl = document.getElementById('camera-feed');
    this.canvasEl = document.getElementById('detection-canvas');
    this.statusBadgeEl = document.getElementById('camera-status-badge');
    this.fpsBadgeEl = document.getElementById('inference-latency-badge');
    this.detectionListEl = document.getElementById('live-detections-list');
    this.totalCountEl = document.getElementById('live-total-count');
    this.animalCountEl = document.getElementById('live-animal-count');
    this.objectCountEl = document.getElementById('live-object-count');
    this.confSliderEl = document.getElementById('conf-threshold-slider');
    this.confValueEl = document.getElementById('conf-threshold-val');

    detectionOverlay.init(this.canvasEl, this.videoEl);

    // Listen for window resize to update canvas
    window.addEventListener('resize', () => {
      detectionOverlay.resizeToMatchVideo();
    });

    // Camera state changes
    camera.onStateChange = (state, message) => {
      this.updateStatusBadge(state, message);
    };

    // Confidence threshold slider
    if (this.confSliderEl) {
      const savedConf = storage.getPreference('confidenceThreshold', 0.35);
      this.confSliderEl.value = Math.round(savedConf * 100);
      if (this.confValueEl) this.confValueEl.textContent = `${Math.round(savedConf * 100)}%`;

      this.confSliderEl.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) / 100.0;
        if (this.confValueEl) this.confValueEl.textContent = `${e.target.value}%`;
        storage.setPreference('confidenceThreshold', val);
      });
    }

    // Mirror toggle button
    const mirrorBtn = document.getElementById('btn-mirror-toggle');
    if (mirrorBtn) {
      mirrorBtn.addEventListener('click', () => {
        const isMirrored = camera.toggleMirror();
        detectionOverlay.setMirrored(isMirrored);
        storage.setPreference('mirrored', isMirrored);
        ui.showToast(isMirrored ? 'Mode Cermin Aktif' : 'Mode Cermin Nonaktif', 'info');
      });
    }

    // Camera switch button
    const switchBtn = document.getElementById('btn-camera-switch');
    if (switchBtn) {
      switchBtn.addEventListener('click', async () => {
        await this.handleSwitchCamera();
      });
    }

    // End session button
    const endSessionBtn = document.getElementById('btn-end-session');
    if (endSessionBtn) {
      endSessionBtn.addEventListener('click', () => {
        this.endSessionAndShowSummary();
      });
    }
  }

  updateStatusBadge(state, message) {
    if (!this.statusBadgeEl) return;
    const dot = this.statusBadgeEl.querySelector('.status-dot');
    const text = this.statusBadgeEl.querySelector('.status-text');

    if (text) text.textContent = message || state;
    if (dot) {
      dot.className = 'status-dot';
      if (state === 'active') dot.classList.add('emerald');
      else if (state === 'requesting') dot.classList.add('amber');
      else if (state === 'error') dot.classList.add('rose');
    }
  }

  async startCameraSession() {
    try {
      const preferredDevice = storage.getPreference('selectedCameraId', null);
      await camera.start(this.videoEl, preferredDevice);
      
      const isMirrored = storage.getPreference('mirrored', false);
      if (isMirrored) {
        camera.isMirrored = false; // reset
        camera.toggleMirror();
        detectionOverlay.setMirrored(true);
      }

      this.isRunning = true;
      this.sessionStartTime = Date.now();
      this.totalFrames = 0;
      this.totalDetectionsCount = 0;
      this.observedClasses.clear();
      this.observedAnimalClasses.clear();
      this.observedObjectClasses.clear();
      this.latencies = [];

      // Create backend session
      try {
        const sessRes = await api.startSession('explore');
        this.sessionId = sessRes.session_id;
      } catch (_) {
        this.sessionId = `client_sess_${Date.now()}`;
      }

      // Hide placeholder
      const placeholder = document.getElementById('camera-placeholder');
      if (placeholder) placeholder.style.display = 'none';

      // Start controlled loop
      this.scheduleNextFrame(100);
      ui.showToast('Kamera terhubung. Memulai pemindaian AI...', 'success');
    } catch (err) {
      ui.showToast('Gagal mengaktifkan kamera. Periksa izin perangkat.', 'error');
    }
  }

  stopCameraSession() {
    this.isRunning = false;
    clearTimeout(this.loopTimer);
    camera.stop();
    detectionOverlay.clear();

    const placeholder = document.getElementById('camera-placeholder');
    if (placeholder) placeholder.style.display = 'flex';

    this.updateStatusBadge('stopped', 'Kamera Berhenti');
  }

  scheduleNextFrame(delay = 250) {
    if (!this.isRunning) return;
    this.loopTimer = setTimeout(() => this.processFrame(), delay);
  }

  async processFrame() {
    if (!this.isRunning || this.inFlight) {
      return;
    }

    this.inFlight = true;
    try {
      const blob = await camera.captureFrameBlob(0.85);
      if (!blob) {
        this.inFlight = false;
        this.scheduleNextFrame(250);
        return;
      }

      const conf = storage.getPreference('confidenceThreshold', 0.35);
      const startTime = performance.now();
      
      const response = await api.detectFrame(blob, conf);
      const roundTripMs = performance.now() - startTime;

      if (response && response.success) {
        this.totalFrames += 1;
        this.latencies.push(response.inference_time_ms);

        // Update latency badge
        if (this.fpsBadgeEl) {
          this.fpsBadgeEl.textContent = `${response.inference_time_ms} ms backend | ${Math.round(roundTripMs)} ms total`;
        }

        // Draw overlay
        detectionOverlay.draw(response.detections, response.image_width, response.image_height);

        // Update detection counts and list
        this.handleDetections(response.detections);

        // Notify active quest if quest is listening
        if (window.activeQuestController && typeof window.activeQuestController.onDetections === 'function') {
          window.activeQuestController.onDetections(response.detections);
        }
      }
    } catch (err) {
      console.warn('Frame detection error:', err);
    } finally {
      this.inFlight = false;
      const interval = storage.getPreference('captureIntervalMs', 250);
      this.scheduleNextFrame(interval);
    }
  }

  handleDetections(detections) {
    let animalCount = 0;
    let objectCount = 0;

    detections.forEach(det => {
      this.totalDetectionsCount += 1;
      this.observedClasses.add(det.class_name);
      
      if (det.category === 'animal') {
        animalCount += 1;
        this.observedAnimalClasses.add(det.class_name);
      } else {
        objectCount += 1;
        this.observedObjectClasses.add(det.class_name);
      }

      // Record discovery to storage & play sound on first discovery
      const prevDiscovered = storage.getDiscoveredClasses()[det.class_name.toLowerCase()];
      storage.recordDiscovery(det.class_name, det.category);
      if (!prevDiscovered) {
        ui.playDiscoverySound();
        ui.showToast(`Penemuan Baru: ${det.display_name}!`, 'success', 2500);
      }
    });

    // Update Live Count Elements
    if (this.totalCountEl) this.totalCountEl.textContent = detections.length;
    if (this.animalCountEl) this.animalCountEl.textContent = animalCount;
    if (this.objectCountEl) this.objectCountEl.textContent = objectCount;

    // Render Detection List in Sidebar Panel
    this.renderDetectionList(detections);
  }

  renderDetectionList(detections) {
    if (!this.detectionListEl) return;

    if (detections.length === 0) {
      this.detectionListEl.innerHTML = `
        <div style="text-align: center; padding: 2rem 1rem; color: var(--color-text-muted);">
          <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">🔍</div>
          <div>Mengarahkan kamera ke sekeliling untuk mendeteksi objek & satwa...</div>
        </div>
      `;
      return;
    }

    this.detectionListEl.innerHTML = '';
    detections.forEach((det, idx) => {
      const item = document.createElement('div');
      const isAnimal = det.category === 'animal';
      item.className = `detection-item ${isAnimal ? 'is-animal' : 'is-object'}`;
      item.id = `det-item-${idx}`;

      const pct = Math.round(det.confidence * 100);

      item.innerHTML = `
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <strong>${det.display_name}</strong>
            <span class="badge ${isAnimal ? 'badge-animal' : 'badge-object'}">
              ${isAnimal ? 'Satwa' : det.category}
            </span>
          </div>
          <div style="font-size: 0.8rem; color: var(--color-text-muted); margin-top: 2px;">
            ${det.class_name}
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 0.85rem; font-weight: 700; color: ${isAnimal ? 'var(--color-emerald-400)' : 'var(--color-sky-400)'};">
            ${pct}%
          </div>
          <div class="confidence-bar-wrap">
            <div class="confidence-bar-fill" style="width: ${pct}%; background: ${isAnimal ? 'var(--color-emerald-400)' : 'var(--color-sky-400)'};"></div>
          </div>
        </div>
      `;

      // Click to open education card
      item.addEventListener('click', () => {
        this.openEducationDrawer(det.class_name);
      });

      this.detectionListEl.appendChild(item);
    });
  }

  async openEducationDrawer(className) {
    try {
      const cardData = await api.getEducation(className);
      const modal = document.getElementById('education-modal');
      const title = document.getElementById('edu-modal-title');
      const body = document.getElementById('edu-modal-body');

      if (!modal || !cardData) return;

      const data = cardData.data;
      title.textContent = data.display_name || className;

      let html = '';
      if (cardData.type === 'animal') {
        html = `
          <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem;">
            <div style="font-size: 3rem; background: rgba(16, 185, 129, 0.15); width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
              ${data.icon_emoji || '🐾'}
            </div>
            <div>
              <h3 style="margin-bottom: 2px;">${data.display_name}</h3>
              <p style="font-style: italic; color: var(--color-emerald-400);">${data.scientific_name || ''}</p>
              <span class="badge badge-animal" style="margin-top: 4px;">Status IUCN: ${data.iucn_status || 'Tidak Tersedia'}</span>
            </div>
          </div>
          <p style="margin-bottom: 1rem; line-height: 1.6;">${data.short_description || ''}</p>
          <div style="background: var(--color-bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--color-border-subtle); margin-bottom: 1rem;">
            <div style="margin-bottom: 0.5rem;"><strong>🌍 Habitat:</strong> <span style="color: var(--color-text-sub);">${data.habitat || '-'}</span></div>
            <div><strong>🥗 Pola Makan (Diet):</strong> <span style="color: var(--color-text-sub);">${data.diet || '-'}</span></div>
          </div>
          <h4 style="margin-bottom: 0.5rem; color: var(--color-emerald-400);">Fakta Ilmiah Terverifikasi:</h4>
          <ul style="padding-left: 1.25rem; color: var(--color-text-sub); margin-bottom: 1rem;">
            ${(data.educational_facts || []).map(f => `<li style="margin-bottom: 0.35rem;">${f}</li>`).join('')}
          </ul>
          <div style="font-size: 0.8rem; color: var(--color-text-muted); border-top: 1px solid var(--color-border-subtle); padding-top: 0.75rem;">
            Sumber Referensi: ${data.references || 'IUCN Red List & Basis Data Satwa'}
          </div>
        `;
      } else {
        html = `
          <div style="margin-bottom: 1.25rem;">
            <span class="badge badge-object" style="margin-bottom: 0.5rem;">Kategori: ${data.category || 'Objek'}</span>
            <h3>${data.display_name}</h3>
            <p style="margin-top: 0.5rem; color: var(--color-text-sub); line-height: 1.6;">${data.description || ''}</p>
          </div>
          <div style="background: var(--color-bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--color-border-subtle); font-size: 0.85rem; color: var(--color-text-muted);">
            Objek ini didukung oleh model YOLO11n dengan label COCO standar: <code>${data.class_name}</code>.
          </div>
        `;
      }

      body.innerHTML = html;
      ui.openModal('education-modal');
    } catch (err) {
      ui.showToast('Gagal memuat informasi edukasi objek.', 'error');
    }
  }

  async handleSwitchCamera() {
    const devices = await camera.getDevices();
    if (devices.length <= 1) {
      ui.showToast('Hanya 1 perangkat kamera yang terdeteksi.', 'warning');
      return;
    }

    const currentId = camera.activeDeviceId;
    let nextIdx = 0;
    const currentIdx = devices.findIndex(d => d.deviceId === currentId);
    if (currentIdx !== -1) {
      nextIdx = (currentIdx + 1) % devices.length;
    }

    const nextDevice = devices[nextIdx];
    storage.setPreference('selectedCameraId', nextDevice.deviceId);
    await camera.switchCamera(nextDevice.deviceId);
    ui.showToast(`Beralih ke: ${nextDevice.label || `Kamera ${nextIdx + 1}`}`, 'info');
  }

  async endSessionAndShowSummary() {
    if (!this.sessionStartTime) {
      ui.showToast('Tidak ada sesi eksplorasi aktif.', 'info');
      return;
    }

    const durationSeconds = Math.round((Date.now() - this.sessionStartTime) / 1000);
    const avgLatency = this.latencies.length > 0
      ? Math.round(this.latencies.reduce((a, b) => a + b, 0) / this.latencies.length)
      : 0;

    const summary = {
      session_id: this.sessionId || `sess_${Date.now()}`,
      duration_seconds: durationSeconds,
      total_frames: this.totalFrames,
      total_detections: this.totalDetectionsCount,
      unique_classes: Array.from(this.observedClasses),
      animal_classes: Array.from(this.observedAnimalClasses),
      object_classes: Array.from(this.observedObjectClasses),
      avg_latency_ms: avgLatency
    };

    // Stop camera loop
    this.stopCameraSession();

    // Persist session to local storage
    storage.recordSession(summary);

    // Submit session to backend
    try {
      if (this.sessionId) {
        await api.submitSessionSummary(this.sessionId, summary);
      }
    } catch (_) {}

    // Display Summary Modal
    this.displaySummaryModal(summary);
  }

  displaySummaryModal(summary) {
    const modal = document.getElementById('session-summary-modal');
    const body = document.getElementById('summary-modal-body');
    if (!modal || !body) return;

    body.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🌿</div>
        <h2>Rangkuman Ekspedisi Eksplorasi</h2>
        <p style="color: var(--color-text-sub);">Analitik aktivitas pemindaian computer vision AI</p>
      </div>

      <div class="stats-grid" style="grid-template-columns: repeat(2, 1fr); margin-bottom: 1.5rem;">
        <div class="stat-card">
          <div class="stat-icon emerald">⏱️</div>
          <div class="stat-info">
            <div class="stat-value">${summary.duration_seconds} dtk</div>
            <div class="stat-label">Durasi Eksplorasi</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon sky">🖼️</div>
          <div class="stat-info">
            <div class="stat-value">${summary.total_frames}</div>
            <div class="stat-label">Frame Diproses</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon emerald">🐾</div>
          <div class="stat-info">
            <div class="stat-value">${summary.animal_classes.length}</div>
            <div class="stat-label">Satwa Berbeda</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon amber">📦</div>
          <div class="stat-info">
            <div class="stat-value">${summary.unique_classes.length}</div>
            <div class="stat-label">Total Kelas Terdeteksi</div>
          </div>
        </div>
      </div>

      <div style="background: var(--color-bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--color-border-subtle); margin-bottom: 1rem;">
        <div style="font-weight: 600; margin-bottom: 0.5rem;">Spesies & Objek yang Ditemukan:</div>
        <div style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
          ${summary.unique_classes.length > 0 
            ? summary.unique_classes.map(c => `<span class="badge ${summary.animal_classes.includes(c) ? 'badge-animal' : 'badge-object'}">${c}</span>`).join('') 
            : '<span style="color: var(--color-text-muted);">Belum ada objek yang terekam.</span>'}
        </div>
      </div>

      <div style="font-size: 0.8rem; color: var(--color-text-muted); text-align: center;">
        Rata-rata Latensi AI YOLO11n: ${summary.avg_latency_ms} ms per frame
      </div>
    `;

    ui.openModal('session-summary-modal');
  }
}

export const explore = new ExploreController();
