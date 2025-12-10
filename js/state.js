/**
 * State Module
 * Single source of truth for all game data
 *
 * @module state
 */

import { generateProblem, getDifficultyConfig, mapOperationsToSymbols } from './math-engine.js';

/**
 * Game phases
 */
export const PHASES = {
    START: 'start',
    PLAYING: 'playing',
    PAUSED: 'paused',
    WON: 'won',
    LOST: 'lost'
};

/**
 * Action types
 */
export const ACTIONS = {
    START_GAME: 'START_GAME',
    SUBMIT_ANSWER: 'SUBMIT_ANSWER',
    TICK_TIMER: 'TICK_TIMER',
    PAUSE_GAME: 'PAUSE_GAME',
    RESUME_GAME: 'RESUME_GAME',
    UPDATE_SETTINGS: 'UPDATE_SETTINGS',
    RESET_GAME: 'RESET_GAME'
};

/**
 * Initial state
 */
const INITIAL_STATE = {
    phase: PHASES.START,
    difficulty: 'easy',
    operations: ['+'],  // Active operations
    score: 0,
    streak: 0,
    bestStreak: 0,
    problemsSolved: 0,
    currentProblem: null,
    playerPosition: 0,     // 0 = start, 100 = escaped
    chaserPosition: -30,   // Starts behind player
    timeRemaining: 15,
    playerName: '',
    lastAnswerCorrect: null,
    settings: {
        difficulty: 'easy',
        soundOn: true,
        playerName: ''
    }
};

/**
 * Game constants
 */
const GAME_CONSTANTS = {
    WIN_POSITION: 100,
    PLAYER_MOVE_CORRECT: 10,
    CHASER_MOVE_WRONG: 15,
    INITIAL_CHASER_POSITION: -30
};

/**
 * Create initial state
 * @returns {GameState}
 */
function createInitialState() {
    return JSON.parse(JSON.stringify(INITIAL_STATE));
}

/**
 * State Manager class
 * Implements a simple Redux-like pattern
 */
class StateManager {
    constructor() {
        this.state = createInitialState();
        this.listeners = new Set();
    }

    /**
     * Get current state (returns a copy to prevent mutation)
     * @returns {GameState}
     */
    getState() {
        return JSON.parse(JSON.stringify(this.state));
    }

    /**
     * Subscribe to state changes
     * @param {Function} listener - Callback when state changes
     * @returns {Function} - Unsubscribe function
     */
    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /**
     * Notify all listeners of state change
     * @private
     */
    _notify() {
        const state = this.getState();
        this.listeners.forEach(listener => listener(state));
    }

    /**
     * Dispatch an action to update state
     * @param {Action} action
     */
    dispatch(action) {
        const prevState = this.state;
        this.state = this._reduce(prevState, action);

        // Only notify if state actually changed
        if (prevState !== this.state) {
            this._notify();
        }
    }

    /**
     * Reducer function
     * @private
     * @param {GameState} state
     * @param {Action} action
     * @returns {GameState}
     */
    _reduce(state, action) {
        switch (action.type) {
            case ACTIONS.START_GAME:
                return this._handleStartGame(state, action.payload);

            case ACTIONS.SUBMIT_ANSWER:
                return this._handleSubmitAnswer(state, action.payload);

            case ACTIONS.TICK_TIMER:
                return this._handleTickTimer(state);

            case ACTIONS.PAUSE_GAME:
                return {
                    ...state,
                    phase: PHASES.PAUSED
                };

            case ACTIONS.RESUME_GAME:
                return {
                    ...state,
                    phase: PHASES.PLAYING
                };

            case ACTIONS.UPDATE_SETTINGS:
                return {
                    ...state,
                    settings: { ...state.settings, ...action.payload }
                };

            case ACTIONS.RESET_GAME:
                return createInitialState();

            default:
                return state;
        }
    }

    /**
     * Handle START_GAME action
     * @private
     */
    _handleStartGame(state, payload) {
        const { playerName, difficulty, operations } = payload;
        const config = getDifficultyConfig(difficulty);

        // Map operation names to symbols if needed
        const operatorSymbols = operations.length > 0
            ? mapOperationsToSymbols(operations)
            : config.operations;

        const firstProblem = generateProblem(difficulty, operatorSymbols);

        return {
            ...state,
            phase: PHASES.PLAYING,
            playerName: playerName || 'Player',
            difficulty,
            operations: operatorSymbols,
            score: 0,
            streak: 0,
            bestStreak: 0,
            problemsSolved: 0,
            playerPosition: 0,
            chaserPosition: GAME_CONSTANTS.INITIAL_CHASER_POSITION,
            timeRemaining: config.timeLimit,
            currentProblem: firstProblem,
            lastAnswerCorrect: null
        };
    }

    /**
     * Handle SUBMIT_ANSWER action
     * @private
     */
    _handleSubmitAnswer(state, payload) {
        if (state.phase !== PHASES.PLAYING || !state.currentProblem) {
            return state;
        }

        const { answer } = payload;
        const isCorrect = answer === state.currentProblem.answer;
        const config = getDifficultyConfig(state.difficulty);

        let newState = { ...state };

        if (isCorrect) {
            // Correct answer
            const newStreak = state.streak + 1;
            const basePoints = 10 * config.multiplier;
            const streakBonus = newStreak * 5;
            const timeBonus = Math.max(0, state.timeRemaining) * 2;
            const pointsEarned = basePoints + streakBonus + timeBonus;

            newState = {
                ...newState,
                score: state.score + pointsEarned,
                streak: newStreak,
                bestStreak: Math.max(state.bestStreak, newStreak),
                problemsSolved: state.problemsSolved + 1,
                playerPosition: Math.min(
                    GAME_CONSTANTS.WIN_POSITION,
                    state.playerPosition + GAME_CONSTANTS.PLAYER_MOVE_CORRECT
                ),
                lastAnswerCorrect: true
            };
        } else {
            // Wrong answer
            newState = {
                ...newState,
                streak: 0,
                chaserPosition: state.chaserPosition + GAME_CONSTANTS.CHASER_MOVE_WRONG,
                lastAnswerCorrect: false
            };
        }

        // Check win/lose conditions
        if (newState.playerPosition >= GAME_CONSTANTS.WIN_POSITION) {
            return {
                ...newState,
                phase: PHASES.WON,
                currentProblem: null
            };
        }

        if (newState.chaserPosition >= newState.playerPosition) {
            return {
                ...newState,
                phase: PHASES.LOST,
                currentProblem: null
            };
        }

        // Generate new problem
        const newProblem = generateProblem(state.difficulty, state.operations);

        return {
            ...newState,
            currentProblem: newProblem,
            timeRemaining: config.timeLimit
        };
    }

    /**
     * Handle TICK_TIMER action
     * @private
     */
    _handleTickTimer(state) {
        if (state.phase !== PHASES.PLAYING) {
            return state;
        }

        const newTime = state.timeRemaining - 1;

        if (newTime <= 0) {
            // Time expired - treat as wrong answer
            const newChaserPosition = state.chaserPosition + GAME_CONSTANTS.CHASER_MOVE_WRONG;

            // Check if caught
            if (newChaserPosition >= state.playerPosition) {
                return {
                    ...state,
                    phase: PHASES.LOST,
                    timeRemaining: 0,
                    chaserPosition: newChaserPosition,
                    streak: 0,
                    currentProblem: null,
                    lastAnswerCorrect: false
                };
            }

            // Generate new problem
            const config = getDifficultyConfig(state.difficulty);
            const newProblem = generateProblem(state.difficulty, state.operations);

            return {
                ...state,
                timeRemaining: config.timeLimit,
                chaserPosition: newChaserPosition,
                streak: 0,
                currentProblem: newProblem,
                lastAnswerCorrect: false
            };
        }

        return {
            ...state,
            timeRemaining: newTime
        };
    }
}

/**
 * Initialize state manager
 * @returns {StateManager}
 */
export function initState() {
    return new StateManager();
}

/**
 * @typedef {Object} GameState
 * @property {string} phase - Current game phase
 * @property {string} difficulty - Selected difficulty
 * @property {string[]} operations - Active operation symbols
 * @property {number} score - Current score
 * @property {number} streak - Current streak
 * @property {number} bestStreak - Best streak this game
 * @property {number} problemsSolved - Problems solved correctly
 * @property {Problem|null} currentProblem - Current problem
 * @property {number} playerPosition - Player position (0-100)
 * @property {number} chaserPosition - Chaser position
 * @property {number} timeRemaining - Seconds remaining
 * @property {string} playerName - Player's name
 * @property {boolean|null} lastAnswerCorrect - Result of last answer
 * @property {Settings} settings - Game settings
 */

/**
 * @typedef {Object} Action
 * @property {string} type - Action type
 * @property {Object} [payload] - Action data
 */
