/**
 * UI Service - Notifications, Web Audio SFX, Confetti Particles, and Micro-interactions.
 * Designed for Duolingo-inspired playful feedback.
 */
import { storage } from './storage.js';

class UIService {
  constructor() {
    this.audioCtx = null;
    this.toastContainer = null;
    this.confettiCanvas = null;
    this.confettiCtx = null;
    this.confettiParticles = [];
    this.confettiAnimationId = null;
  }

  init() {
    window.ui = this;
    // Setup toast container
    this.toastContainer = document.getElementById('toast-container');
    if (!this.toastContainer) {
      this.toastContainer = document.createElement('div');
      this.toastContainer.id = 'toast-container';
      this.toastContainer.className = 'toast-container';
      document.body.appendChild(this.toastContainer);
    }

    // Setup confetti canvas
    this.confettiCanvas = document.getElementById('confetti-canvas');
    if (!this.confettiCanvas) {
      this.confettiCanvas = document.createElement('canvas');
      this.confettiCanvas.id = 'confetti-canvas';
      this.confettiCanvas.className = 'confetti-canvas';
      document.body.appendChild(this.confettiCanvas);
    }
    this.confettiCtx = this.confettiCanvas.getContext('2d');
    this.resizeConfettiCanvas();

    window.addEventListener('resize', () => this.resizeConfettiCanvas());

    // Play tactile sound on interactive button click if sound is enabled
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button, .btn, .nav-item, .chip-filter, .clickable-card');
      if (btn && !btn.disabled) {
        this.playTapSound();
      }
    });
  }

  resizeConfettiCanvas() {
    if (!this.confettiCanvas) return;
    this.confettiCanvas.width = window.innerWidth;
    this.confettiCanvas.height = window.innerHeight;
  }

  initAudio() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playTone(freq = 440, type = 'sine', duration = 0.15, gainVal = 0.1) {
    if (!storage.getPreference('soundEnabled', true)) return;
    try {
      this.initAudio();
      if (!this.audioCtx) return;

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + duration);
    } catch (_) {}
  }

  playTapSound() {
    // Gentle cheerful tap sound
    this.playTone(600, 'triangle', 0.04, 0.04);
  }

  playDiscoverySound() {
    if (!storage.getPreference('soundEnabled', true)) return;
    // Cheerful ascending double chime
    this.playTone(523.25, 'triangle', 0.08, 0.08); // C5
    setTimeout(() => this.playTone(783.99, 'triangle', 0.12, 0.09), 80); // G5
    setTimeout(() => this.playTone(1046.50, 'sine', 0.18, 0.1), 160); // C6
  }

  playQuestSuccessFanfare() {
    if (!storage.getPreference('soundEnabled', true)) return;
    const notes = [
      { f: 523.25, d: 0.1, t: 0 },    // C5
      { f: 659.25, d: 0.1, t: 90 },   // E5
      { f: 783.99, d: 0.1, t: 180 },  // G5
      { f: 1046.50, d: 0.35, t: 270 } // C6
    ];
    notes.forEach(n => {
      setTimeout(() => this.playTone(n.f, 'sine', n.d, 0.12), n.t);
    });
  }

  playLevelUpFanfare() {
    if (!storage.getPreference('soundEnabled', true)) return;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.2, 0.12), idx * 80);
    });
  }

  showToast(message, type = 'info', duration = 3000) {
    if (!this.toastContainer) this.init();

    const toast = document.createElement('div');
    toast.className = `game-toast toast-${type}`;

    let icon = '💡';
    if (type === 'success') icon = '🌟';
    if (type === 'streak') icon = '🔥';
    if (type === 'warning') icon = '⚠️';
    if (type === 'error') icon = '🚨';

    toast.innerHTML = `
      <div class="toast-icon-wrap">${icon}</div>
      <div class="toast-text">${message}</div>
    `;

    this.toastContainer.appendChild(toast);

    // Trigger enter animation
    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    setTimeout(() => {
      toast.classList.remove('visible');
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  spawnXpPopup(x, y, amount = 15) {
    // No-op: EXP system disabled
  }

  triggerConfetti(durationMs = 2800) {
    if (!storage.getPreference('confettiEnabled', true)) return;
    if (!this.confettiCanvas || !this.confettiCtx) return;

    this.resizeConfettiCanvas();
    const colors = ['#58CC02', '#1CB0F6', '#FFC800', '#FF9600', '#FF4B4B', '#A5D6A7', '#B3E5FC'];
    const particleCount = 75;

    this.confettiParticles = [];
    const w = this.confettiCanvas.width;
    const h = this.confettiCanvas.height;

    for (let i = 0; i < particleCount; i++) {
      this.confettiParticles.push({
        x: w * 0.5 + (Math.random() * 80 - 40),
        y: h * 0.45,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() * -12) - 4,
        size: Math.random() * 9 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 12,
        gravity: 0.38,
        friction: 0.98,
        opacity: 1
      });
    }

    if (this.confettiAnimationId) {
      cancelAnimationFrame(this.confettiAnimationId);
    }

    const startTime = Date.now();

    const loop = () => {
      const elapsed = Date.now() - startTime;
      if (elapsed > durationMs) {
        this.confettiCtx.clearRect(0, 0, w, h);
        this.confettiAnimationId = null;
        return;
      }

      this.confettiCtx.clearRect(0, 0, w, h);

      for (let i = 0; i < this.confettiParticles.length; i++) {
        const p = this.confettiParticles[i];
        p.vx *= p.friction;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        if (elapsed > durationMs - 800) {
          p.opacity = Math.max(0, (durationMs - elapsed) / 800);
        }

        this.confettiCtx.save();
        this.confettiCtx.translate(p.x, p.y);
        this.confettiCtx.rotate((p.rotation * Math.PI) / 180);
        this.confettiCtx.fillStyle = p.color;
        this.confettiCtx.globalAlpha = p.opacity;
        this.confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        this.confettiCtx.restore();
      }

      this.confettiAnimationId = requestAnimationFrame(loop);
    };

    loop();
  }

  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    }
  }

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
    }
  }

  showConfirm(title, message, onConfirm, confirmText = 'Lanjutkan', cancelText = 'Batal') {
    const modal = document.getElementById('confirm-modal');
    if (!modal) return;

    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const confirmBtn = document.getElementById('confirm-modal-btn');
    const cancelBtn = document.getElementById('confirm-modal-cancel');

    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;

    if (confirmBtn) {
      confirmBtn.textContent = confirmText;
      const newBtn = confirmBtn.cloneNode(true);
      confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
      newBtn.addEventListener('click', () => {
        this.closeModal('confirm-modal');
        if (typeof onConfirm === 'function') onConfirm();
      });
    }

    if (cancelBtn) {
      cancelBtn.textContent = cancelText;
      cancelBtn.onclick = () => this.closeModal('confirm-modal');
    }

    this.openModal('confirm-modal');
  }
}

export const ui = new UIService();
