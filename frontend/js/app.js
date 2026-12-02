/**
 * Main Application Orchestrator — AI Wildlife Explorer (Redesigned)
 * Manages 8 mobile-first screens, Duolingo gamification state,
 * player profile system, and screen navigation.
 */
import { storage } from './storage.js';
import { api } from './api.js';
import { ui } from './ui.js';
import { explore } from './explore.js?v=20261201b';
import { questAdventureController } from './quest.js?v=20261201c';
import { leaderboardController } from './leaderboard.js?v=20261201';
import { getMascotSvg } from './mascot.js';
import { getGameIconSvg } from './icons.js';
import { particleBg } from './particles.js';
import { getAnimalIllustration, getAnimalSilhouette } from './animal-art.js?v=20261122c';
import { narrationController } from './narration.js?v=20261129';
import { nesamateController } from './nesamate.js?v=20261201c';

class App {
  constructor() {
    this.currentScreen = 'screen-home';
    this.screenHistory = ['screen-home'];
  }

  async init() {
    window.appInstance = this;
    window.exploreController = explore;

    ui.init();

    // Inject Mascot illustrations
    this.renderMascots();

    // Inject bespoke vector icons (replaces emoji placeholders)
    this.injectVectorIcons();

    // Start ambient home particle background
    this.initParticleBackground();

    // Setup navigation and back buttons
    this.setupNavigation();

    // Initialize subsystems
    await explore.init();
    await questAdventureController.init();
    await leaderboardController.init();
    narrationController.init();

    // Verify NesaMate portal token (?t=...) if visitor arrived from NesaMate
    await nesamateController.init();

    // Update home screen data
    this.updateHomeScreen();

    // Ensure player profile is set
    await this.ensurePlayerProfile();

    // Check system health
    await this.refreshSystemHealth();

    console.log('WILDEX ready.');
  }

  renderMascots() {
    // Completion mascot — masih ada di HTML baru
    const completionMascot = document.getElementById('completion-mascot-container');
    if (completionMascot) completionMascot.innerHTML = getMascotSvg('celebrating', 120);
  }

  injectVectorIcons() {
    // Header icons — tidak ada lagi id khusus, cukup lewati
  }

  initParticleBackground() {
    // Particle canvas dihapus dari home baru — lewati
  }

  setupNavigation() {
    // ── Home Screen Mode Cards ─────────────────────────────────────────────
    const btnQuest = document.getElementById('btn-home-quest');
    if (btnQuest) {
      btnQuest.addEventListener('click', () => this.switchScreen('screen-quest-instructions'));
      btnQuest.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') this.switchScreen('screen-quest-instructions');
      });
    }

    const btnExplore = document.getElementById('btn-home-explore');
    if (btnExplore) {
      btnExplore.addEventListener('click', () => this.switchScreen('screen-explore-instructions'));
      btnExplore.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') this.switchScreen('screen-explore-instructions');
      });
    }

    const btnLeaderboard = document.getElementById('btn-home-leaderboard');
    if (btnLeaderboard) {
      btnLeaderboard.addEventListener('click', () => this.switchScreen('screen-leaderboard'));
      btnLeaderboard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') this.switchScreen('screen-leaderboard');
      });
    }

    // ── Top Header Buttons ─────────────────────────────────────────────────
    const btnHeaderJournal = document.getElementById('btn-header-journal');
    if (btnHeaderJournal) {
      btnHeaderJournal.addEventListener('click', () => this.switchScreen('screen-journal'));
    }

    const btnHeaderProfile = document.getElementById('btn-header-profile');
    if (btnHeaderProfile) {
      btnHeaderProfile.addEventListener('click', () => this.openPlayerProfileModal());
    }

    // ── Edit Player Button (Home) ─────────────────────────────────────────
    const btnEditPlayer = document.getElementById('btn-edit-player-home');
    if (btnEditPlayer) {
      btnEditPlayer.addEventListener('click', () => this.openPlayerProfileModal());
    }

    // ── Back Buttons ──────────────────────────────────────────────────────
    const backBtns = document.querySelectorAll('.btn-screen-back');
    backBtns.forEach(btn => {
      btn.addEventListener('click', () => this.navigateBack());
    });

    // ── Quest Instructions Screen ─────────────────────────────────────────
    const btnStartQuestFlow = document.getElementById('btn-start-quest-flow');
    if (btnStartQuestFlow) {
      btnStartQuestFlow.addEventListener('click', () => {
        // Go to Name Input screen first
        questAdventureController.goToNameInput();
      });
    }

    const btnBackQuestInstructions = document.getElementById('btn-back-quest-instructions');
    if (btnBackQuestInstructions) {
      btnBackQuestInstructions.addEventListener('click', () => this.navigateBack());
    }

    // ── Name Input Screen ─────────────────────────────────────────────────
    const btnBackNameInput = document.getElementById('btn-back-name-input');
    if (btnBackNameInput) {
      btnBackNameInput.addEventListener('click', () => this.navigateBack());
    }

    const btnConfirmNameInput = document.getElementById('btn-confirm-name-input');
    if (btnConfirmNameInput) {
      btnConfirmNameInput.addEventListener('click', async () => {
        await questAdventureController.confirmNameAndStart();
      });
    }

    // Allow Enter key in name input to confirm
    const questUsernameInput = document.getElementById('input-quest-username');
    if (questUsernameInput) {
      questUsernameInput.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter') await questAdventureController.confirmNameAndStart();
      });
    }

    // ── Quest Gameplay Screen ─────────────────────────────────────────────
    const btnExitQuestGameplay = document.getElementById('btn-exit-quest-gameplay');
    if (btnExitQuestGameplay) {
      btnExitQuestGameplay.addEventListener('click', () => {
        questAdventureController.confirmExit();
      });
    }

    const btnExitQuestClue = document.getElementById('btn-exit-quest-clue');
    if (btnExitQuestClue) {
      btnExitQuestClue.addEventListener('click', () => {
        questAdventureController.confirmExit();
      });
    }

    const btnToggleSilhouette = document.getElementById('btn-toggle-silhouette');
    if (btnToggleSilhouette) {
      btnToggleSilhouette.addEventListener('click', () => {
        questAdventureController.toggleSilhouette();
      });
    }

    // "Cari Hewan" button — switches from clue view to camera view
    const btnQuestCari = document.getElementById('btn-quest-cari');
    if (btnQuestCari) {
      btnQuestCari.addEventListener('click', () => {
        questAdventureController._showCameraView();
      });
    }

    // "Petunjuk" back button — switches from camera back to clue view
    const btnQuestBackToClue = document.getElementById('btn-quest-back-to-clue');
    if (btnQuestBackToClue) {
      btnQuestBackToClue.addEventListener('click', () => {
        questAdventureController._showClueView();
      });
    }

    const btnQuestSkip = document.getElementById('btn-quest-skip');
    if (btnQuestSkip) {
      btnQuestSkip.addEventListener('click', async () => {
        await questAdventureController.skipCurrentAnimal();
      });
    }

    // ── Explore Instructions Screen ───────────────────────────────────────
    const btnStartExploreFlow = document.getElementById('btn-start-explore-flow');
    if (btnStartExploreFlow) {
      btnStartExploreFlow.addEventListener('click', async () => {
        this.switchScreen('screen-explore-gameplay');
        try {
          await explore.startCameraSession('explore', 'explore-camera-feed', 'explore-detection-canvas');
        } catch (err) {
          console.warn('Explore camera start error:', err);
        }
      });
    }

    const btnBackExploreInstructions = document.getElementById('btn-back-explore-instructions');
    if (btnBackExploreInstructions) {
      btnBackExploreInstructions.addEventListener('click', () => this.navigateBack());
    }

    // ── Explore Gameplay Screen ───────────────────────────────────────────
    const btnExitExploreGameplay = document.getElementById('btn-exit-explore-gameplay');
    if (btnExitExploreGameplay) {
      btnExitExploreGameplay.addEventListener('click', () => {
        explore.stopCameraSession();
        this.navigateBack();
      });
    }

    // ── Quest Completion Screen ───────────────────────────────────────────
    const btnCompletionLeaderboard = document.getElementById('btn-completion-view-leaderboard');
    if (btnCompletionLeaderboard) {
      btnCompletionLeaderboard.addEventListener('click', () => {
        this.switchScreen('screen-leaderboard');
      });
    }

    // ── Leaderboard Screen ────────────────────────────────────────────────
    const btnBackLeaderboard = document.getElementById('btn-back-leaderboard');
    if (btnBackLeaderboard) {
      btnBackLeaderboard.addEventListener('click', () => this.navigateBack());
    }

    // ── Journal Screen ────────────────────────────────────────────────────
    const btnBackJournal = document.getElementById('btn-back-journal');
    if (btnBackJournal) {
      btnBackJournal.addEventListener('click', () => this.navigateBack());
    }

    // ── Player Profile Modal ──────────────────────────────────────────────
    const btnCancelProfile = document.getElementById('btn-cancel-profile');
    if (btnCancelProfile) {
      btnCancelProfile.addEventListener('click', () => this.closePlayerProfileModal());
    }

    const btnSaveProfile = document.getElementById('btn-save-profile');
    if (btnSaveProfile) {
      btnSaveProfile.addEventListener('click', async () => {
        await this.savePlayerProfile();
      });
    }

    // ── Exit Confirm Modal ────────────────────────────────────────────────
    const btnCancelExit = document.getElementById('btn-cancel-exit');
    if (btnCancelExit) {
      btnCancelExit.addEventListener('click', () => this.closeConfirmExitModal());
    }

    const btnConfirmExit = document.getElementById('btn-confirm-exit');
    if (btnConfirmExit) {
      btnConfirmExit.addEventListener('click', () => {
        this.closeConfirmExitModal();
        questAdventureController.doExitQuest();
      });
    }

    // ── Discovery Card Modal ──────────────────────────────────────────────
    const btnDiscoveryContinue = document.getElementById('btn-discovery-continue');
    if (btnDiscoveryContinue) {
      btnDiscoveryContinue.addEventListener('click', () => {
        questAdventureController.onDiscoveryContinue();
      });
    }
  }

  switchScreen(screenId) {
    if (!screenId) return;

    // Stop camera when leaving camera gameplay screens
    const cameraScreens = ['screen-quest-gameplay', 'screen-explore-gameplay'];
    if (cameraScreens.includes(this.currentScreen) && !cameraScreens.includes(screenId)) {
      explore.stopCameraSession();
    }

    const allScreens = document.querySelectorAll('.game-screen');
    allScreens.forEach(s => {
      s.classList.toggle('active', s.id === screenId);
    });

    // Hide header during full-screen gameplay
    const gameHeader = document.getElementById('game-top-header');
    const isFullscreen = cameraScreens.includes(screenId);
    if (gameHeader) {
      gameHeader.style.display = isFullscreen ? 'none' : '';
    }

    // Push to history (avoid duplicate consecutive entries)
    if (this.currentScreen !== screenId) {
      this.screenHistory.push(this.currentScreen);
    }
    this.currentScreen = screenId;

    // Screen-specific initialization
    if (screenId === 'screen-home') {
      this.updateHomeScreen();
    } else if (screenId === 'screen-leaderboard') {
      leaderboardController.loadAndRender();
      nesamateController.syncReturnButtons();
    } else if (screenId === 'screen-journal') {
      this.renderJournal();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navigateBack() {
    if (this.screenHistory.length > 0) {
      let prev = this.screenHistory.pop();
      // Safety: never return to a camera gameplay screen via back button
      while (
        (prev === 'screen-quest-gameplay' || prev === 'screen-explore-gameplay') &&
        this.screenHistory.length > 0
      ) {
        prev = this.screenHistory.pop();
      }
      if (prev === 'screen-quest-gameplay' || prev === 'screen-explore-gameplay') {
        this.switchScreen('screen-home');
      } else {
        this.switchScreen(prev || 'screen-home');
      }
    } else {
      this.switchScreen('screen-home');
    }
  }

  // ── Player Profile ─────────────────────────────────────────────────────

  async ensurePlayerProfile() {
    let playerId = storage.getPlayerId();
    const username = storage.getUsername();

    if (!playerId) {
      try {
        const profile = await api.getPlayerProfile(username);
        playerId = profile.player_id;
        storage.setPlayerId(playerId);
        storage.setUsername(profile.username);
      } catch (err) {
        console.warn('Could not fetch player profile from server:', err);
      }
    }

    this.updateHomePlayerBar();
  }

  updateHomePlayerBar() {
    const usernameEl = document.getElementById('home-player-username');
    if (usernameEl) usernameEl.textContent = storage.getUsername();
  }

  openPlayerProfileModal() {
    const modal = document.getElementById('modal-player-profile');
    const input = document.getElementById('input-profile-username');
    if (input) {
      input.value = storage.getUsername();
      if (nesamateController.isActive()) {
        input.readOnly = true;
        input.title = 'Nama otomatis dari NesaMate';
      } else {
        input.readOnly = false;
        input.title = '';
      }
    }
    if (modal) modal.classList.add('open');
  }

  closePlayerProfileModal() {
    const modal = document.getElementById('modal-player-profile');
    if (modal) modal.classList.remove('open');
  }

  async savePlayerProfile() {
    const input = document.getElementById('input-profile-username');
    const newName = input ? input.value.trim() : '';
    if (!newName) return;

    storage.setUsername(newName);

    try {
      const profile = await api.getPlayerProfile(newName);
      storage.setPlayerId(profile.player_id);
      ui.showToast(`Profil disimpan: ${newName}`, 'success');
    } catch (err) {
      ui.showToast(`Profil diperbarui: ${newName}`, 'success');
    }

    this.closePlayerProfileModal();
    this.updateHomePlayerBar();
    this.updateHomeScreen();
  }

  openConfirmExitModal() {
    const modal = document.getElementById('modal-confirm-exit');
    if (modal) modal.classList.add('open');
  }

  closeConfirmExitModal() {
    const modal = document.getElementById('modal-confirm-exit');
    if (modal) modal.classList.remove('open');
  }

  openDiscoveryModal(discoveryCard, mode = 'quest') {
    const modal = document.getElementById('modal-discovery-card');
    if (!modal) return;

    // Update badge
    const badge = document.getElementById('discovery-badge-header');
    if (badge) {
      if (mode === 'quest') {
        badge.textContent = '🎉 Satwa Ditemukan!';
      } else if (mode === 'explore') {
        badge.textContent = '✨ Satwa Ditemukan!';
      } else {
        badge.textContent = '📖 Informasi Satwa';
      }
    }

    // Animal artwork
    const artWrap = document.getElementById('discovery-art-wrap');
    if (artWrap) {
      artWrap.innerHTML = getAnimalIllustration(discoveryCard.illustration_id || discoveryCard.animal_id, 120);
    }

    // Info fields
    const nameEl    = document.getElementById('discovery-animal-name');
    const sciEl     = document.getElementById('discovery-scientific-name');
    const habitatEl = document.getElementById('discovery-habitat');
    const dietEl    = document.getElementById('discovery-diet');
    const charEl    = document.getElementById('discovery-characteristics');
    const factEl    = document.getElementById('discovery-interesting-fact');

    if (nameEl)    nameEl.textContent    = discoveryCard.common_name     || discoveryCard.display_name  || 'Satwa';
    if (sciEl)     sciEl.textContent     = discoveryCard.scientific_name  || 'Fauna';
    if (habitatEl) habitatEl.textContent = discoveryCard.habitat          || 'Habitat alami';
    if (dietEl)    dietEl.textContent    = discoveryCard.diet             || 'Bervariasi';
    if (charEl)    charEl.textContent    = discoveryCard.characteristics  || 'Satwa liar teramati oleh AI.';
    if (factEl)    factEl.textContent    = discoveryCard.interesting_fact || 'Satwa unik dan menakjubkan.';

    modal.classList.add('open');
    ui.triggerConfetti(2000);
    ui.playDiscoverySound();

    // Auto-play natural voice narration (Gemini 3.8 Flash TTS)
    const animalId = discoveryCard.animal_id || discoveryCard.common_name;
    narrationController.play(animalId);
  }

  closeDiscoveryModal() {
    narrationController.stop();
    const modal = document.getElementById('modal-discovery-card');
    if (modal) modal.classList.remove('open');
  }

  // ── Home Screen & Stats ────────────────────────────────────────────────
  updateHomeScreen() {
    this.updateHomePlayerBar();
  }

  updateHeaderStats() {
    this.updateHomePlayerBar();
  }

  openJournalEntry(animalId) {
    this.switchScreen('screen-journal');
  }

  // ── Journal (Screen 8) ────────────────────────────────────────────────

  async renderJournal() {
    const grid = document.getElementById('journal-cards-grid');
    if (!grid) return;

    grid.innerHTML = '<div style="text-align:center; padding:20px; color: var(--color-text-sub);">⏳ Memuat jurnal...</div>';

    const playerId = storage.getPlayerId();
    if (!playerId) {
      grid.innerHTML = '<div style="text-align:center; padding:20px; color: var(--color-text-sub);">Simpan profil untuk memuat jurnal.</div>';
      return;
    }

    try {
      const journal = await api.getPlayerJournal(playerId);
      const collection = journal.collection || [];

      // Update progress bar
      const countEl = document.getElementById('journal-collection-count');
      const barEl   = document.getElementById('journal-collection-progress-bar');
      const discovered = collection.filter(c => c.discovered).length;
      const total      = collection.length;
      if (countEl) countEl.textContent = `${discovered} / ${total} Ditemukan`;
      if (barEl)   barEl.style.width   = `${Math.round((discovered / Math.max(1, total)) * 100)}%`;

      grid.innerHTML = '';
      collection.forEach(item => {
        const card = document.createElement('div');
        card.className = `journal-collectible-card ${item.discovered ? 'is-unlocked' : 'is-locked'}`;

        card.innerHTML = `
          <div class="journal-card-badge-wrap">
            <div class="journal-card-icon ${item.discovered ? 'unlocked-icon' : 'locked-icon'}">
              ${item.discovered ? getAnimalIllustration(item.illustration_id || item.animal_id, 52) : '🔒'}
            </div>
            ${item.discovered ? '<span class="journal-check-pill">✓</span>' : ''}
          </div>
          <div class="journal-card-info">
            <h4 class="journal-card-title">${item.discovered ? item.common_name : '???'}</h4>
            <div class="journal-card-sub">${item.discovered ? item.scientific_name : 'Temukan dengan kamera'}</div>
            <div class="journal-card-status">
              ${item.discovered
                ? `<span class="chip-tag chip-easy">Ditemukan ${item.discovery_count}x</span>`
                : `<span class="chip-tag chip-muted">Belum Teramati</span>`}
            </div>
          </div>`;

        if (item.discovered) {
          card.addEventListener('click', () => this.openDiscoveryModal({
            common_name: item.common_name,
            scientific_name: item.scientific_name,
            illustration_id: item.illustration_id,
            animal_id: item.animal_id,
            habitat: item.habitat,
            diet: item.diet,
            characteristics: item.characteristics,
            interesting_fact: item.interesting_fact
          }, 'journal'));
        }

        grid.appendChild(card);
      });
    } catch (err) {
      console.error('Journal load error:', err);
      grid.innerHTML = '<div style="text-align:center; padding:20px; color: var(--color-text-sub);">Gagal memuat jurnal.</div>';
    }
  }

  // ── System Health ──────────────────────────────────────────────────────

  async refreshSystemHealth() {
    try {
      await api.getHealth();
    } catch (_) {}
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
