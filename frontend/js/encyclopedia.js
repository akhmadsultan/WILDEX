/**
 * Wildlife Journal & Encyclopedia Controller - Screen 8 (Collection Album)
 * and Screen 9 (Journal Entry Details).
 */
import { api } from './api.js';
import { storage } from './storage.js';

class EncyclopediaController {
  constructor() {
    this.animals = [];
    this.objects = [];
    this.allEntries = [];
    this.searchTerm = '';
    this.selectedCategory = 'all';
    this.currentEntry = null;

    this.gridEl = null;
    this.searchInputEl = null;
    this.categoryPills = null;
  }

  async init() {
    this.gridEl = document.getElementById('journal-grid-container');
    this.searchInputEl = document.getElementById('journal-search-input');
    this.categoryPills = document.querySelectorAll('.journal-filter-chip');

    await this.loadData();

    // Search input
    if (this.searchInputEl) {
      this.searchInputEl.addEventListener('input', (e) => {
        this.searchTerm = e.target.value.toLowerCase().trim();
        this.renderJournal();
      });
    }

    // Filter chips
    if (this.categoryPills) {
      this.categoryPills.forEach(pill => {
        pill.addEventListener('click', (e) => {
          this.categoryPills.forEach(p => p.classList.remove('active'));
          e.currentTarget.classList.add('active');
          this.selectedCategory = e.currentTarget.dataset.category || 'all';
          this.renderJournal();
        });
      });
    }

    // "Cari dengan Kamera" button on detail screen
    const findWithCameraBtn = document.getElementById('btn-journal-find-camera');
    if (findWithCameraBtn) {
      findWithCameraBtn.addEventListener('click', () => {
        if (window.appInstance) {
          window.appInstance.switchScreen('screen-explore-intro');
        }
      });
    }
  }

  async loadData() {
    try {
      const [animalsData, objectsData] = await Promise.all([
        api.getAnimals(),
        api.getObjects()
      ]);

      this.animals = animalsData || [];
      this.objects = objectsData || [];

      this.allEntries = [
        ...this.animals.map(a => ({ ...a, is_animal: true })),
        ...this.objects.map(o => ({ ...o, is_animal: false }))
      ];

      this.renderJournal();
      this.updateJournalStats();
    } catch (err) {
      console.error('Failed to load encyclopedia data:', err);
    }
  }

  updateJournalStats() {
    const discovered = storage.getDiscoveredClasses();
    const animalEntries = this.animals;
    let discoveredAnimalsCount = 0;

    animalEntries.forEach(a => {
      if (discovered[a.class_name.toLowerCase()]) {
        discoveredAnimalsCount++;
      }
    });

    const countEl = document.getElementById('journal-discovered-count');
    const barEl = document.getElementById('journal-progress-bar');
    const percent = Math.round((discoveredAnimalsCount / Math.max(1, animalEntries.length)) * 100);

    if (countEl) countEl.textContent = `${discoveredAnimalsCount} / ${animalEntries.length} Satwa Ditemukan`;
    if (barEl) barEl.style.width = `${percent}%`;
  }

  renderJournal() {
    if (!this.gridEl) return;
    this.gridEl.innerHTML = '';

    const discovered = storage.getDiscoveredClasses();

    const filtered = this.allEntries.filter(entry => {
      if (this.selectedCategory === 'animal' && !entry.is_animal) return false;
      if (this.selectedCategory === 'everyday' && entry.is_animal) return false;

      if (this.searchTerm) {
        const dName = (entry.display_name || '').toLowerCase();
        const cName = (entry.class_name || '').toLowerCase();
        const sName = (entry.scientific_name || '').toLowerCase();
        return dName.includes(this.searchTerm) || cName.includes(this.searchTerm) || sName.includes(this.searchTerm);
      }
      return true;
    });

    if (filtered.length === 0) {
      this.gridEl.innerHTML = `
        <div class="empty-state-card" style="grid-column: 1 / -1;">
          <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🍃</div>
          <h3>Tidak ada entri jurnal yang cocok</h3>
          <p>Coba kata kunci pencarian lain atau pilih filter yang berbeda.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(entry => {
      const isDiscovered = !!discovered[entry.class_name.toLowerCase()];
      const discoveryInfo = discovered[entry.class_name.toLowerCase()];
      const card = document.createElement('div');
      card.className = `journal-collectible-card ${isDiscovered ? 'is-unlocked' : 'is-locked'}`;
      card.tabIndex = 0;

      const emoji = entry.icon_emoji || (entry.is_animal ? '🐾' : '📦');

      card.innerHTML = `
        <div class="journal-card-badge-wrap">
          <div class="journal-card-icon ${isDiscovered ? 'unlocked-icon' : 'locked-icon'}">
            ${isDiscovered ? emoji : '🔒'}
          </div>
          ${isDiscovered ? '<span class="journal-check-pill">✓</span>' : ''}
        </div>
        <div class="journal-card-info">
          <h4 class="journal-card-title">${isDiscovered ? entry.display_name : '??? (Terkunci)'}</h4>
          <div class="journal-card-sub">
            ${isDiscovered 
              ? (entry.scientific_name || 'Satwa Liar') 
              : 'Temukan satwa ini dengan kamera'}
          </div>
          <div class="journal-card-status">
            ${isDiscovered 
              ? `<span class="chip-tag chip-easy">Ditemukan ${discoveryInfo.count}x</span>` 
              : `<span class="chip-tag chip-muted">Belum Teramati</span>`}
          </div>
        </div>
      `;

      card.addEventListener('click', () => {
        this.openEntryDetails(entry.class_name);
      });

      this.gridEl.appendChild(card);
    });
  }

  openEntryDetails(className) {
    const key = className.toLowerCase().trim();
    const entry = this.allEntries.find(e => e.class_name.toLowerCase() === key);
    if (!entry) return;

    this.currentEntry = entry;
    const discovered = storage.getDiscoveredClasses();
    const isDiscovered = !!discovered[key];
    const discoveryInfo = discovered[key];

    // Populate Screen 9 fields
    const emojiEl = document.getElementById('journal-detail-emoji');
    const titleEl = document.getElementById('journal-detail-title');
    const sciEl = document.getElementById('journal-detail-scientific');
    const badgeEl = document.getElementById('journal-detail-status-pill');
    const habitatEl = document.getElementById('journal-detail-habitat');
    const dietEl = document.getElementById('journal-detail-diet');
    const behaviorEl = document.getElementById('journal-detail-behavior');
    const iucnEl = document.getElementById('journal-detail-iucn');
    const factsListEl = document.getElementById('journal-detail-facts-list');
    const descEl = document.getElementById('journal-detail-description');

    if (emojiEl) emojiEl.textContent = entry.icon_emoji || (entry.is_animal ? '🐾' : '🔍');
    if (titleEl) titleEl.textContent = entry.display_name;
    if (sciEl) sciEl.textContent = entry.scientific_name || (entry.is_animal ? 'Fauna' : 'Objek COCO');

    if (badgeEl) {
      if (isDiscovered) {
        badgeEl.className = 'status-tag status-tag-unlocked';
        badgeEl.textContent = `✅ Telah Ditemukan (${discoveryInfo.count}x)`;
      } else {
        badgeEl.className = 'status-tag status-tag-locked';
        badgeEl.textContent = '🔒 Belum Ditemukan';
      }
    }

    if (descEl) descEl.textContent = entry.short_description || entry.description || 'Spesies fauna yang dapat diidentifikasi oleh model kecerdasan buatan.';
    if (habitatEl) habitatEl.textContent = entry.habitat || 'Lingkungan alami dan kawasan hidup satwa.';
    if (dietEl) dietEl.textContent = entry.diet || 'Bervariasi sesuai makanan alami spesies.';
    if (behaviorEl) behaviorEl.textContent = entry.behavior || 'Perilaku satwa dalam berinteraksi dengan lingkungan.';
    if (iucnEl) iucnEl.textContent = entry.iucn_status || 'Data Deficient (DD)';

    if (factsListEl) {
      factsListEl.innerHTML = '';
      const facts = entry.educational_facts || [
        'Satwa ini memiliki adaptasi unik untuk bertahan hidup di habitat aslinya.',
        'Kamera AI YOLO11n dapat mengenali ciri morfologi khas spesies ini secara otomatis.'
      ];
      facts.forEach(fact => {
        const item = document.createElement('li');
        item.className = 'fact-item-card';
        item.innerHTML = `<span class="fact-star">⭐</span> <span>${fact}</span>`;
        factsListEl.appendChild(item);
      });
    }

    if (window.appInstance) {
      window.appInstance.switchScreen('screen-journal-details');
    }
  }
}

export const encyclopediaController = new EncyclopediaController();
