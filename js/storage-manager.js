/**
 * Storage Manager Module
 * Handles localStorage persistence for high scores and settings
 *
 * @module storage-manager
 */

// Storage keys
const STORAGE_KEYS = {
    HIGH_SCORES: 'gorillaTagMath_highScores',
    SETTINGS: 'gorillaTagMath_settings'
};

// Maximum number of high scores to store
const MAX_HIGH_SCORES = 10;

// Default settings
const DEFAULT_SETTINGS = {
    difficulty: 'easy',
    soundOn: true,
    playerName: ''
};

/**
 * Initialize storage manager
 * @returns {StorageManager}
 */
export function initStorage() {
    return new StorageManager();
}

/**
 * Storage Manager class
 * Wraps localStorage with type-safe methods
 */
class StorageManager {
    constructor() {
        this.isAvailable = this._checkAvailability();
    }

    /**
     * Check if localStorage is available
     * @private
     * @returns {boolean}
     */
    _checkAvailability() {
        try {
            const testKey = '__storage_test__';
            localStorage.setItem(testKey, testKey);
            localStorage.removeItem(testKey);
            return true;
        } catch (e) {
            console.warn('localStorage not available:', e.message);
            return false;
        }
    }

    /**
     * Save high score
     * @param {number} score - The score achieved
     * @param {string} name - Player name
     * @param {string} difficulty - Difficulty level
     * @returns {boolean} - Whether this is a new high score (top 10)
     */
    saveHighScore(score, name, difficulty) {
        if (!this.isAvailable) return false;

        const scores = this.getHighScores();
        const newEntry = {
            name: name || 'Anonymous',
            score: score,
            difficulty: difficulty,
            date: new Date().toISOString()
        };

        scores.push(newEntry);

        // Sort by score descending
        scores.sort((a, b) => b.score - a.score);

        // Keep only top scores
        const trimmedScores = scores.slice(0, MAX_HIGH_SCORES);

        try {
            localStorage.setItem(
                STORAGE_KEYS.HIGH_SCORES,
                JSON.stringify(trimmedScores)
            );

            // Return true if this score made it into the top 10
            return trimmedScores.some(s =>
                s.score === score &&
                s.name === newEntry.name &&
                s.date === newEntry.date
            );
        } catch (e) {
            console.error('Failed to save high score:', e.message);
            return false;
        }
    }

    /**
     * Get all high scores
     * @returns {Array<HighScore>}
     */
    getHighScores() {
        if (!this.isAvailable) return [];

        try {
            const data = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);
            if (!data) return [];

            const scores = JSON.parse(data);

            // Validate data structure
            if (!Array.isArray(scores)) {
                console.warn('Invalid high scores data, resetting');
                this._resetHighScores();
                return [];
            }

            return scores;
        } catch (e) {
            console.error('Failed to load high scores:', e.message);
            this._resetHighScores();
            return [];
        }
    }

    /**
     * Check if a score qualifies as a high score
     * @param {number} score - The score to check
     * @returns {boolean}
     */
    isHighScore(score) {
        const scores = this.getHighScores();

        if (scores.length < MAX_HIGH_SCORES) {
            return score > 0;
        }

        const lowestScore = scores[scores.length - 1].score;
        return score > lowestScore;
    }

    /**
     * Reset high scores
     * @private
     */
    _resetHighScores() {
        if (!this.isAvailable) return;

        try {
            localStorage.removeItem(STORAGE_KEYS.HIGH_SCORES);
        } catch (e) {
            console.error('Failed to reset high scores:', e.message);
        }
    }

    /**
     * Save game settings
     * @param {Settings} settings
     */
    saveSettings(settings) {
        if (!this.isAvailable) return;

        try {
            const current = this.getSettings();
            const merged = { ...current, ...settings };

            localStorage.setItem(
                STORAGE_KEYS.SETTINGS,
                JSON.stringify(merged)
            );
        } catch (e) {
            console.error('Failed to save settings:', e.message);
        }
    }

    /**
     * Get game settings
     * @returns {Settings}
     */
    getSettings() {
        if (!this.isAvailable) return { ...DEFAULT_SETTINGS };

        try {
            const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            if (!data) return { ...DEFAULT_SETTINGS };

            const settings = JSON.parse(data);

            // Merge with defaults to ensure all fields exist
            return { ...DEFAULT_SETTINGS, ...settings };
        } catch (e) {
            console.error('Failed to load settings:', e.message);
            return { ...DEFAULT_SETTINGS };
        }
    }

    /**
     * Clear all game data
     */
    clearAll() {
        if (!this.isAvailable) return;

        try {
            localStorage.removeItem(STORAGE_KEYS.HIGH_SCORES);
            localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        } catch (e) {
            console.error('Failed to clear storage:', e.message);
        }
    }
}

/**
 * @typedef {Object} HighScore
 * @property {string} name - Player name
 * @property {number} score - Score achieved
 * @property {string} difficulty - Difficulty level
 * @property {string} date - ISO date string
 */

/**
 * @typedef {Object} Settings
 * @property {string} difficulty - 'easy' | 'medium' | 'hard'
 * @property {boolean} soundOn - Sound enabled
 * @property {string} playerName - Saved player name
 */
