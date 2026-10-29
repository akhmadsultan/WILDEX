/**
 * Wildlife and Object Encyclopedia Controller.
 */
import { api } from './api.js';
import { ui } from './ui.js';

class EncyclopediaController {
  constructor() {
    this.animals = [];
    this.objects = [];
    this.allEntries = [];
    this.searchTerm = '';
    this.selectedCategory = 'all';

    this.gridEl = null;
    this.searchInputEl = null;
    this.categoryPills = null;
  }

  async init() {
    this.gridEl = document.getElementById('encyclopedia-grid');
    this.searchInputEl = document.getElementById('encyclopedia-search');
    this.categoryPills = document.querySelectorAll('.encyclopedia-filter-pill');

    // Load data from API
    await this.loadData();

    // Search input listener
    if (this.searchInputEl) {
      this.searchInputEl.addEventListener('input', (e) => {
        this.searchTerm = e.target.value.toLowerCase().trim();
        this.renderGrid();
      });
    }

    // Filter pills listener
    if (this.categoryPills) {
      this.categoryPills.forEach(pill => {
        pill.addEventListener('click', (e) => {
          this.categoryPills.forEach(p => p.classList.remove('active'));
          e.target.classList.add('active');
          this.selectedCategory = e.target.dataset.category || 'all';
          this.renderGrid();
        });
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

      // Combine entries
      this.allEntries = [
        ...this.animals.map(a => ({ ...a, is_animal: true })),
        ...this.objects.map(o => ({ ...o, is_animal: false }))
      ];

      this.renderGrid();
    } catch (err) {
      console.error('Failed to load encyclopedia data:', err);
    }
  }

  renderGrid() {
    if (!this.gridEl) return;
    this.gridEl.innerHTML = '';

    const filtered = this.allEntries.filter(entry => {
      // Category filter
      if (this.selectedCategory === 'animal' && !entry.is_animal) return false;
      if (this.selectedCategory === 'everyday' && entry.is_animal) return false;
      if (this.selectedCategory !== 'all' && this.selectedCategory !== 'animal' && this.selectedCategory !== 'everyday') {
        if (entry.category !== this.selectedCategory) return false;
      }

      // Search term filter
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
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem; color: var(--color-text-muted);">
          <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🍃</div>
          <h3>Tidak ada entri ensiklopedia yang cocok</h3>
          <p>Coba kata kunci pencarian lain atau pilih kategori berbeda.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(entry => {
      const card = document.createElement('div');
      card.className = 'encyclopedia-card';

      if (entry.is_animal) {
        card.innerHTML = `
          <div style="display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 0.75rem;">
            <div style="font-size: 2.2rem; line-height: 1;">${entry.icon_emoji || '🐾'}</div>
            <span class="badge badge-animal">Satwa Liar</span>
          </div>
          <h3 style="margin-bottom: 2px;">${entry.display_name}</h3>
          <div style="font-size: 0.85rem; font-style: italic; color: var(--color-emerald-400); margin-bottom: 0.5rem;">
            ${entry.scientific_name}
          </div>
          <p style="font-size: 0.85rem; color: var(--color-text-sub); line-height: 1.5; margin-bottom: 1rem; flex: 1;">
            ${entry.short_description}
          </p>
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.8rem; border-top: 1px solid var(--color-border-subtle); padding-top: 0.75rem; margin-top: auto;">
            <span style="color: var(--color-text-muted);">IUCN: ${entry.iucn_status.split('/')[0]}</span>
            <span style="color: var(--color-emerald-400); font-weight: 600;">Lihat Detail &rarr;</span>
          </div>
        `;
      } else {
        card.innerHTML = `
          <div style="display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 0.75rem;">
            <div style="font-size: 1.8rem; line-height: 1;">📦</div>
            <span class="badge badge-object">${entry.category}</span>
          </div>
          <h3 style="margin-bottom: 4px;">${entry.display_name}</h3>
          <div style="font-size: 0.8rem; color: var(--color-text-muted); font-family: var(--font-family-mono); margin-bottom: 0.5rem;">
            ${entry.class_name}
          </div>
          <p style="font-size: 0.85rem; color: var(--color-text-sub); line-height: 1.5; margin-bottom: 1rem; flex: 1;">
            ${entry.description}
          </p>
          <div style="display: flex; align-items: center; justify-content: flex-end; font-size: 0.8rem; border-top: 1px solid var(--color-border-subtle); padding-top: 0.75rem; margin-top: auto;">
            <span style="color: var(--color-sky-400); font-weight: 600;">Lihat Detail &rarr;</span>
          </div>
        `;
      }

      card.addEventListener('click', () => {
        this.openEntryDetail(entry);
      });

      this.gridEl.appendChild(card);
    });
  }

  openEntryDetail(entry) {
    const modal = document.getElementById('education-modal');
    const title = document.getElementById('edu-modal-title');
    const body = document.getElementById('edu-modal-body');

    if (!modal || !body) return;

    title.textContent = entry.display_name;

    let html = '';
    if (entry.is_animal) {
      html = `
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem;">
          <div style="font-size: 3rem; background: rgba(16, 185, 129, 0.15); width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center;">
            ${entry.icon_emoji || '🐾'}
          </div>
          <div>
            <h3 style="margin-bottom: 2px;">${entry.display_name}</h3>
            <p style="font-style: italic; color: var(--color-emerald-400);">${entry.scientific_name}</p>
            <span class="badge badge-animal" style="margin-top: 4px;">Status Konservasi: ${entry.iucn_status}</span>
          </div>
        </div>
        <p style="margin-bottom: 1rem; line-height: 1.6;">${entry.short_description}</p>
        <div style="background: var(--color-bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--color-border-subtle); margin-bottom: 1rem;">
          <div style="margin-bottom: 0.5rem;"><strong>🌍 Habitat Alami:</strong> <span style="color: var(--color-text-sub);">${entry.habitat}</span></div>
          <div style="margin-bottom: 0.5rem;"><strong>🥗 Pola Makan (Diet):</strong> <span style="color: var(--color-text-sub);">${entry.diet}</span></div>
          <div><strong>🐾 Perilaku Alami:</strong> <span style="color: var(--color-text-sub);">${entry.behavior || '-'}</span></div>
        </div>
        <h4 style="margin-bottom: 0.5rem; color: var(--color-emerald-400);">Fakta Edukasi Ilmiah:</h4>
        <ul style="padding-left: 1.25rem; color: var(--color-text-sub); margin-bottom: 1rem;">
          ${(entry.educational_facts || []).map(f => `<li style="margin-bottom: 0.4rem; line-height: 1.5;">${f}</li>`).join('')}
        </ul>
        <div style="font-size: 0.8rem; color: var(--color-text-muted); border-top: 1px solid var(--color-border-subtle); padding-top: 0.75rem;">
          Referensi Data: ${entry.references}
        </div>
      `;
    } else {
      html = `
        <div style="margin-bottom: 1.25rem;">
          <span class="badge badge-object" style="margin-bottom: 0.5rem;">Kategori: ${entry.category}</span>
          <h3>${entry.display_name}</h3>
          <p style="margin-top: 0.5rem; color: var(--color-text-sub); line-height: 1.6;">${entry.description}</p>
        </div>
        <div style="background: var(--color-bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--color-border-subtle); font-size: 0.85rem; color: var(--color-text-muted);">
          Objek terdaftar dalam taksonomi COCO YOLO11n dengan identifier: <code>${entry.class_name}</code> (ID: ${entry.class_id}).
        </div>
      `;
    }

    body.innerHTML = html;
    ui.openModal('education-modal');
  }
}

export const encyclopediaController = new EncyclopediaController();
