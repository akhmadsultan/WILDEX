/**
 * History and Analytics Controller.
 */
import { storage } from './storage.js';
import { ui } from './ui.js';

class HistoryController {
  constructor() {
    this.tableBodyEl = null;
    this.exportBtnEl = null;
    this.clearBtnEl = null;
  }

  init() {
    this.tableBodyEl = document.getElementById('history-table-body');
    this.exportBtnEl = document.getElementById('btn-export-history');
    this.clearBtnEl = document.getElementById('btn-clear-history');

    if (this.exportBtnEl) {
      this.exportBtnEl.addEventListener('click', () => this.exportHistoryJson());
    }

    if (this.clearBtnEl) {
      this.clearBtnEl.addEventListener('click', () => {
        ui.showConfirm(
          'Hapus Riwayat Sesi?',
          'Apakah kamu yakin ingin mengosongkan seluruh riwayat ekspedisi lokal? Tindakan ini tidak dapat dibatalkan.',
          () => {
            storage.data.sessions = [];
            storage.save();
            this.renderHistory();
            ui.showToast('Riwayat sesi berhasil dikosongkan.', 'info');
          }
        );
      });
    }

    this.renderHistory();
  }

  renderHistory() {
    if (!this.tableBodyEl) return;
    const sessions = storage.getSessions();

    if (sessions.length === 0) {
      this.tableBodyEl.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 2.5rem; color: var(--color-text-muted);">
            Belum ada riwayat sesi ekspedisi. Buka menu Eksplorasi untuk memulai pemindaian kamera!
          </td>
        </tr>
      `;
      return;
    }

    this.tableBodyEl.innerHTML = '';
    sessions.forEach(sess => {
      const row = document.createElement('tr');
      const dateStr = new Date(sess.timestamp || Date.now()).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });

      row.innerHTML = `
        <td style="padding: 1rem; border-bottom: 1px solid var(--color-border-subtle); font-size: 0.85rem;">
          ${dateStr}
        </td>
        <td style="padding: 1rem; border-bottom: 1px solid var(--color-border-subtle);">
          ${sess.duration_seconds || 0} detik
        </td>
        <td style="padding: 1rem; border-bottom: 1px solid var(--color-border-subtle);">
          ${sess.total_frames || 0}
        </td>
        <td style="padding: 1rem; border-bottom: 1px solid var(--color-border-subtle); font-weight: 600; color: var(--color-emerald-400);">
          ${sess.total_detections || 0}
        </td>
        <td style="padding: 1rem; border-bottom: 1px solid var(--color-border-subtle);">
          <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
            ${(sess.unique_classes || []).map(c => `
              <span class="badge ${sess.animal_classes && sess.animal_classes.includes(c) ? 'badge-animal' : 'badge-object'}">
                ${c}
              </span>
            `).join('') || '<span style="color: var(--color-text-muted);">-</span>'}
          </div>
        </td>
        <td style="padding: 1rem; border-bottom: 1px solid var(--color-border-subtle); font-family: var(--font-family-mono); font-size: 0.8rem; color: var(--color-text-muted);">
          ${sess.avg_latency_ms || 0} ms
        </td>
      `;

      this.tableBodyEl.appendChild(row);
    });
  }

  exportHistoryJson() {
    const sessions = storage.getSessions();
    if (sessions.length === 0) {
      ui.showToast('Tidak ada data riwayat untuk diekspor.', 'warning');
      return;
    }

    const exportData = {
      app: 'AI Wildlife Explorer',
      exported_at: new Date().toISOString(),
      total_sessions: sessions.length,
      sessions: sessions
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-wildlife-explorer-sessions-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    ui.showToast('File riwayat berhasil diunduh.', 'success');
  }
}

export const historyController = new HistoryController();
