/**
 * NesaMate Portal Integration Controller (Pos 3 — WILDEX).
 * Reads ?t=<token> on entry, verifies via WILDEX backend (/api/nesamate/verify),
 * pre-fills visitor display_name, immediately reports 'started', reports 'completed'
 * on mission/scan completion, and reveals "🌿 Kembali ke NesaMate" upon HTTP 200.
 */
import { api } from './api.js';
import { storage } from './storage.js';
import { ui } from './ui.js';

const SESSION_KEY = 'wildex_nesamate_session_v1';
const NESAMATE_RETURN_URL = 'https://nesamate.vercel.app/?screen=challenge';

class NesaMateController {
  constructor() {
    this.session = this._loadSession();
    this._sendingStarted = false;
    this._sendingCompleted = false;
  }

  _loadSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  _saveSession() {
    try {
      if (this.session) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.session));
      }
    } catch (_) {}
  }

  isActive() {
    return Boolean(this.session && this.session.visitor_id);
  }

  isCompletedSent() {
    return Boolean(this.session && this.session.completed_sent);
  }

  getDisplayName() {
    return this.session?.display_name || null;
  }

  syncReturnButtons() {
    const show = this.isActive() && this.isCompletedSent();
    document.querySelectorAll('.nesamate-return-btn').forEach(btn => {
      btn.href = NESAMATE_RETURN_URL;
      btn.style.display = show ? 'flex' : 'none';
    });
  }

  async init() {
    const params = new URLSearchParams(window.location.search);
    const token = (params.get('t') || '').trim();

    if (!token) {
      this.syncReturnButtons();
      return;
    }

    // Reuse active session for the same token in this tab
    if (this.session && this.session.token === token && this.session.visitor_id) {
      await this._applyVisitorProfile(this.session.display_name);
      if (!this.session.started_sent) {
        await this.notifyStarted('entry', { source: 'wildex' });
      }
      this.syncReturnButtons();
      return;
    }

    try {
      const res = await api.verifyNesaMateToken(token);
      if (res && res.valid && res.visitor_id) {
        const visitId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        this.session = {
          token,
          visitor_id: res.visitor_id,
          post_id: res.post_id || 3,
          display_name: res.display_name || 'Pengunjung NesaMate',
          email: res.email || null,
          visit_id: visitId,
          started_at_ms: Date.now(),
          started_sent: false,
          completed_sent: false,
        };
        this._saveSession();
        await this._applyVisitorProfile(this.session.display_name);
        await this.notifyStarted('entry', { source: 'wildex' });
        this.syncReturnButtons();
        ui.showToast(`Terhubung ke NesaMate • Hai, ${this.session.display_name}!`, 'success');
      } else {
        console.warn('NesaMate token invalid:', res?.message);
        this.syncReturnButtons();
      }
    } catch (err) {
      console.warn('NesaMate verification failed:', err);
      this.syncReturnButtons();
    }
  }

  async _applyVisitorProfile(displayName) {
    if (!displayName) return;
    const cleanName = String(displayName).trim().slice(0, 32);
    if (!cleanName) return;

    storage.setUsername(cleanName);
    const questNameInput = document.getElementById('input-quest-username');
    if (questNameInput) {
      questNameInput.value = cleanName;
      questNameInput.readOnly = true;
    }
    try {
      const profile = await api.getPlayerProfile(cleanName);
      if (profile && profile.player_id) {
        storage.setPlayerId(profile.player_id);
      }
    } catch (_) {}
  }

  async notifyStarted(mode = 'entry', extraPayload = {}) {
    if (!this.isActive() || this.session.started_sent || this._sendingStarted) return;

    this._sendingStarted = true;
    this.session.started_at_ms = this.session.started_at_ms || Date.now();
    this._saveSession();

    const tsSec = Math.floor(Date.now() / 1000);
    const eventId = `wildex-${this.session.visitor_id}-started-${tsSec}-${this.session.visit_id}`;
    try {
      const res = await api.sendNesaMateEvent({
        visitor_id: this.session.visitor_id,
        event_type: 'started',
        event_id: eventId,
        payload: { source: 'wildex', mode, ...extraPayload },
      });
      if (res && res.sent) {
        this.session.started_sent = true;
        this._saveSession();
      }
    } catch (err) {
      console.warn('NesaMate started event error:', err);
    } finally {
      this._sendingStarted = false;
    }
  }

  async notifyCompleted({ score = 100, duration_s = null, payload = {} } = {}) {
    if (!this.isActive()) return false;
    if (this.session.completed_sent) {
      this.syncReturnButtons();
      return true;
    }
    if (this._sendingCompleted) return false;

    this._sendingCompleted = true;
    const resolvedDuration =
      duration_s != null
        ? Math.max(1, Math.round(duration_s))
        : Math.max(1, Math.round((Date.now() - (this.session.started_at_ms || Date.now())) / 1000));

    const tsSec = Math.floor(Date.now() / 1000);
    const eventId = `wildex-${this.session.visitor_id}-completed-${tsSec}-${this.session.visit_id}`;
    try {
      const res = await api.sendNesaMateEvent({
        visitor_id: this.session.visitor_id,
        event_type: 'completed',
        event_id: eventId,
        score,
        duration_s: resolvedDuration,
        payload: { source: 'wildex', ...payload },
      });
      if (res && res.sent) {
        this.session.completed_sent = true;
        this._saveSession();
        this.syncReturnButtons();
        ui.showToast('Progres tercatat di NesaMate (Pos WILDEX)!', 'success');
        return true;
      }
    } catch (err) {
      console.warn('NesaMate completed event error:', err);
    } finally {
      this._sendingCompleted = false;
    }
    return false;
  }
}

export const nesamateController = new NesaMateController();
