/**
 * Audio Manager Module
 * Handles sound effects using Web Audio API
 *
 * @module audio-manager
 */

/**
 * Sound effect definitions
 * Each sound has a frequency/duration pattern for synthesized audio
 */
const SOUND_PATTERNS = {
    correct: {
        type: 'success',
        frequencies: [523.25, 659.25, 783.99], // C5, E5, G5 (major chord arpeggio)
        durations: [0.1, 0.1, 0.2]
    },
    wrong: {
        type: 'error',
        frequencies: [200, 150], // Low descending tones
        durations: [0.15, 0.2]
    },
    tagged: {
        type: 'lose',
        frequencies: [440, 349.23, 261.63], // A4, F4, C4 (descending)
        durations: [0.2, 0.2, 0.4]
    },
    escape: {
        type: 'win',
        frequencies: [523.25, 659.25, 783.99, 1046.50], // C5-E5-G5-C6 fanfare
        durations: [0.15, 0.15, 0.15, 0.4]
    },
    click: {
        type: 'ui',
        frequencies: [800],
        durations: [0.05]
    },
    tick: {
        type: 'timer',
        frequencies: [600],
        durations: [0.03]
    }
};

/**
 * Initialize audio manager
 * @returns {AudioManager}
 */
export function initAudio() {
    return new AudioManager();
}

/**
 * Audio Manager class
 * Uses Web Audio API for sound synthesis
 */
class AudioManager {
    constructor() {
        this.context = null;
        this.isUnlocked = false;
        this.isMuted = false;
        this.volume = 0.5;
        this.gainNode = null;
    }

    /**
     * Unlock audio context (must be called after user interaction)
     * @returns {Promise<void>}
     */
    async unlock() {
        if (this.isUnlocked) return;

        try {
            // Create audio context
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.context = new AudioContext();

            // Create master gain node for volume control
            this.gainNode = this.context.createGain();
            this.gainNode.gain.value = this.volume;
            this.gainNode.connect(this.context.destination);

            // Resume context (required for Chrome autoplay policy)
            if (this.context.state === 'suspended') {
                await this.context.resume();
            }

            this.isUnlocked = true;
            console.log('Audio unlocked successfully');
        } catch (e) {
            console.warn('Failed to unlock audio:', e.message);
            // Game continues without sound
        }
    }

    /**
     * Play a sound effect
     * @param {string} soundName - Name of sound to play
     */
    play(soundName) {
        if (!this.isUnlocked || this.isMuted || !this.context) {
            return;
        }

        const pattern = SOUND_PATTERNS[soundName];
        if (!pattern) {
            console.warn(`Unknown sound: ${soundName}`);
            return;
        }

        try {
            this._playSynthesizedSound(pattern);
        } catch (e) {
            console.warn(`Failed to play sound ${soundName}:`, e.message);
        }
    }

    /**
     * Play synthesized sound from pattern
     * @private
     * @param {SoundPattern} pattern
     */
    _playSynthesizedSound(pattern) {
        const now = this.context.currentTime;
        let timeOffset = 0;

        pattern.frequencies.forEach((freq, index) => {
            const duration = pattern.durations[index];

            // Create oscillator
            const oscillator = this.context.createOscillator();
            const gainEnvelope = this.context.createGain();

            // Set waveform based on sound type
            oscillator.type = this._getWaveformForType(pattern.type);
            oscillator.frequency.value = freq;

            // Create envelope (attack, sustain, release)
            const startTime = now + timeOffset;
            const attackTime = 0.01;
            const releaseTime = duration * 0.3;

            gainEnvelope.gain.setValueAtTime(0, startTime);
            gainEnvelope.gain.linearRampToValueAtTime(
                this.volume,
                startTime + attackTime
            );
            gainEnvelope.gain.setValueAtTime(
                this.volume,
                startTime + duration - releaseTime
            );
            gainEnvelope.gain.linearRampToValueAtTime(
                0,
                startTime + duration
            );

            // Connect and schedule
            oscillator.connect(gainEnvelope);
            gainEnvelope.connect(this.gainNode);

            oscillator.start(startTime);
            oscillator.stop(startTime + duration);

            timeOffset += duration;
        });
    }

    /**
     * Get waveform type for sound category
     * @private
     * @param {string} type
     * @returns {OscillatorType}
     */
    _getWaveformForType(type) {
        switch (type) {
            case 'success':
            case 'win':
                return 'sine';
            case 'error':
            case 'lose':
                return 'sawtooth';
            case 'ui':
            case 'timer':
                return 'square';
            default:
                return 'sine';
        }
    }

    /**
     * Set volume level
     * @param {number} level - Volume from 0 to 1
     */
    setVolume(level) {
        this.volume = Math.max(0, Math.min(1, level));

        if (this.gainNode) {
            this.gainNode.gain.value = this.volume;
        }
    }

    /**
     * Mute all sounds
     */
    mute() {
        this.isMuted = true;
        if (this.gainNode) {
            this.gainNode.gain.value = 0;
        }
    }

    /**
     * Unmute sounds
     */
    unmute() {
        this.isMuted = false;
        if (this.gainNode) {
            this.gainNode.gain.value = this.volume;
        }
    }

    /**
     * Toggle mute state
     * @returns {boolean} - New mute state
     */
    toggleMute() {
        if (this.isMuted) {
            this.unmute();
        } else {
            this.mute();
        }
        return this.isMuted;
    }

    /**
     * Check if audio is muted
     * @returns {boolean}
     */
    isMutedState() {
        return this.isMuted;
    }
}

/**
 * @typedef {Object} SoundPattern
 * @property {string} type - Category of sound
 * @property {number[]} frequencies - Array of frequencies to play
 * @property {number[]} durations - Duration for each frequency
 */
