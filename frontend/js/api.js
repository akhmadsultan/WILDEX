/**
 * API Client for AI Wildlife Explorer backend.
 */
class ApiClient {
  constructor(baseUrl = '') {
    // If not running directly on backend port 8000 (e.g. running via VS Code Live Server on 5500),
    // point to the FastAPI backend at http://localhost:8000
    if (!baseUrl && typeof window !== 'undefined' && window.location) {
      if (window.location.port && window.location.port !== '8000') {
        this.baseUrl = `${window.location.protocol}//${window.location.hostname}:8000`;
      } else {
        this.baseUrl = '';
      }
    } else {
      this.baseUrl = baseUrl;
    }
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        let errMessage = `HTTP Error ${response.status}`;
        try {
          const errData = await response.json();
          if (errData.message) errMessage = errData.message;
        } catch (_) {}
        throw new Error(errMessage);
      }
      return await response.json();
    } catch (err) {
      console.error(`API request error on [${endpoint}]:`, err);
      throw err;
    }
  }

  async getHealth() {
    return this.request('/api/health');
  }

  async getSystemInfo() {
    return this.request('/api/system/info');
  }

  async getClasses() {
    return this.request('/api/classes');
  }

  async getAnimals() {
    return this.request('/api/animals');
  }

  async getObjects() {
    return this.request('/api/objects');
  }

  async getEducation(className) {
    return this.request(`/api/education/${encodeURIComponent(className)}`);
  }

  async getQuests() {
    return this.request('/api/quests');
  }

  async getQuest(questId) {
    return this.request(`/api/quests/${encodeURIComponent(questId)}`);
  }

  async checkQuest(questId, detectedClasses, confidences = {}) {
    return this.request('/api/quests/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quest_id: questId,
        detected_classes: detectedClasses,
        confidences: confidences
      })
    });
  }

  async completeQuest(questId, completionToken) {
    return this.request(`/api/quests/${encodeURIComponent(questId)}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quest_id: questId,
        completion_token: completionToken
      })
    });
  }

  async startSession(mode = 'explore') {
    return this.request('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode })
    });
  }

  async submitSessionSummary(sessionId, summary) {
    return this.request(`/api/sessions/${encodeURIComponent(sessionId)}/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(summary)
    });
  }

  async getAnalyticsSummary() {
    return this.request('/api/analytics/summary');
  }

  async getAchievements() {
    return this.request('/api/achievements');
  }

  async detectFrame(blob, confThreshold = null, mode = 'explore', target = null) {
    const formData = new FormData();
    formData.append('file', blob, 'frame.jpg');

    const params = new URLSearchParams();
    if (confThreshold !== null && confThreshold !== undefined) {
      params.append('conf', confThreshold);
    }
    if (mode) {
      params.append('mode', mode);
    }
    // In Quest mode, pass the active target so backend narrows YOLO-World
    // prompts to that animal only and relabels raw classes to it.
    if (mode === 'quest' && target) {
      params.append('target', target);
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/detect${query}`, {
      method: 'POST',
      body: formData
    });
  }

  // --- 10-Animal Quest Adventure API ---

  async getQuestAdventureTargets() {
    return this.request('/api/quest-adventure/targets');
  }

  async startQuestAdventure(username = 'Petualang Rimba', avatar = 'explorer_owl', playerId = null) {
    return this.request('/api/quest-adventure/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, avatar, player_id: playerId })
    });
  }

  async validateQuestTarget(sessionId, playerId, animalId, detectedClasses, confidences = null) {
    return this.request('/api/quest-adventure/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        player_id: playerId,
        animal_id: animalId,
        detected_classes: detectedClasses,
        confidences: confidences
      })
    });
  }

  async changeQuestTarget(sessionId, playerId) {
    return this.request('/api/quest-adventure/change-target', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        player_id: playerId
      })
    });
  }

  async completeQuestAdventure(sessionId, playerId) {
    return this.request('/api/quest-adventure/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: sessionId,
        player_id: playerId
      })
    });
  }

  // --- Leaderboard API ---

  async getFastestLeaderboard(limit = 10, offset = 0) {
    return this.request(`/api/leaderboard/fastest?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`);
  }

  async getXPLeaderboard(limit = 10, offset = 0) {
    return this.request(`/api/leaderboard/xp?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`);
  }

  // --- Players & Journal API ---

  async getPlayerProfile(username, avatar = 'explorer_owl') {
    return this.request('/api/players/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, avatar })
    });
  }

  async getPlayerJournal(playerId) {
    return this.request(`/api/players/${encodeURIComponent(playerId)}/journal`);
  }

  async recordExploreDiscovery(playerId, animalId, confidence = 0.6) {
    return this.request('/api/players/explore-discovery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player_id: playerId,
        animal_id: animalId,
        confidence: confidence
      })
    });
  }

  // --- NesaMate Portal Integration API ---

  async verifyNesaMateToken(token) {
    return this.request('/api/nesamate/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    });
  }

  async sendNesaMateEvent({ visitor_id, event_type, event_id = null, score = null, duration_s = null, payload = null }) {
    return this.request('/api/nesamate/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitor_id,
        event_type,
        event_id,
        score,
        duration_s,
        payload
      })
    });
  }
}

export const api = new ApiClient();

