/**
 * Quest Controller - Gamification engine, state machine, and target validation HUD.
 */
import { api } from './api.js';
import { storage } from './storage.js';
import { ui } from './ui.js';

class QuestController {
  constructor() {
    this.quests = [];
    this.activeQuest = null;
    this.matchedTargets = new Set();
    this.isCompleted = false;
    this.filterCategory = 'all';

    // HUD element cache
    this.hudEl = null;
    this.hudTitleEl = null;
    this.hudClueEl = null;
    this.hudProgressEl = null;
    this.hudStatusEl = null;
  }

  async init() {
    this.hudEl = document.getElementById('active-quest-hud');
    this.hudTitleEl = document.getElementById('quest-hud-title');
    this.hudClueEl = document.getElementById('quest-hud-clue');
    this.hudProgressEl = document.getElementById('quest-hud-progress');
    this.hudStatusEl = document.getElementById('quest-hud-status');

    // Make this controller globally accessible for explore frame events
    window.activeQuestController = this;

    // Load quests from API
    await this.loadQuests();

    // Close HUD button
    const closeHudBtn = document.getElementById('btn-close-quest-hud');
    if (closeHudBtn) {
      closeHudBtn.addEventListener('click', () => {
        this.cancelActiveQuest();
      });
    }

    // Filter pills in Quests view
    const filterPills = document.querySelectorAll('.quest-filter-pill');
    filterPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        filterPills.forEach(p => p.classList.remove('active'));
        e.target.classList.add('active');
        this.filterCategory = e.target.dataset.category || 'all';
        this.renderQuestGrid();
      });
    });
  }

  async loadQuests() {
    try {
      this.quests = await api.getQuests();
      this.renderQuestGrid();
    } catch (err) {
      console.error('Failed to load quests:', err);
    }
  }

  renderQuestGrid() {
    const grid = document.getElementById('quests-grid');
    if (!grid) return;

    grid.innerHTML = '';

    const filtered = this.quests.filter(q => {
      if (this.filterCategory === 'all') return true;
      if (this.filterCategory === 'easy' && q.difficulty.toLowerCase() === 'mudah') return true;
      if (this.filterCategory === 'medium' && q.difficulty.toLowerCase() === 'sedang') return true;
      if (this.filterCategory === 'hard' && q.difficulty.toLowerCase() === 'sulit') return true;
      if (this.filterCategory === 'animal' && q.category === 'animal') return true;
      if (this.filterCategory === 'everyday' && q.category === 'everyday') return true;
      if (this.filterCategory === 'multi' && q.category === 'multi') return true;
      return false;
    });

    filtered.forEach(quest => {
      const isCompleted = storage.isQuestCompleted(quest.id);
      const card = document.createElement('div');
      card.className = `quest-card ${isCompleted ? 'completed' : ''}`;

      let diffBadge = 'badge-easy';
      if (quest.difficulty.toLowerCase() === 'sedang') diffBadge = 'badge-medium';
      if (quest.difficulty.toLowerCase() === 'sulit') diffBadge = 'badge-hard';

      card.innerHTML = `
        <div class="quest-header">
          <div class="quest-icon">${quest.icon || '🎯'}</div>
          <div style="display: flex; gap: 0.4rem; align-items: center;">
            <span class="badge ${diffBadge}">${quest.difficulty}</span>
            <span class="badge" style="background: rgba(245, 158, 11, 0.15); color: var(--color-amber-400); font-weight: 700;">
              +${quest.reward_points} Poin
            </span>
          </div>
        </div>

        <h3 style="margin-bottom: 0.4rem;">${quest.title}</h3>
        <p style="font-size: 0.85rem; color: var(--color-text-sub); margin-bottom: 1rem; flex: 1;">
          ${quest.description}
        </p>

        <div style="background: var(--color-bg-surface-elevated); padding: 0.75rem; border-radius: var(--radius-md); font-size: 0.8rem; margin-bottom: 1rem; border: 1px solid var(--color-border-subtle);">
          <div style="color: var(--color-amber-400); font-weight: 600; margin-bottom: 2px;">💡 Petunjuk:</div>
          <div style="color: var(--color-text-sub);">${quest.clue}</div>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; margin-top: auto;">
          <div style="font-size: 0.75rem; color: var(--color-text-muted);">
            Target: <code>${quest.target_classes.join(', ')}</code>
          </div>
          ${isCompleted 
            ? `<span class="badge badge-completed">✅ Tuntas</span>`
            : `<button class="btn btn-primary btn-sm btn-start-quest" data-id="${quest.id}">
                 Mulai Misi
               </button>`
          }
        </div>
      `;

      const startBtn = card.querySelector('.btn-start-quest');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          this.startQuest(quest.id);
        });
      }

      grid.appendChild(card);
    });
  }

  startQuest(questId) {
    const quest = this.quests.find(q => q.id === questId);
    if (!quest) return;

    this.activeQuest = quest;
    this.matchedTargets.clear();
    this.isCompleted = false;

    // Switch view to explore
    const navExplore = document.querySelector('[data-view="explore-view"]');
    if (navExplore) navExplore.click();

    // Show HUD
    this.updateHUD();
    if (this.hudEl) this.hudEl.style.display = 'flex';

    // Auto-start camera if idle
    const exploreCtrl = window.exploreController;
    if (exploreCtrl && !exploreCtrl.isRunning) {
      exploreCtrl.startCameraSession();
    }

    ui.showToast(`Misi Aktif: ${quest.title}`, 'info');
  }

  cancelActiveQuest() {
    this.activeQuest = null;
    this.matchedTargets.clear();
    this.isCompleted = false;
    if (this.hudEl) this.hudEl.style.display = 'none';
  }

  updateHUD() {
    if (!this.activeQuest || !this.hudEl) return;

    if (this.hudTitleEl) this.hudTitleEl.textContent = this.activeQuest.title;
    if (this.hudClueEl) this.hudClueEl.textContent = this.activeQuest.clue;

    const total = this.activeQuest.target_classes.length;
    const found = this.matchedTargets.size;

    if (this.hudProgressEl) {
      this.hudProgressEl.textContent = `Target: ${found}/${total} (${Array.from(this.matchedTargets).join(', ') || 'Belum ada'})`;
    }

    if (this.hudStatusEl) {
      if (this.isCompleted) {
        this.hudStatusEl.textContent = '🎉 Misi Berhasil Divalidasi!';
        this.hudStatusEl.style.color = 'var(--color-emerald-400)';
      } else {
        this.hudStatusEl.textContent = '🔍 Arahkan kamera ke target...';
        this.hudStatusEl.style.color = 'var(--color-amber-400)';
      }
    }
  }

  async onDetections(detections) {
    if (!this.activeQuest || this.isCompleted) return;

    const detectedNames = detections.map(d => d.class_name.toLowerCase().trim());
    const confidences = {};
    detections.forEach(d => {
      confidences[d.class_name.toLowerCase().trim()] = d.confidence;
    });

    // Check with backend API
    try {
      const checkRes = await api.checkQuest(this.activeQuest.id, detectedNames, confidences);

      if (checkRes.matched) {
        checkRes.matched_targets.forEach(t => this.matchedTargets.add(t));
        this.updateHUD();
      }

      if (checkRes.completed && !this.isCompleted) {
        this.isCompleted = true;
        await this.handleQuestCompletion();
      }
    } catch (err) {
      console.warn('Quest check API error:', err);
    }
  }

  async handleQuestCompletion() {
    const quest = this.activeQuest;
    if (!quest) return;

    // Generate unique completion token
    const token = `token_${quest.id}_${Date.now()}`;

    // Play fanfare
    ui.playQuestSuccessFanfare();

    try {
      // Complete quest via backend API
      const compRes = await api.completeQuest(quest.id, token);

      // Persist in local storage
      const newlyCompleted = storage.markQuestCompleted(quest.id, token);
      if (newlyCompleted && compRes.points_awarded > 0) {
        storage.addPoints(compRes.points_awarded);
      }

      // Update UI Header Points
      const pointsPill = document.getElementById('user-points-display');
      if (pointsPill) pointsPill.textContent = `${storage.getPoints()} Poin`;

      // Check achievements
      this.evaluateAchievements();

      // Refresh quest grid cards
      this.renderQuestGrid();

      // Show Completion Celebration Modal
      this.showCompletionModal(quest, compRes.points_awarded);
    } catch (err) {
      console.error('Quest completion failed:', err);
      ui.showToast('Gagal memverifikasi penyelesaian misi di server.', 'error');
    }
  }

  evaluateAchievements() {
    const completedCount = Object.keys(storage.data.completedQuests).length;
    const totalDetections = storage.data.sessions.reduce((a, s) => a + (s.total_detections || 0), 0);
    const discoveredClassesCount = Object.keys(storage.data.discoveredClasses).length;

    if (totalDetections >= 1 && storage.unlockAchievement('first_discovery')) {
      ui.showToast('🏆 Prestasi Terbuka: Penjelajah Pemula (+25 Poin)', 'success');
      storage.addPoints(25);
    }

    if (completedCount >= 1 && storage.unlockAchievement('first_quest')) {
      ui.showToast('🏆 Prestasi Terbuka: Misi Pertama Tuntas (+50 Poin)', 'success');
      storage.addPoints(50);
    }

    if (completedCount >= 5 && storage.unlockAchievement('quest_master_5')) {
      ui.showToast('🏆 Prestasi Terbuka: Penakluk Ekspedisi (+100 Poin)', 'success');
      storage.addPoints(100);
    }

    if (discoveredClassesCount >= 3 && storage.unlockAchievement('category_explorer_3')) {
      ui.showToast('🏆 Prestasi Terbuka: Pengamat Multidimensi (+75 Poin)', 'success');
      storage.addPoints(75);
    }
  }

  showCompletionModal(quest, pointsAwarded) {
    const modal = document.getElementById('quest-completion-modal');
    const body = document.getElementById('completion-modal-body');
    if (!modal || !body) return;

    body.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div style="font-size: 3.5rem; animation: bounce 1s infinite;">🎉</div>
        <h2 style="color: #ffffff; margin-top: 0.5rem;">Misi Berhasil Dituntaskan!</h2>
        <p style="color: var(--color-emerald-400); font-weight: 600; font-size: 1.1rem; margin-top: 4px;">
          ${quest.title}
        </p>
      </div>

      <div style="background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.35); border-radius: var(--radius-lg); padding: 1.25rem; text-align: center; margin-bottom: 1.5rem;">
        <div style="font-size: 0.9rem; color: var(--color-text-sub);">Hadiah Ekspedisi Diperoleh:</div>
        <div style="font-size: 2.2rem; font-weight: 800; color: var(--color-amber-400);">
          +${pointsAwarded} Poin Eksplorasi
        </div>
      </div>

      <div style="background: var(--color-bg-surface); border: 1px solid var(--color-border-subtle); border-radius: var(--radius-md); padding: 1rem; margin-bottom: 1.5rem;">
        <div style="font-weight: 600; margin-bottom: 0.35rem; color: var(--color-emerald-400);">Target Tervalidasi:</div>
        <p style="font-size: 0.9rem; color: var(--color-text-sub); line-height: 1.5;">
          ${quest.instructions}
        </p>
      </div>

      <div style="display: flex; gap: 0.75rem;">
        <button class="btn btn-secondary" style="flex: 1;" onclick="document.getElementById('quest-completion-modal').classList.remove('open');">
          Lanjut Jelajah
        </button>
        <button class="btn btn-primary" style="flex: 1;" id="btn-next-quest-action">
          Pilih Misi Lain
        </button>
      </div>
    `;

    const nextBtn = body.querySelector('#btn-next-quest-action');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        ui.closeModal('quest-completion-modal');
        this.cancelActiveQuest();
        const questNav = document.querySelector('[data-view="quests-view"]');
        if (questNav) questNav.click();
      });
    }

    ui.openModal('quest-completion-modal');
  }
}

export const questController = new QuestController();
