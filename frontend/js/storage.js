/**
 * Storage Service - Versioned LocalStorage persistence engine
 * with exploration metrics (Daily Streaks, Quests, Journal).
 */
const STORAGE_KEY = 'ai_wildlife_explorer_data_v2';
const LEGACY_STORAGE_KEY = 'ai_wildlife_explorer_data_v1';

const DEFAULT_DATA = {
  version: 2,
  points: 0,
  streak: 1,
  lastStreakDate: '', // YYYY-MM-DD
  dailyQuests: {
    exploreScanned: false,
    questCompleted: false,
    date: ''
  },
  completedQuests: {}, // quest_id -> { completedAt, token }
  discoveredClasses: {}, // class_name -> { firstSeen, count, category }
  sessions: [], // list of session summaries
  unlockedAchievements: {}, // achievement_id -> timestamp
  player: {
    playerId: null,
    username: 'Petualang Rimba',
    avatar: '🦉'
  },
  preferences: {
    confidenceThreshold: 0.35,
    captureIntervalMs: 60,
    soundEnabled: true,
    confettiEnabled: true,
    mirrored: false,
    selectedCameraId: null
  }
};

class StorageService {
  constructor() {
    this.data = this.load();
    this.checkAndUpdateDailyStreak();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const prefs = { ...DEFAULT_DATA.preferences, ...(parsed.preferences || {}) };
        // Migrate legacy 250ms interval to 60ms for smooth real-time detection
        if (prefs.captureIntervalMs >= 200) {
          prefs.captureIntervalMs = 60;
        }
        return { ...DEFAULT_DATA, ...parsed, preferences: prefs };
      }

      // Check legacy v1 key migration
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        const migrated = {
          ...DEFAULT_DATA,
          ...legacyParsed,
          version: 2,
          preferences: { ...DEFAULT_DATA.preferences, ...(legacyParsed.preferences || {}) }
        };
        this.data = migrated;
        this.save();
        return migrated;
      }

      return JSON.parse(JSON.stringify(DEFAULT_DATA));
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

  getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  checkAndUpdateDailyStreak() {
    const today = this.getTodayDateString();
    const lastDate = this.data.lastStreakDate;

    if (!lastDate) {
      this.data.lastStreakDate = today;
      this.data.streak = 1;
      this.resetDailyQuests(today);
      this.save();
      return;
    }

    if (lastDate === today) {
      // Same day, streak already preserved
      return;
    }

    // Check if yesterday
    const todayObj = new Date(today);
    const lastObj = new Date(lastDate);
    const diffDays = Math.round((todayObj - lastObj) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      // User continued streak
      this.data.streak = (this.data.streak || 0) + 1;
    } else if (diffDays > 1) {
      // Missed one or more days, reset streak to 1
      this.data.streak = 1;
    }

    this.data.lastStreakDate = today;
    this.resetDailyQuests(today);
    this.save();
  }

  resetDailyQuests(today) {
    this.data.dailyQuests = {
      exploreScanned: false,
      questCompleted: false,
      date: today
    };
  }

  getStreak() {
    return this.data.streak || 1;
  }

  getDailyProgress() {
    const today = this.getTodayDateString();
    if (!this.data.dailyQuests || this.data.dailyQuests.date !== today) {
      this.resetDailyQuests(today);
    }
    const dq = this.data.dailyQuests;
    let completed = 0;
    if (dq.exploreScanned) completed++;
    if (dq.questCompleted) completed++;
    return {
      completed,
      total: 2,
      percent: Math.round((completed / 2) * 100),
      exploreScanned: dq.exploreScanned,
      questCompleted: dq.questCompleted
    };
  }

  recordDailyActivity(type) {
    const today = this.getTodayDateString();
    if (!this.data.dailyQuests || this.data.dailyQuests.date !== today) {
      this.resetDailyQuests(today);
    }
    if (type === 'explore') {
      this.data.dailyQuests.exploreScanned = true;
    } else if (type === 'quest') {
      this.data.dailyQuests.questCompleted = true;
    }
    this.save();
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

  getLevelInfo() {
    return {
      level: 1,
      title: 'Penjelajah Rimba',
      percent: 100
    };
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
      this.recordDailyActivity('quest');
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
    this.recordDailyActivity('explore');
    this.save();
  }

  getDiscoveredClasses() {
    return this.data.discoveredClasses || {};
  }

  isDiscovered(className) {
    const key = className.toLowerCase().trim();
    return !!this.data.discoveredClasses[key];
  }

  recordSession(summary) {
    this.data.sessions.unshift({
      ...summary,
      timestamp: Date.now()
    });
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

  getPlayer() {
    if (!this.data.player) {
      this.data.player = { playerId: null, username: 'Petualang Rimba', avatar: '🦉' };
    }
    return this.data.player;
  }

  getPlayerId() {
    return this.getPlayer().playerId;
  }

  setPlayerId(id) {
    this.getPlayer().playerId = id;
    this.save();
  }

  getUsername() {
    return this.getPlayer().username || 'Petualang Rimba';
  }

  setUsername(name) {
    this.getPlayer().username = (name || '').trim() || 'Petualang Rimba';
    this.save();
  }

  getAvatar() {
    return this.getPlayer().avatar || '🦉';
  }

  setAvatar(avatar) {
    this.getPlayer().avatar = avatar || '🦉';
    this.save();
  }

  resetAllData() {
    this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
    this.data.lastStreakDate = this.getTodayDateString();
    this.save();
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (_) {}
  }
}

export const storage = new StorageService();
