/**
 * Narration Audio Controller - Manages natural speech playback for discovered animals.
 * Supports Autoplay, zero-latency pre-rendered audio, on-demand fallback, and visual soundwave animation.
 */

class NarrationController {
  constructor() {
    this.audio = new Audio();
    this.currentAnimalId = null;
    this.isPlaying = false;
    this.pillEl = null;
    this.statusEl = null;
    this.iconEl = null;

    this._initAudioEvents();
  }

  init() {
    this.pillEl = document.getElementById('narration-player-pill');
    this.statusEl = document.getElementById('narration-status-text');
    this.iconEl = document.getElementById('narration-btn-icon');

    const toggleBtn = document.getElementById('btn-toggle-narration');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggle();
      });
    }

    if (this.pillEl) {
      this.pillEl.addEventListener('click', () => {
        this.toggle();
      });
    }
  }

  _initAudioEvents() {
    this.audio.addEventListener('play', () => {
      this.isPlaying = true;
      this._updateUI(true, 'Sedang Bercerita...');
    });

    this.audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this._updateUI(false, 'Lanjutkan Cerita');
    });

    this.audio.addEventListener('ended', () => {
      this.isPlaying = false;
      this._updateUI(false, 'Putar Ulang Cerita');
    });

    this.audio.addEventListener('error', (e) => {
      console.warn('Narration playback error:', e);
      this.isPlaying = false;
      this._updateUI(false, 'Dengarkan Cerita');
    });
  }

  /**
   * Play narration for animal with automatic pre-generated or API fallback.
   * Autoplay is handled gracefully with user gesture fallback.
   */
  async play(animalId) {
    if (!animalId) return;

    this.currentAnimalId = animalId.toLowerCase().trim().replace(/ /g, '_');
    
    // First try pre-generated static audio (0ms latency, works offline)
    const staticUrl = `assets/audio/narration/${encodeURIComponent(this.currentAnimalId)}.mp3?v=20261127`;
    const apiUrl = `/api/narration/${encodeURIComponent(this.currentAnimalId)}`;

    this.audio.pause();
    this.audio.currentTime = 0;
    this.audio.src = staticUrl;

    try {
      await this.audio.play();
    } catch (err) {
      // If static file fails or user-gesture blocked autoplay, fallback to API
      console.debug('Direct static autoplay attempt:', err);
      this.audio.src = apiUrl;
      try {
        await this.audio.play();
      } catch (playErr) {
        // Browser requires tap before playing audio
        console.info('Autoplay requires tap gesture, ready on standby.');
        this._updateUI(false, 'Sentuh untuk Dengar');
      }
    }
  }

  pause() {
    this.audio.pause();
  }

  stop() {
    this.audio.pause();
    this.audio.currentTime = 0;
    this.isPlaying = false;
    this._updateUI(false, 'Dengarkan Cerita');
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      if (this.audio.src) {
        this.audio.play().catch(e => console.warn('Play toggle blocked:', e));
      } else if (this.currentAnimalId) {
        this.play(this.currentAnimalId);
      }
    }
  }

  _updateUI(playing, statusText) {
    if (!this.pillEl) {
      this.pillEl = document.getElementById('narration-player-pill');
      this.statusEl = document.getElementById('narration-status-text');
      this.iconEl = document.getElementById('narration-btn-icon');
    }

    if (this.pillEl) {
      this.pillEl.classList.toggle('playing', playing);
    }
    if (this.statusEl && statusText) {
      this.statusEl.textContent = statusText;
    }
    if (this.iconEl) {
      this.iconEl.textContent = playing ? '❚❚' : '▶';
    }
  }
}

export const narrationController = new NarrationController();
