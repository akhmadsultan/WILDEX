/**
 * Storage Service - Versioned LocalStorage persistence engine.
 */
const STORAGE_KEY = 'ai_wildlife_explorer_data_v1';

const DEFAULT_DATA = {
  version: 1,
  points: 0,
  completedQuests: {}, // quest_id -> { completedAt, token }
  discoveredClasses: {}, // class_name -> { firstSeen, count, category }
  sessions: [], // list of session summaries
  unlockedAchievements: {}, // achievement_id -> timestamp
  preferences: {
    confidenceThreshold: 0.35,
    captureIntervalMs: 250,
    soundEnabled: true,
    mirrored: false,
    selectedCameraId: null
  }
};

class StorageService {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_DATA));
      const parsed = JSON.parse(raw);
      if (parsed.version !== DEFAULT_DATA.version) {
        console.warn('Storage schema version mismatch. Migrating data.');
        return { ...DEFAULT_DATA, ...parsed, version: DEFAULT_DATA.version };
      }
      return { ...DEFAULT_DATA, ...parsed };
    } catch (err) {
      console.error('Failed to load localStorage data:', err);
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (err) {
      console.error('Failed to persist to localStorage:', err);
    }
  }

  getPoints() {
    return this.data.points || 0;
  }

  addPoints(amount) {
    if (typeof amount === 'number' && amount > 0) {
      this.data.points = (this.data.points || 0) + amount;
      this.save();
    }
    return this.data.points;
  }

  isQuestCompleted(questId) {
    return !!this.data.completedQuests[questId];
  }

  markQuestCompleted(questId, token) {
    if (!this.data.completedQuests[questId]) {
      this.data.completedQuests[questId] = {
        completedAt: Date.now(),
        token: token
      };
      this.save();
      return true;
    }
    return false;
  }

  recordDiscovery(className, category) {
    const key = className.toLowerCase().trim();
    if (!this.data.discoveredClasses[key]) {
      this.data.discoveredClasses[key] = {
        firstSeen: Date.now(),
        count: 1,
        category: category || 'other'
      };
    } else {
      this.data.discoveredClasses[key].count += 1;
    }
    this.save();
  }

  getDiscoveredClasses() {
    return this.data.discoveredClasses;
  }

  recordSession(summary) {
    this.data.sessions.unshift({
      ...summary,
      timestamp: Date.now()
    });
    // Limit to latest 50 sessions
    if (this.data.sessions.length > 50) {
      this.data.sessions = this.data.sessions.slice(0, 50);
    }
    this.save();
  }

  getSessions() {
    return this.data.sessions || [];
  }

  unlockAchievement(achievementId) {
    if (!this.data.unlockedAchievements[achievementId]) {
      this.data.unlockedAchievements[achievementId] = Date.now();
      this.save();
      return true;
    }
    return false;
  }

  getUnlockedAchievements() {
    return this.data.unlockedAchievements || {};
  }

  getPreference(key, defaultValue) {
    if (this.data.preferences && key in this.data.preferences) {
      return this.data.preferences[key];
    }
    return defaultValue;
  }

  setPreference(key, value) {
    if (!this.data.preferences) this.data.preferences = {};
    this.data.preferences[key] = value;
    this.save();
  }

  resetAllData() {
    this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
    this.save();
  }
}

export const storage = new StorageService();
