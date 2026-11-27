/**
 * Particle Background Service
 * Draws an animated floating wildlife footprint / leaf particle canvas
 * on the home screen background for ambient motion.
 */

const PARTICLE_SHAPES = [
  // Paw print (simplified)
  (ctx, x, y, s, alpha, color) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    // Central pad
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.6, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    // Four toe pads
    const toeR = s * 0.22;
    const offsets = [
      [-s * 0.55, -s * 0.55],
      [-s * 0.15, -s * 0.7],
      [s * 0.25, -s * 0.7],
      [s * 0.55, -s * 0.5],
    ];
    offsets.forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.ellipse(x + ox, y + oy, toeR, toeR * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  },
  // Diamond / gem shape
  (ctx, x, y, s, alpha, color) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s * 0.65, y - s * 0.2);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s * 0.65, y - s * 0.2);
    ctx.closePath();
    ctx.fill();
  },
  // Leaf / foliage
  (ctx, x, y, s, alpha, color) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.bezierCurveTo(x + s, y - s, x + s, y + s, x, y + s * 0.3);
    ctx.bezierCurveTo(x - s, y + s, x - s, y - s, x, y - s);
    ctx.closePath();
    ctx.fill();
  },
  // Star / sparkle
  (ctx, x, y, s, alpha, color) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const outerX = x + s * Math.cos(angle);
      const outerY = y + s * Math.sin(angle);
      const innerAngle = angle + (2 * Math.PI) / 10;
      const innerX = x + (s * 0.4) * Math.cos(innerAngle);
      const innerY = y + (s * 0.4) * Math.sin(innerAngle);
      if (i === 0) ctx.moveTo(outerX, outerY);
      else ctx.lineTo(outerX, outerY);
      ctx.lineTo(innerX, innerY);
    }
    ctx.closePath();
    ctx.fill();
  },
];

const PARTICLE_COLORS = [
  'rgba(88, 204, 2, 1)',    // green primary
  'rgba(28, 176, 246, 1)',  // blue primary
  'rgba(255, 200, 0, 1)',   // yellow
  'rgba(255, 150, 0, 1)',   // orange
  'rgba(70, 163, 2, 1)',    // dark green
];

class ParticleBackground {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.animId = null;
    this.width = 0;
    this.height = 0;
  }

  init(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.resize();
    this.spawnInitialParticles();
    this.loop();

    // Handle resize
    const observer = new ResizeObserver(() => this.resize());
    observer.observe(this.canvas.parentElement);
  }

  resize() {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    this.width = parent.offsetWidth;
    this.height = parent.offsetHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  spawnInitialParticles() {
    const count = 18;
    for (let i = 0; i < count; i++) {
      this.particles.push(this.createParticle(true));
    }
  }

  createParticle(randomY = false) {
    const size = Math.random() * 7 + 4;
    const colorAlphaBase = Math.random() * 0.18 + 0.06;
    const color = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
    const shape = PARTICLE_SHAPES[Math.floor(Math.random() * PARTICLE_SHAPES.length)];

    return {
      x: Math.random() * (this.width || 300),
      y: randomY ? Math.random() * (this.height || 500) : (this.height || 500) + size * 2,
      size,
      color,
      shape,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(Math.random() * 0.5 + 0.2),
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.022,
      alpha: 0,
      targetAlpha: colorAlphaBase,
      fadeIn: true,
      life: 0,
      maxLife: Math.random() * 400 + 250,
    };
  }

  loop() {
    if (!this.ctx) return;

    this.ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;

      // Fade in / fade out
      const fadeOutStart = p.maxLife * 0.75;
      if (p.life < 40) {
        p.alpha = Math.min(p.targetAlpha, (p.life / 40) * p.targetAlpha);
      } else if (p.life > fadeOutStart) {
        p.alpha = p.targetAlpha * (1 - (p.life - fadeOutStart) / (p.maxLife - fadeOutStart));
      } else {
        p.alpha = p.targetAlpha;
      }

      if (p.life >= p.maxLife || p.y < -p.size * 3) {
        this.particles.splice(i, 1);
        this.particles.push(this.createParticle(false));
        continue;
      }

      // Draw with rotation
      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.rotation);
      p.shape(this.ctx, 0, 0, p.size, p.alpha, p.color);
      this.ctx.restore();
      this.ctx.globalAlpha = 1;
    }

    this.animId = requestAnimationFrame(() => this.loop());
  }

  stop() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }
}

export const particleBg = new ParticleBackground();
