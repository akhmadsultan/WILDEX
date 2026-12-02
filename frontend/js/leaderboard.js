/**
 * Leaderboard Controller - Manages Screen 7 (Papan Peringkat).
 * Fetches & renders fastest quest completions from the SQLite-backed backend leaderboard API.
 */
import { api } from './api.js?v=20261128';
import { storage } from './storage.js';

const AVATAR_EMOJI = {
  explorer_owl: '🦉',
  jungle_cat:   '🐱',
  wise_parrot:  '🦜',
  swift_hawk:   '🦅',
  clever_fox:   '🦊',
  brave_bear:   '🐻',
};

function getAvatarEmoji(avatar) {
  return AVATAR_EMOJI[avatar] || '🦉';
}

function formatTime(seconds) {
  const secs = Math.round(seconds);
  const mins = Math.floor(secs / 60);
  const rem  = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const PAGE_SIZE = 10;

class LeaderboardController {
  constructor() {
    this.fastestData = [];
    this.page = 0;
    this.hasNext = false;
    this._loaded = false;
  }

  async init() {
    // Leaderboard initialized
  }

  async loadAndRender(page = 0) {
    this._loaded = false;
    this.page = Math.max(0, page);
    const listEl = document.getElementById('leaderboard-list-container');

    if (listEl) {
      listEl.innerHTML = '<div class="lb-loading" style="color:var(--color-text-card);font-weight:700;padding:24px;">⏳ Memuat peringkat...</div>';
    }

    try {
      const offset = this.page * PAGE_SIZE;
      const rows = await api.getFastestLeaderboard(PAGE_SIZE + 1, offset);
      const list = rows || [];
      this.hasNext = list.length > PAGE_SIZE;
      this.fastestData = list.slice(0, PAGE_SIZE);
      this._loaded = true;
      this.render();
      if (listEl) listEl.scrollTop = 0;
    } catch (err) {
      console.error('Leaderboard load error:', err);
      if (listEl) {
        listEl.innerHTML = '<div class="lb-error" style="background:#FFF;border-radius:16px;padding:18px;color:#EC1C24;font-weight:700;">⚠️ Gagal memuat peringkat. Pastikan server berjalan.</div>';
      }
    }
  }

  render() {
    if (!this._loaded) return;
    this._renderFastest();
  }

  _renderFastest() {
    const data = this.fastestData;
    const listEl = document.getElementById('leaderboard-list-container');
    if (!listEl) return;

    if (!data || data.length === 0) {
      if (this.page > 0) {
        this.loadAndRender(this.page - 1);
        return;
      }
      listEl.innerHTML = `
        <div style="background:#FFF;border-radius:16px;padding:24px;width:300px;text-align:center;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
          <div style="font-size:2rem;margin-bottom:6px;">🏆</div>
          <strong style="color:var(--color-text-card);font-family:var(--font-display);">Belum ada rekor quest</strong>
          <div style="font-size:14px;color:var(--color-text);margin-top:4px;font-family:var(--font-body);">
            Selesaikan Wildlife Quest untuk masuk leaderboard!
          </div>
        </div>`;
      return;
    }

    const currentPlayerId = storage.getPlayerId();
    const baseOffset = this.page * PAGE_SIZE;

    const rowsHtml = data.map((entry, idx) => {
      const rank = entry.rank || (baseOffset + idx + 1);
      const isMe = entry.player_id === currentPlayerId;
      const statValue = formatTime(entry.completion_time_seconds);
      const foundCount = entry.completed_count ?? entry.total_animals ?? 8;
      const totalAnimals = entry.total_animals ?? 8;
      const topClass = rank === 1 ? 'top1' : (rank === 2 ? 'top2' : (rank === 3 ? 'top3' : ''));

      return `
        <div class="lb-row-figma" style="${isMe ? 'border: 2px solid var(--color-quest);' : ''}">
          <div class="lb-left">
            <div class="lb-rank-circle ${topClass}">${rank}</div>
            <div class="lb-player-name">${this._escapeHtml(entry.username)}${isMe ? ' (Kamu)' : ''}</div>
          </div>
          <div class="lb-player-time">${foundCount}/${totalAnimals} • ${statValue}</div>
        </div>`;
    }).join('');

    const paginationHtml = (this.page > 0 || this.hasNext) ? `
      <div class="lb-pagination-figma">
        <button type="button" class="lb-page-btn" id="btn-lb-prev" ${this.page === 0 ? 'disabled' : ''}>◀ Prev</button>
        <span class="lb-page-indicator">Hal ${this.page + 1}</span>
        <button type="button" class="lb-page-btn" id="btn-lb-next" ${!this.hasNext ? 'disabled' : ''}>Next ▶</button>
      </div>` : '';

    listEl.innerHTML = rowsHtml + paginationHtml;

    const prevBtn = document.getElementById('btn-lb-prev');
    const nextBtn = document.getElementById('btn-lb-next');
    if (prevBtn) prevBtn.addEventListener('click', () => this.loadAndRender(this.page - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => this.loadAndRender(this.page + 1));
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

export const leaderboardController = new LeaderboardController();
