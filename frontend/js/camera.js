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

  async start(videoElement, preferredDeviceId = null) {
    this.videoElement = videoElement;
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
      await this.videoElement.play();

      // Retrieve actual active device
      const tracks = this.stream.getVideoTracks();
      if (tracks.length > 0) {
        const settings = tracks[0].getSettings();
        this.activeDeviceId = settings.deviceId || null;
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

  captureFrameBlob(quality = 0.85) {
    if (!this.videoElement || this.state !== 'active') return null;

    const video = this.videoElement;
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    if (!vw || !vh) return null;

    // Use offscreen canvas for frame extraction
    const offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = vw;
    offscreenCanvas.height = vh;
    const ctx = offscreenCanvas.getContext('2d');

    ctx.drawImage(video, 0, 0, vw, vh);

    return new Promise(resolve => {
      offscreenCanvas.toBlob(blob => resolve(blob), 'image/jpeg', quality);
    });
  }
}

export const camera = new CameraService();
