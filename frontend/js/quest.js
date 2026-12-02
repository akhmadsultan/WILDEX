/**
 * Quest Adventure Controller — 8-Animal Wildlife Quest.
 *
 * Implements the full Quest flow:
 *   Instructions → NameInput → Silhouette+Clue → Camera (5s streak) →
 *   Validation Overlay (Satwa Tidak Sesuai / Satwa Sesuai) →
 *   Discovery Card → Next Animal → Completion → Leaderboard
 *
 * Timer: 15 minutes countdown displayed in HUD.
 * Validation: 5-second consistent detection streak before calling backend.
 * Camera: stopped when user exits or completes quest.
 */
import { api } from './api.js';
import { storage } from './storage.js';
import { ui } from './ui.js';
import { explore } from './explore.js?v=20261201b';
import { getAnimalSilhouette, getTrophyIllustration } from './animal-art.js?v=20261122c';
import { nesamateController } from './nesamate.js?v=20261201c';

// Quest constants
const QUEST_TIME_LIMIT_MS = 10 * 60 * 1000;   // 10 minutes
const STREAK_REQUIRED_MS = 2500;              // 2.5 seconds hold (lebih responsif untuk hewan aktif seperti ayam/bebek)
const STREAK_FRESHNESS_MS = 1600;              // reset cepat jika deteksi hilang > 1.6 detik (anti false-positive terpisah)
const STREAK_MIN_FRAMES = 3;                 // min. 3 matching frames before validation

class QuestAdventureController {
  constructor() {
    // Session state
    this.sessionId = null;
    this.playerId = null;
    this.currentIndex = 0;
    this.totalAnimals = 8;
    this.targetAnimal = null;
    this.allTargets = [];
    this.silhouetteVisible = true;

    // Camera view state: 'clue' | 'camera'
    this._cameraView = 'clue';

    // 5-second streak state
    this._streakStart = null;  // timestamp when streak started
    this._streakActive = false;
    this._lastMatchAt = null;  // timestamp of last matching detection
    this._matchFrameCount = 0;     // consecutive matching frames seen
    this._lastDetectedClasses = [];
    this._streakRafId = null;  // requestAnimationFrame id for UI tick
    this._pendingValidation = false;
    this._postValidationCooldown = false;
    this._nextTargetAnimal = null;

    // 10-minute countdown
    this._questStartTime = null;
    this._timerInterval = null;
    this._timerExpired = false;
  }

  async init() {
    // Prefetch all 6 quest targets for silhouette rendering
    try {
      this.allTargets = await api.getQuestAdventureTargets();
    } catch (err) {
      console.warn('Could not prefetch quest targets:', err);
    }

    // Trophy on completion screen
    const trophyEl = document.getElementById('completion-trophy-container');
    if (trophyEl && typeof getTrophyIllustration === 'function') {
      trophyEl.innerHTML = getTrophyIllustration(180);
    }

    // Expose active quest target so explore.js can pass it to /api/detect
    window.__getQuestTarget = () => this.targetAnimal ? this.targetAnimal.animal_id : null;
  }

  // ── Name Input Gate ────────────────────────────────────────────────────────

  /**
   * Called from "MULAI QUEST" button on Instructions screen.
   * Routes to NameInput screen first.
   */
  goToNameInput() {
    // Prioritize NesaMate display_name if verified, and lock field so user just clicks Continue
    const nameInput = document.getElementById('input-quest-username');
    const nesaName = nesamateController.getDisplayName();
    const storedName = storage.getUsername();
    if (nameInput) {
      if (nesamateController.isActive() && nesaName) {
        nameInput.value = String(nesaName).trim().slice(0, 32);
        nameInput.readOnly = true;
        nameInput.style.opacity = '0.85';
      } else {
        nameInput.readOnly = false;
        nameInput.style.opacity = '';
        nameInput.value = storedName !== 'Petualang Rimba' ? storedName : '';
      }
    }
    if (window.appInstance) {
      window.appInstance.switchScreen('screen-quest-name-input');
    }
  }

  /**
   * Called when player confirms name and taps "MULAI PETUALANGAN".
   */
  async confirmNameAndStart() {
    const nameInput = document.getElementById('input-quest-username');
    const name = nameInput ? nameInput.value.trim() : '';
    if (!name) {
      ui.showToast('Masukkan namamu terlebih dahulu!', 'error');
      return;
    }

    storage.setUsername(name);
    await this.beginQuestAdventure(name);
  }

  // ── Quest Start ─────────────────────────────────────────────────────────────

  async beginQuestAdventure(username) {
    username = username || storage.getUsername() || 'Petualang Rimba';
    const playerId = storage.getPlayerId();

    try {
      ui.showToast('Memulai Wildlife Quest...', 'info');
      const res = await api.startQuestAdventure(username, 'explorer_owl', playerId);

      this.sessionId = res.session_id;
      this.playerId = res.player_id;
      this.currentIndex = res.current_animal_index || 0;
      this.totalAnimals = res.total_animals || 8;
      this.sessionXP = 0;
      this.silhouetteVisible = true;
      this._timerExpired = false;
      this._pendingValidation = false;
      this._postValidationCooldown = false;

      if (this.playerId) storage.setPlayerId(this.playerId);

      this.targetAnimal = res.target_animal;

      // Report 'started' to NesaMate if visitor came from NesaMate
      nesamateController.notifyStarted('quest', { session_id: this.sessionId });

      // Show silhouette+clue view first (not camera)
      this._showClueView();

      // Switch to gameplay screen
      if (window.appInstance) {
        window.appInstance.switchScreen('screen-quest-gameplay');
      }

      this.updateQuestHUD();

      // 1. Hook detections callback IMMEDIATELY
      explore.onQuestDetections = (detections, imgW, imgH) => this.onDetections(detections, imgW, imgH);

      // 2. Start 10-minute countdown IMMEDIATELY
      this._questStartTime = Date.now();
      this._startTimer();

      // 3. Pre-warm camera in background (will attach and play smoothly on "Cari")
      try {
        await explore.startCameraSession('quest', 'quest-camera-feed', 'quest-detection-canvas');
      } catch (camErr) {
        console.debug('Background camera pre-warm deferred to Cari view:', camErr);
      }

    } catch (err) {
      console.error('Quest start error:', err);
      ui.showToast('Gagal memulai quest. Periksa koneksi server.', 'error');
    }
  }

  // ── View Switching (Clue ↔ Camera) ─────────────────────────────────────────

  _showClueView() {
    this._cameraView = 'clue';
    const clueView = document.getElementById('quest-clue-view');
    const camViewport = document.getElementById('quest-camera-viewport');
    const streakWrap = document.getElementById('quest-streak-bar-wrap');
    if (clueView) clueView.style.display = 'flex';
    if (camViewport) camViewport.style.display = 'none';
    if (streakWrap) streakWrap.style.display = 'none';
    this._resetStreak();
  }

  _showCameraView() {
    this._cameraView = 'camera';
    const clueView = document.getElementById('quest-clue-view');
    const camViewport = document.getElementById('quest-camera-viewport');
    const streakWrap = document.getElementById('quest-streak-bar-wrap');
    if (clueView) clueView.style.display = 'none';
    if (camViewport) camViewport.style.display = 'flex';
    if (streakWrap) streakWrap.style.display = 'block';

    // Ensure detection callback is wired
    explore.onQuestDetections = (detections) => this.onDetections(detections);

    // Ensure video stream is running and playing
    const videoEl = document.getElementById('quest-camera-feed');
    if (videoEl) {
      if (!explore.isRunning) {
        explore.startCameraSession('quest', 'quest-camera-feed', 'quest-detection-canvas').catch(err => {
          console.warn('Re-activating camera session for quest failed:', err);
        });
      } else if (videoEl.paused) {
        videoEl.play().catch(err => console.debug('Video play error on view switch:', err));
      }
    }

    this.updateFeedbackBanner(false, 'Arahkan kamera ke hewan selama 2.5 detik!');
  }

  // ── HUD Updates ─────────────────────────────────────────────────────────────

  updateQuestHUD() {
    const found = Math.min(this.currentIndex || 0, this.totalAnimals || 0);
    const tot = this.totalAnimals || 0;
    const displayNum = Math.min(found + 1, tot || 1);

    const badgeText = `Satwa ${String(displayNum).padStart(2, '0')} / ${String(tot).padStart(2, '0')}`;
    const pct = tot > 0 ? Math.max(12, Math.min(100, Math.round((displayNum / tot) * 100))) : 100;

    const clueFill = document.getElementById('quest-progress-fill');
    const clueText = document.getElementById('quest-progress-text');
    if (clueFill) clueFill.style.width = `${pct}%`;
    if (clueText) {
      clueText.textContent = badgeText;
    } else {
      const progressBadge = document.getElementById('quest-progress-badge');
      if (progressBadge) progressBadge.textContent = badgeText;
    }

    const camFill = document.getElementById('quest-cam-progress-fill');
    const camText = document.getElementById('quest-cam-progress-text');
    if (camFill) camFill.style.width = `${pct}%`;
    if (camText) {
      camText.textContent = badgeText;
    } else {
      const camTargetBadge = document.getElementById('quest-cam-target-badge');
      if (camTargetBadge) camTargetBadge.textContent = badgeText;
    }

    this.renderSilhouette();
    this.renderClue();
  }

  renderSilhouette() {
    const container = document.getElementById('quest-silhouette-container');
    if (!container || !this.targetAnimal) return;

    this.silhouetteVisible = true;
    container.style.visibility = 'visible';
    const toggleBtn = document.getElementById('btn-toggle-silhouette');
    if (toggleBtn) toggleBtn.textContent = 'Siluet';

    const illustrationId = this.targetAnimal.illustration_id || this.targetAnimal.animal_id;
    if (typeof getAnimalSilhouette === 'function') {
      container.innerHTML = getAnimalSilhouette(illustrationId, 180);
    } else {
      container.innerHTML = `<div style="width:160px;height:160px;background:#222;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:3rem;">🐾</div>`;
    }
  }

  renderClue() {
    const clueText = document.getElementById('quest-clue-text');
    if (!clueText || !this.targetAnimal) return;

    const raw = (this.targetAnimal.clue || 'Amati bentuk siluet dan temukan satwa ini dengan kamera!').trim();
    const lines = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (lines.length > 1) {
      const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const items = lines.map(line => `<li>${esc(line.replace(/^\d+\.\s*/, ''))}</li>`).join('');
      clueText.innerHTML = `<ol class="clue-list-figma">${items}</ol>`;
    } else {
      clueText.textContent = raw;
    }
  }

  toggleSilhouette() {
    this.silhouetteVisible = !this.silhouetteVisible;

    const silhouetteSection = document.getElementById('quest-silhouette-container');
    const toggleBtn = document.getElementById('btn-toggle-silhouette');

    if (this.silhouetteVisible) {
      if (silhouetteSection) silhouetteSection.style.visibility = 'visible';
      if (toggleBtn) toggleBtn.textContent = 'Siluet';
    } else {
      if (silhouetteSection) silhouetteSection.style.visibility = 'hidden';
      if (toggleBtn) toggleBtn.textContent = 'Tampilkan Siluet';
    }
  }

  // ── 15-Minute Countdown Timer ───────────────────────────────────────────────

  _startTimer() {
    this._stopTimer();
    this._timerInterval = setInterval(() => this._tickTimer(), 1000);
    this._tickTimer(); // immediate first tick
  }

  _stopTimer() {
    if (this._timerInterval) {
      clearInterval(this._timerInterval);
      this._timerInterval = null;
    }
  }

  _tickTimer() {
    if (!this._questStartTime) return;
    const elapsed = Date.now() - this._questStartTime;
    const remaining = Math.max(0, QUEST_TIME_LIMIT_MS - elapsed);
    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);

    const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    document.querySelectorAll('.quest-timer-val').forEach(el => {
      el.textContent = timeFormatted;
    });
    const timerPill = document.getElementById('quest-timer-pill');
    if (timerPill) {
      timerPill.textContent = timeFormatted;
    }

    if (remaining <= 0 && !this._timerExpired) {
      this._timerExpired = true;
      this._stopTimer();
      this._handleTimerExpired();
    }
  }

  async _handleTimerExpired() {
    explore.stopCameraSession();
    this._resetStreak();
    ui.showToast('Waktu Quest habis! Coba lagi dengan lebih cepat.', 'error', 4000);

    if (nesamateController.isActive()) {
      await nesamateController.notifyCompleted({
        score: (this.currentIndex || 0) * 100,
        duration_s: Math.round(QUEST_TIME_LIMIT_MS / 1000),
        payload: {
          mode: 'quest',
          reason: 'time_expired',
          satwa_ditemukan: this.currentIndex || 0,
        },
      });
    }

    setTimeout(() => {
      if (!window.appInstance) return;
      if (nesamateController.isActive() && nesamateController.isCompletedSent()) {
        window.appInstance.switchScreen('screen-leaderboard');
      } else {
        window.appInstance.switchScreen('screen-home');
      }
    }, 2500);
  }

  // ── 5-Second Streak Detection ───────────────────────────────────────────────

  onDetections(detections, imgWidth = 0, imgHeight = 0) {
    // Only process if in camera view and quest is active
    if (this._cameraView !== 'camera') return;
    if (!this.sessionId || !this.targetAnimal) return;
    if (this._pendingValidation || this._postValidationCooldown) return;
    if (this._timerExpired) return;

    // Filter out tiny background noise patches (< 0.5% of frame area)
    const frameArea = imgWidth > 0 && imgHeight > 0 ? imgWidth * imgHeight : 0;
    const validDetections = (detections || []).filter(d => {
      if (!frameArea || !d.bbox) return true;
      const bw = Math.max(0, (d.bbox.x2 || 0) - (d.bbox.x1 || 0));
      const bh = Math.max(0, (d.bbox.y2 || 0) - (d.bbox.y1 || 0));
      return (bw * bh) / frameArea >= 0.005;
    });

    const detectedClasses = validDetections.map(d => d.class_name.toLowerCase().trim());
    // Confidence per class (max jika spesies sama muncul beberapa bbox) —
    // dikirim ke backend untuk validasi fail-closed anti false positive.
    const confidencesByClass = {};
    validDetections.forEach(d => {
      const cls = String(d.class_name).toLowerCase().trim();
      const conf = Number(d.confidence) || 0;
      confidencesByClass[cls] = Math.max(confidencesByClass[cls] || 0, conf);
    });

    const hasMatch = detectedClasses.some(cls =>
      this._quickMatchTarget(cls, this.targetAnimal.animal_id)
    );

    if (hasMatch) {
      const now = Date.now();
      if (!this._streakActive) {
        this._streakStart = now;
        this._streakActive = true;
        this._matchFrameCount = 0;
        this._startStreakUiLoop();
      }
      this._lastMatchAt = now;
      this._matchFrameCount += 1;
      this._lastDetectedClasses = detectedClasses;
      this._lastConfidences = confidencesByClass;
      // Bar/banner is updated smoothly by the rAF loop (see _streakTick)
    } else if (!this._streakActive) {
      this.updateFeedbackBanner(false, 'Arahkan kamera ke hewan selama 2.5 detik!');
    }
    // If streak is active but this frame has no match: do nothing here —
    // the rAF loop resets the streak once matches go stale (freshness window).
  }

  // ── Smooth streak UI (decoupled from slow API roundtrips) ──────────────────
  // Backend detections arrive every ~1-3s on CPU, but the countdown bar/text
  // must animate at display refresh rate. rAF interpolates between detections
  // and only checks freshness, so the countdown counts smoothly 3.5→0.

  _startStreakUiLoop() {
    if (this._streakRafId != null) return;
    const tick = () => {
      this._streakRafId = null;
      if (!this._streakActive) return;
      if (this._cameraView !== 'camera') return;

      const now = Date.now();

      // Stale match → reset
      if (this._lastMatchAt == null || (now - this._lastMatchAt) > STREAK_FRESHNESS_MS) {
        this._resetStreak();
        this.updateFeedbackBanner(false, 'Arahkan kamera ke hewan selama 2.5 detik!');
        return;
      }

      const streakElapsed = now - this._streakStart;
      const streakPct = Math.min(100, (streakElapsed / STREAK_REQUIRED_MS) * 100);
      this._updateStreakBar(streakPct);
      const remainingSecs = Math.max(0, (STREAK_REQUIRED_MS - streakElapsed) / 1000).toFixed(1);
      this.updateFeedbackBanner(null, `📸 Tahan kamera! ${remainingSecs}s...`);

      if (streakElapsed >= STREAK_REQUIRED_MS && this._matchFrameCount >= STREAK_MIN_FRAMES) {
        this._pendingValidation = true;
        this._streakActive = false;
        this._updateStreakBar(100);
        this.validateTarget(this._lastDetectedClasses, this._lastConfidences || {});
        return;
      }

      this._streakRafId = requestAnimationFrame(tick);
    };
    this._streakRafId = requestAnimationFrame(tick);
  }

  _stopStreakUiLoop() {
    if (this._streakRafId != null) {
      cancelAnimationFrame(this._streakRafId);
      this._streakRafId = null;
    }
  }

  /**
   * Quick local match check (mirrors backend logic) to avoid unnecessary calls.
   * Only used for streak accumulation — final validation is always via backend.
   */
  _quickMatchTarget(cls, animalId) {
    // Map of animal_id -> detection_classes (must match quest_animals.json).
    // Kelas generik (bird/cat/lizard/cow dll.) dihapus agar objek domestik
    // seperti handuk/bantal tidak bisa memicu quest.
    const detectionMap = {
      deer: ['deer', 'rusa'],
      spotted_deer: ['spotted_deer', 'spotted deer', 'chital', 'axis deer'],
      peacock: ['green peacock', 'white peacock', 'peacock', 'merak'],
      iguana: ['iguana', 'green iguana'],
      goose: ['goose', 'swan', 'angsa', 'angsa putih'],
      duck: ['duck', 'mallard', 'bebek'],
      pigeon: ['pigeon', 'dove', 'merpati', 'burung dara'],
      chicken: ['chicken', 'rooster', 'hen', 'ayam', 'ayam jago', 'ayam betina'],
    };
    const allowed = detectionMap[animalId] || [];
    return cls === animalId || allowed.includes(cls);
  }

  _resetStreak() {
    this._streakStart = null;
    this._streakActive = false;
    this._lastMatchAt = null;
    this._matchFrameCount = 0;
    this._lastConfidences = {};
    this._stopStreakUiLoop();
    this._updateStreakBar(0);
  }

  _updateStreakBar(pct) {
    const bar = document.getElementById('quest-streak-bar');
    if (bar) bar.style.width = `${pct}%`;
  }

  // ── Validation (Backend) ─────────────────────────────────────────────────────

  async validateTarget(detectedClasses, confidences = {}) {
    if (!this.sessionId || !this.targetAnimal) {
      this._pendingValidation = false;
      return;
    }

    try {
      const res = await api.validateQuestTarget(
        this.sessionId,
        this.playerId,
        this.targetAnimal.animal_id,
        detectedClasses,
        confidences
      );

      if (res.validated) {
        if (typeof res.completed_count === 'number') {
          this.currentIndex = res.completed_count;
        } else if (typeof res.next_animal_index === 'number') {
          this.currentIndex = res.next_animal_index;
        }
        this._nextTargetAnimal = res.next_target_animal || null;
        this._showValidationOverlay(true, res);
      } else {
        this._nextTargetAnimal = null;
        this._showValidationOverlay(false, res);
      }
    } catch (err) {
      console.warn('Validation error:', err);
      this._pendingValidation = false;
      this.updateFeedbackBanner(false, 'Gagal memvalidasi. Coba lagi.');
    }
  }

  // ── Validation Overlay ───────────────────────────────────────────────────────

  _showValidationOverlay(success, res) {
    const overlay = document.getElementById('quest-validation-overlay');
    const circle = document.getElementById('quest-val-circle');
    const img = document.getElementById('quest-val-img');
    const title = document.getElementById('quest-validation-title');
    const actionBtn = document.getElementById('btn-validation-action');

    if (!overlay) {
      this._pendingValidation = false;
      return;
    }

    if (success) {
      if (circle) circle.className = 'wl-validation-icon-circle success';
      if (img) img.src = 'assets/icons/icon-check.svg';
      if (title) {
        title.className = 'wl-validation-title success';
        title.textContent = 'Satwa Sesuai';
      }
      if (actionBtn) {
        actionBtn.className = 'btn modal-btn-action modal-btn-success';
        actionBtn.textContent = 'Buka Card';
        actionBtn.onclick = () => {
          this._closeValidationOverlay();
          this._onValidationSuccess(res);
        };
      }
    } else {
      if (circle) circle.className = 'wl-validation-icon-circle danger';
      if (img) img.src = 'assets/icons/icon-cross.svg';
      if (title) {
        title.className = 'wl-validation-title danger';
        title.textContent = 'Satwa Tidak Sesuai';
      }
      if (actionBtn) {
        actionBtn.className = 'btn modal-btn-action modal-btn-danger';
        actionBtn.textContent = 'Coba Lagi';
        actionBtn.onclick = () => {
          this._closeValidationOverlay();
          this._onValidationFail();
        };
      }
    }

    overlay.style.display = 'flex';
  }

  _closeValidationOverlay() {
    const overlay = document.getElementById('quest-validation-overlay');
    if (overlay) overlay.style.display = 'none';
    // Reset title color
    const title = document.getElementById('quest-validation-title');
    if (title) title.style.color = '';
  }

  _onValidationSuccess(res) {
    this._postValidationCooldown = true;

    if (res.is_quest_complete) {
      this._nextTargetAnimal = null;
      this.handleQuestComplete();
    } else {
      const nextTarget = res.next_target_animal || this._nextTargetAnimal || null;
      this.targetAnimal = nextTarget;
      this._nextTargetAnimal = null;

      if (res.discovery_card && window.appInstance) {
        window.appInstance.openDiscoveryModal(res.discovery_card, 'quest');
      }
      this.updateQuestHUD();
    }
  }

  _onValidationFail() {
    this._pendingValidation = false;
    this._postValidationCooldown = false;
    this._resetStreak();
    this.updateFeedbackBanner(false, 'Arahkan kamera ke hewan selama 2.5 detik!');
  }

  // ── Feedback Banner ──────────────────────────────────────────────────────────

  updateFeedbackBanner(success, message) {
    const banner = document.getElementById('quest-feedback-banner') ||
      document.getElementById('quest-feedback-card') ||
      document.querySelector('.camera-bottom-hint-card');
    const iconEl = document.getElementById('quest-feedback-icon');
    const textEl = document.getElementById('quest-feedback-text');

    if (textEl && message != null) {
      textEl.textContent = message;
    }

    if (banner) {
      if (success === true) {
        banner.classList.add('feedback-success');
      } else {
        banner.classList.remove('feedback-success');
      }
    }
    if (iconEl) {
      if (success === true) iconEl.textContent = '✅';
      else if (success === false) iconEl.textContent = '📸';
      else iconEl.textContent = '🔍';
    }
  }

  // ── Called by app.js when "LANJUTKAN" on discovery modal ────────────────────

  onDiscoveryContinue() {
    if (window.appInstance) window.appInstance.closeDiscoveryModal();
    this._pendingValidation = false;
    this._postValidationCooldown = false;
    this._resetStreak();
    this._showClueView();
    this.updateQuestHUD();
  }

  // Lewati sementara: ganti ke hewan lain yang belum ditemukan (bisa kembali lagi nanti)
  async skipCurrentAnimal() {
    if (!this.sessionId || !this.playerId) return;
    if (this._pendingValidation || this._postValidationCooldown || this._timerExpired) return;
    try {
      const res = await api.changeQuestTarget(this.sessionId, this.playerId);
      if (res && res.target_animal) {
        this.targetAnimal = res.target_animal;
        this._resetStreak();
        this._showClueView();
        this.updateQuestHUD();
        ui.showToast(res.message || 'Target diganti ke satwa lain!', 'info');
      } else {
        ui.showToast('Tidak ada hewan lain yang bisa diganti saat ini.', 'info');
      }
    } catch (err) {
      console.error('Skip/change target error:', err);
      ui.showToast(err.message || 'Gagal mengganti target. Coba lagi.', 'error');
    }
  }

  // ── Quest Completion ─────────────────────────────────────────────────────────

  async handleQuestComplete() {
    this._stopTimer();
    explore.stopCameraSession();

    try {
      const result = await api.completeQuestAdventure(this.sessionId, this.playerId);
      storage.recordDailyActivity?.('quest');
      this.populateCompletionScreen(result);

      await nesamateController.notifyCompleted({
        score: result.total_xp || 100,
        duration_s: Math.max(1, Math.round(result.completion_time_seconds || 1)),
        payload: { mode: 'quest', satwa_ditemukan: this.totalAnimals || 8 },
      });
      nesamateController.syncReturnButtons();

      if (window.appInstance) {
        window.appInstance.switchScreen('screen-quest-completion');
      }

      ui.triggerConfetti(4000);
      ui.playQuestSuccessFanfare();
    } catch (err) {
      console.error('Quest complete error:', err);
      this.populateCompletionScreen({ completion_time_seconds: 0, formatted_time: '-- menit' });
      if (window.appInstance) {
        window.appInstance.switchScreen('screen-quest-completion');
      }
    }
  }

  populateCompletionScreen(result) {
    const timeEl = document.getElementById('completion-total-time');
    const countEl = document.getElementById('completion-found-count');

    if (timeEl) {
      timeEl.textContent = result.formatted_time || this._formatDuration(result.completion_time_seconds);
    }
    if (countEl) {
      const n = this.totalAnimals || 8;
      countEl.textContent = `${n}/${n}`;
    }
  }

  _formatDuration(seconds) {
    if (!seconds) return '-- detik';
    const s = Math.round(seconds);
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m > 0) return `${m.toString().padStart(2, '0')} menit ${r.toString().padStart(2, '0')} detik`;
    return `${r} detik`;
  }

  // ── Exit Handling ────────────────────────────────────────────────────────────

  confirmExit() {
    if (window.appInstance) window.appInstance.openConfirmExitModal();
  }

  doExitQuest() {
    this._stopTimer();
    explore.stopCameraSession();
    this._resetStreak();
    this._closeValidationOverlay();
    this.sessionId = null;
    this.targetAnimal = null;
    this.currentIndex = 0;
    this._nextTargetAnimal = null;
    this._timerExpired = false;
    this._pendingValidation = false;
    this._postValidationCooldown = false;
    if (window.appInstance) window.appInstance.switchScreen('screen-home');
  }
}

export const questAdventureController = new QuestAdventureController();
