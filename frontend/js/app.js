/**
 * Main Application Orchestrator.
 */
import { storage } from './storage.js';
import { api } from './api.js';
import { ui } from './ui.js';
import { explore } from './explore.js';
import { questController } from './quest.js';
import { encyclopediaController } from './encyclopedia.js';
import { historyController } from './history.js';

class App {
  constructor() {
    this.currentView = 'dashboard-view';
    this.achievements = [];
  }

  async init() {
    ui.init();

    // Make explore controller accessible
    window.exploreController = explore;

    // Setup navigation
    this.setupNavigation();

    // Initialize module controllers
    explore.init();
    await questController.init();
    await encyclopediaController.init();
    historyController.init();

    // Setup Settings listeners
    this.setupSettings();

    // Load achievements
    await this.loadAchievements();

    // Check system health and update top status
    await this.refreshSystemHealth();

    // Refresh Dashboard stats
    this.updateDashboard();

    // Listen for start explore buttons
    const startExploreBtns = document.querySelectorAll('.action-start-explore');
    startExploreBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.switchView('explore-view');
        explore.startCameraSession();
      });
    });

    const startQuestBtns = document.querySelectorAll('.action-open-quests');
    startQuestBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.switchView('quests-view');
      });
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'c' || e.key === 'C') {
        if (explore.isRunning) explore.stopCameraSession();
        else explore.startCameraSession();
      }
    });

    console.log('AI Wildlife Explorer initialized successfully.');
  }

  setupNavigation() {
    const navLinks = document.querySelectorAll('[data-view]');
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetView = link.getAttribute('data-view');
        this.switchView(targetView);
      });
    });
  }

  switchView(viewId) {
    if (!viewId) return;

    // Update nav links active class
    const allLinks = document.querySelectorAll('[data-view]');
    allLinks.forEach(l => {
      if (l.getAttribute('data-view') === viewId) {
        l.classList.add('active');
      } else {
        l.classList.remove('active');
      }
    });

    // Update view sections active class
    const allSections = document.querySelectorAll('.view-section');
    allSections.forEach(s => {
      if (s.id === viewId) {
        s.classList.add('active');
      } else {
        s.classList.remove('active');
      }
    });

    this.currentView = viewId;

    // Specific on-view-switch actions
    if (viewId === 'dashboard-view') {
      this.updateDashboard();
    } else if (viewId === 'history-view') {
      historyController.renderHistory();
    } else if (viewId === 'achievements-view') {
      this.renderAchievements();
    } else if (viewId === 'settings-view') {
      this.loadSettingsDiagnostics();
    }
  }

  updateDashboard() {
    const points = storage.getPoints();
    const completedQuestsCount = Object.keys(storage.data.completedQuests).length;
    const discovered = storage.getDiscoveredClasses();
    const discoveredCount = Object.keys(discovered).length;
    const sessions = storage.getSessions();
    const totalDetections = sessions.reduce((a, s) => a + (s.total_detections || 0), 0);

    // Update Header Points
    const userPointsDisplay = document.getElementById('user-points-display');
    if (userPointsDisplay) userPointsDisplay.textContent = `${points} Poin`;

    // Dashboard Cards
    const dPoints = document.getElementById('dash-points');
    const dQuests = document.getElementById('dash-quests');
    const dDiscoveries = document.getElementById('dash-discoveries');
    const dDetections = document.getElementById('dash-detections');

    if (dPoints) dPoints.textContent = points;
    if (dQuests) dQuests.textContent = completedQuestsCount;
    if (dDiscoveries) dDiscoveries.textContent = discoveredCount;
    if (dDetections) dDetections.textContent = totalDetections;

    // Recent Discoveries list
    const recentListEl = document.getElementById('dash-recent-discoveries');
    if (recentListEl) {
      const discEntries = Object.entries(discovered).sort((a, b) => b[1].firstSeen - a[1].firstSeen).slice(0, 8);
      if (discEntries.length === 0) {
        recentListEl.innerHTML = `
          <div style="text-align: center; padding: 1.5rem; color: var(--color-text-muted);">
            Belum ada penemuan. Mulai petualangan kamera pertamamu!
          </div>
        `;
      } else {
        recentListEl.innerHTML = discEntries.map(([name, info]) => `
          <div class="stat-card" style="padding: 0.85rem 1rem;">
            <div class="stat-icon ${info.category === 'animal' ? 'emerald' : 'sky'}" style="width: 36px; height: 36px; font-size: 1.1rem;">
              ${info.category === 'animal' ? '🐾' : '📦'}
            </div>
            <div>
              <div style="font-weight: 700; text-transform: capitalize;">${name}</div>
              <div style="font-size: 0.75rem; color: var(--color-text-muted);">Ditemukan ${info.count}x</div>
            </div>
          </div>
        `).join('');
      }
    }
  }

  async loadAchievements() {
    try {
      this.achievements = await api.getAchievements();
      this.renderAchievements();
    } catch (err) {
      console.warn('Failed to load achievements list:', err);
    }
  }

  renderAchievements() {
    const grid = document.getElementById('achievements-grid');
    if (!grid) return;

    const unlocked = storage.getUnlockedAchievements();
    grid.innerHTML = '';

    this.achievements.forEach(ach => {
      const isUnlocked = !!unlocked[ach.id];
      const card = document.createElement('div');
      card.className = `card ${isUnlocked ? 'card-elevated' : ''}`;
      card.style.opacity = isUnlocked ? '1' : '0.6';
      card.style.border = isUnlocked ? '1px solid var(--color-emerald-500)' : '1px solid var(--color-border-subtle)';

      card.innerHTML = `
        <div style="display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 0.75rem;">
          <div style="font-size: 2.2rem; line-height: 1; filter: ${isUnlocked ? 'none' : 'grayscale(1)'};">
            ${ach.icon}
          </div>
          <span class="badge ${isUnlocked ? 'badge-completed' : ''}">
            ${isUnlocked ? '✅ Terbuka' : '🔒 Terkunci'}
          </span>
        </div>
        <h3 style="margin-bottom: 0.35rem; color: ${isUnlocked ? '#ffffff' : 'var(--color-text-sub)'};">${ach.title}</h3>
        <p style="font-size: 0.85rem; color: var(--color-text-sub); margin-bottom: 1rem;">
          ${ach.description}
        </p>
        <div style="font-size: 0.8rem; font-weight: 700; color: var(--color-amber-400); border-top: 1px solid var(--color-border-subtle); padding-top: 0.5rem;">
          +${ach.points} Poin Hadiah
        </div>
      `;

      grid.appendChild(card);
    });
  }

  async refreshSystemHealth() {
    try {
      const health = await api.getHealth();
      const dot = document.getElementById('header-status-dot');
      const text = document.getElementById('header-status-text');

      if (health.model_loaded) {
        if (dot) dot.className = 'status-dot';
        if (text) text.textContent = 'Model Siap (YOLO11n)';
      } else {
        if (dot) dot.className = 'status-dot degraded';
        if (text) text.textContent = 'Model Memuat...';
      }
    } catch (_) {
      const dot = document.getElementById('header-status-dot');
      const text = document.getElementById('header-status-text');
      if (dot) dot.className = 'status-dot degraded';
      if (text) text.textContent = 'Server Offline';
    }
  }

  async loadSettingsDiagnostics() {
    try {
      const info = await api.getSystemInfo();
      const devEl = document.getElementById('diag-device');
      const modEl = document.getElementById('diag-model');
      const clsEl = document.getElementById('diag-classes');
      const envEl = document.getElementById('diag-env');

      if (devEl) devEl.textContent = `${info.model_device.toUpperCase()} ${info.cuda_available ? '(CUDA)' : '(CPU Fallback)'}`;
      if (modEl) modEl.textContent = info.model_name;
      if (clsEl) clsEl.textContent = `${info.num_classes} Kelas (80 COCO)`;
      if (envEl) envEl.textContent = `v${info.app_version}`;
    } catch (err) {
      console.warn('Diagnostics fetch failed:', err);
    }
  }

  setupSettings() {
    // Sound toggle
    const soundToggle = document.getElementById('pref-sound-toggle');
    if (soundToggle) {
      soundToggle.checked = storage.getPreference('soundEnabled', true);
      soundToggle.addEventListener('change', (e) => {
        storage.setPreference('soundEnabled', e.target.checked);
        ui.showToast(e.target.checked ? 'Suara efek diaktifkan' : 'Suara efek dinonaktifkan', 'info');
      });
    }

    // Reset data button
    const resetBtn = document.getElementById('btn-reset-data');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        ui.showConfirm(
          'Reset Seluruh Data Aplikasi?',
          'Semua poin ekspedisi, misi yang diselesaikan, dan riwayat penemuan lokal akan dihapus kembali ke awal. Lanjutkan?',
          () => {
            storage.resetAllData();
            this.updateDashboard();
            historyController.renderHistory();
            this.renderAchievements();
            ui.showToast('Data aplikasi berhasil direset ke setelan awal.', 'info');
          }
        );
      });
    }
  }
}

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
