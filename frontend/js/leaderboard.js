/**
 * Leaderboard Controller - Manages Screen 7 (Papan Peringkat).
 * Fetches & renders fastest quest completions from the SQLite-backed backend leaderboard API.
 */
import { api } from './api.js';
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

class LeaderboardController {
  constructor() {
    this.fastestData = [];
    this._loaded = false;
  }

  async init() {
    // Leaderboard initialized
  }

  async loadAndRender() {
    this._loaded = false;
    const podiumEl = document.getElementById('leaderboard-podium-container');
    const listEl   = document.getElementById('leaderboard-list-container');

    if (podiumEl) podiumEl.innerHTML = '<div class="lb-loading">⏳ Memuat peringkat...</div>';
    if (listEl)   listEl.innerHTML   = '';

    try {
      const fastest = await api.getFastestLeaderboard();
      this.fastestData = fastest || [];
      this._loaded = true;
      this.render();
    } catch (err) {
      console.error('Leaderboard load error:', err);
      if (podiumEl) podiumEl.innerHTML = '<div class="lb-error">⚠️ Gagal memuat peringkat. Pastikan server berjalan.</div>';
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

    listEl.innerHTML = data.slice(0, 8).map((entry, idx) => {
      const rank = idx + 1;
      const isMe = entry.player_id === currentPlayerId;
      const statValue = formatTime(entry.completion_time_seconds);
      const topClass = rank === 1 ? 'top1' : (rank === 2 ? 'top2' : (rank === 3 ? 'top3' : ''));

      return `
        <div class="lb-row-figma" style="${isMe ? 'border: 2px solid var(--color-quest);' : ''}">
          <div class="lb-left">
            <div class="lb-rank-circle ${topClass}">${rank}</div>
            <div class="lb-player-name">${this._escapeHtml(entry.username)}${isMe ? ' (Kamu)' : ''}</div>
          </div>
          <div class="lb-player-time">${statValue}</div>
        </div>`;
    }).join('');
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

export const leaderboardController = new LeaderboardController();
