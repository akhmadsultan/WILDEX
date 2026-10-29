/**
 * API Client for AI Wildlife Explorer backend.
 */
class ApiClient {
  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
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

  async detectFrame(blob, confThreshold = null) {
    const formData = new FormData();
    formData.append('file', blob, 'frame.jpg');

    let endpoint = '/api/detect';
    if (confThreshold !== null && confThreshold !== undefined) {
      endpoint += `?conf=${encodeURIComponent(confThreshold)}`;
    }

    return this.request(endpoint, {
      method: 'POST',
      body: formData
    });
  }
}

export const api = new ApiClient();
