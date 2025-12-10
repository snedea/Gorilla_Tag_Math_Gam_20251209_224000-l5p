/**
 * UI Controller Module
 * Handles DOM updates, screen switching, and user input
 *
 * @module ui-controller
 */

import { PHASES, ACTIONS } from './state.js';

/**
 * DOM element IDs
 */
const ELEMENTS = {
    // Screens
    menuScreen: 'menu-screen',
    gameScreen: 'game-screen',
    gameoverScreen: 'gameover-screen',
    highscoresModal: 'highscores-modal',

    // Menu elements
    playerNameInput: 'player-name',
    startGameBtn: 'start-game-btn',
    viewScoresBtn: 'view-scores-btn',
    toggleSoundBtn: 'toggle-sound-btn',
    closeScoresBtn: 'close-scores-btn',

    // Game elements
    scoreDisplay: 'score-display',
    streakDisplay: 'streak-display',
    timerDisplay: 'timer-display',
    problemDisplay: 'problem-display',
    feedbackDisplay: 'feedback-display',
    answerInput: 'answer-input',
    gorillaCharacter: 'gorilla-character',
    gorillaMessage: 'gorilla-message',

    // Game over elements
    gameoverTitle: 'gameover-title',
    finalScore: 'final-score',
    problemsSolved: 'problems-solved',
    bestStreak: 'best-streak',
    newHighscore: 'new-highscore',
    playAgainBtn: 'play-again-btn',
    backToMenuBtn: 'back-to-menu-btn',

    // High scores
    highscoresList: 'highscores-list'
};

/**
 * Messages for different game states
 */
const MESSAGES = {
    correct: [
        'Great job! 🎉',
        'Awesome! Keep going! 💪',
        'You\'re escaping! 🏃',
        'Nice one! 🌟',
        'Perfect! ⭐'
    ],
    wrong: [
        'Try again! 💭',
        'Oops! Keep trying! 🙈',
        'The gorilla is getting closer! 😬',
        'Don\'t give up! 💪'
    ],
    timeout: [
        'Time\'s up! ⏰',
        'Too slow! Hurry! 🏃',
        'Quick, solve the next one! ⚡'
    ]
};

/**
 * Initialize UI controller
 * @param {StateManager} stateManager
 * @param {AudioManager} audioManager
 * @param {Renderer} renderer
 * @param {StorageManager} storageManager
 * @returns {UIController}
 */
export function initUI(stateManager, audioManager, renderer, storageManager) {
    return new UIController(stateManager, audioManager, renderer, storageManager);
}

/**
 * UI Controller class
 */
class UIController {
    constructor(stateManager, audioManager, renderer, storageManager) {
        this.state = stateManager;
        this.audio = audioManager;
        this.renderer = renderer;
        this.storage = storageManager;

        // Cache DOM elements
        this.elements = {};
        this._cacheElements();

        // Timer interval
        this.timerInterval = null;

        // Track selected options
        this.selectedDifficulty = 'easy';
        this.selectedOperations = ['add'];

        // Bind event handlers
        this._bindEvents();

        // Subscribe to state changes
        this.state.subscribe(state => this._onStateChange(state));

        // Load saved settings
        this._loadSettings();
    }

    /**
     * Cache DOM element references
     * @private
     */
    _cacheElements() {
        for (const [key, id] of Object.entries(ELEMENTS)) {
            this.elements[key] = document.getElementById(id);
        }

        // Cache button groups
        this.elements.difficultyButtons = document.querySelectorAll('[data-difficulty]');
        this.elements.operationButtons = document.querySelectorAll('[data-operation]');
        this.elements.numberButtons = document.querySelectorAll('[data-value]');
    }

    /**
     * Bind all event handlers
     * @private
     */
    _bindEvents() {
        // Start game button
        this.elements.startGameBtn?.addEventListener('click', () => {
            this._unlockAudioAndStart();
        });

        // View high scores
        this.elements.viewScoresBtn?.addEventListener('click', () => {
            this._showHighScores();
        });

        // Close high scores
        this.elements.closeScoresBtn?.addEventListener('click', () => {
            this._hideHighScores();
        });

        // Toggle sound
        this.elements.toggleSoundBtn?.addEventListener('click', () => {
            this._toggleSound();
        });

        // Difficulty selection
        this.elements.difficultyButtons?.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this._selectDifficulty(e.target.dataset.difficulty);
            });
        });

        // Operation selection
        this.elements.operationButtons?.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this._toggleOperation(e.target.dataset.operation);
            });
        });

        // Number pad
        this.elements.numberButtons?.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this._handleNumberPad(e.target.dataset.value);
            });
        });

        // Keyboard support
        document.addEventListener('keydown', (e) => {
            this._handleKeyboard(e);
        });

        // Play again
        this.elements.playAgainBtn?.addEventListener('click', () => {
            this._startGame();
        });

        // Back to menu
        this.elements.backToMenuBtn?.addEventListener('click', () => {
            this._showMenu();
        });

        // Close modal on backdrop click
        this.elements.highscoresModal?.addEventListener('click', (e) => {
            if (e.target === this.elements.highscoresModal) {
                this._hideHighScores();
            }
        });

        // Handle window resize for canvas
        window.addEventListener('resize', () => {
            this.renderer.resize();
        });
    }

    /**
     * Load saved settings
     * @private
     */
    _loadSettings() {
        const settings = this.storage.getSettings();

        // Apply saved name
        if (settings.playerName && this.elements.playerNameInput) {
            this.elements.playerNameInput.value = settings.playerName;
        }

        // Apply saved difficulty
        if (settings.difficulty) {
            this._selectDifficulty(settings.difficulty);
        }

        // Apply sound setting
        if (!settings.soundOn) {
            this._toggleSound();
        }
    }

    /**
     * Unlock audio and start game
     * @private
     */
    async _unlockAudioAndStart() {
        // Unlock audio context on first user interaction
        await this.audio.unlock();
        this._startGame();
    }

    /**
     * Start the game
     * @private
     */
    _startGame() {
        const playerName = this.elements.playerNameInput?.value.trim() || 'Player';

        // Save player name
        this.storage.saveSettings({ playerName });

        // Ensure at least one operation is selected
        if (this.selectedOperations.length === 0) {
            this.selectedOperations = ['add'];
            this._updateOperationButtons();
        }

        // Dispatch start action
        this.state.dispatch({
            type: ACTIONS.START_GAME,
            payload: {
                playerName,
                difficulty: this.selectedDifficulty,
                operations: this.selectedOperations
            }
        });

        // Start timer
        this._startTimer();

        // Start renderer
        this.renderer.startRenderLoop();
    }

    /**
     * Start the countdown timer
     * @private
     */
    _startTimer() {
        this._stopTimer();

        this.timerInterval = setInterval(() => {
            this.state.dispatch({ type: ACTIONS.TICK_TIMER });
        }, 1000);
    }

    /**
     * Stop the countdown timer
     * @private
     */
    _stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    /**
     * Handle state changes
     * @private
     */
    _onStateChange(newState) {
        // Update screens based on phase
        this._updateScreenVisibility(newState.phase);

        // Update game UI if playing
        if (newState.phase === PHASES.PLAYING) {
            this._updateGameUI(newState);
        }

        // Handle game end
        if (newState.phase === PHASES.WON || newState.phase === PHASES.LOST) {
            this._handleGameEnd(newState);
        }

        // Handle feedback
        if (newState.lastAnswerCorrect !== null) {
            this._showFeedback(newState.lastAnswerCorrect);
        }
    }

    /**
     * Update screen visibility
     * @private
     */
    _updateScreenVisibility(phase) {
        const screens = {
            [PHASES.START]: this.elements.menuScreen,
            [PHASES.PLAYING]: this.elements.gameScreen,
            [PHASES.PAUSED]: this.elements.gameScreen,
            [PHASES.WON]: this.elements.gameoverScreen,
            [PHASES.LOST]: this.elements.gameoverScreen
        };

        // Hide all screens
        [this.elements.menuScreen, this.elements.gameScreen, this.elements.gameoverScreen]
            .forEach(screen => screen?.classList.remove('active'));

        // Show current screen
        const currentScreen = screens[phase];
        currentScreen?.classList.add('active');
    }

    /**
     * Update game UI elements
     * @private
     */
    _updateGameUI(state) {
        // Score
        if (this.elements.scoreDisplay) {
            this.elements.scoreDisplay.textContent = state.score;
        }

        // Streak
        if (this.elements.streakDisplay) {
            this.elements.streakDisplay.textContent = state.streak;
        }

        // Timer
        if (this.elements.timerDisplay) {
            this.elements.timerDisplay.textContent = state.timeRemaining;

            // Update timer styling
            const timerBox = this.elements.timerDisplay.closest('.timer-box');
            timerBox?.classList.remove('warning', 'critical');

            if (state.timeRemaining <= 3) {
                timerBox?.classList.add('critical');
            } else if (state.timeRemaining <= 5) {
                timerBox?.classList.add('warning');
            }
        }

        // Problem
        if (this.elements.problemDisplay && state.currentProblem) {
            const problemText = this.elements.problemDisplay.querySelector('.problem-text');
            if (problemText) {
                problemText.textContent = state.currentProblem.question;
            }
        }
    }

    /**
     * Show feedback for answer
     * @private
     */
    _showFeedback(isCorrect) {
        // Update gorilla character
        if (this.elements.gorillaCharacter) {
            this.elements.gorillaCharacter.classList.remove('happy', 'sad');
            this.elements.gorillaCharacter.classList.add(isCorrect ? 'happy' : 'sad');

            // Remove class after animation
            setTimeout(() => {
                this.elements.gorillaCharacter.classList.remove('happy', 'sad');
            }, 500);
        }

        // Update message
        if (this.elements.gorillaMessage) {
            const messages = isCorrect ? MESSAGES.correct : MESSAGES.wrong;
            const randomMessage = messages[Math.floor(Math.random() * messages.length)];
            this.elements.gorillaMessage.textContent = randomMessage;
        }

        // Flash answer input
        if (this.elements.answerInput) {
            this.elements.answerInput.classList.remove('correct', 'wrong');
            this.elements.answerInput.classList.add(isCorrect ? 'correct' : 'wrong');

            setTimeout(() => {
                this.elements.answerInput.classList.remove('correct', 'wrong');
                this.elements.answerInput.value = '';
            }, 300);
        }

        // Flash renderer
        this.renderer.flashFeedback(isCorrect);

        // Play sound
        this.audio.play(isCorrect ? 'correct' : 'wrong');
    }

    /**
     * Handle game end
     * @private
     */
    _handleGameEnd(state) {
        this._stopTimer();
        this.renderer.stopRenderLoop();

        const isWin = state.phase === PHASES.WON;

        // Update game over screen
        if (this.elements.gameoverTitle) {
            this.elements.gameoverTitle.textContent = isWin ? 'You Escaped! 🎉' : 'Tagged! 🦍';
            this.elements.gameoverTitle.className = `gameover-title ${isWin ? 'win' : 'lose'}`;
        }

        if (this.elements.finalScore) {
            this.elements.finalScore.textContent = state.score;
        }

        if (this.elements.problemsSolved) {
            this.elements.problemsSolved.textContent = state.problemsSolved;
        }

        if (this.elements.bestStreak) {
            this.elements.bestStreak.textContent = state.bestStreak;
        }

        // Check and save high score
        const isHighScore = this.storage.saveHighScore(
            state.score,
            state.playerName,
            state.difficulty
        );

        if (this.elements.newHighscore) {
            this.elements.newHighscore.classList.toggle('hidden', !isHighScore);
        }

        // Play appropriate sound
        this.audio.play(isWin ? 'escape' : 'tagged');
    }

    /**
     * Handle number pad input
     * @private
     */
    _handleNumberPad(value) {
        const currentState = this.state.getState();
        if (currentState.phase !== PHASES.PLAYING) return;

        this.audio.play('click');

        if (value === 'clear') {
            // Clear input
            if (this.elements.answerInput) {
                this.elements.answerInput.value = '';
            }
        } else if (value === 'submit') {
            // Submit answer
            this._submitAnswer();
        } else {
            // Add digit
            if (this.elements.answerInput) {
                const currentValue = this.elements.answerInput.value;
                // Limit to reasonable length
                if (currentValue.length < 5) {
                    this.elements.answerInput.value = currentValue + value;
                }
            }
        }
    }

    /**
     * Handle keyboard input
     * @private
     */
    _handleKeyboard(e) {
        const currentState = this.state.getState();

        // Handle number keys during game
        if (currentState.phase === PHASES.PLAYING) {
            if (e.key >= '0' && e.key <= '9') {
                e.preventDefault();
                this._handleNumberPad(e.key);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                this._submitAnswer();
            } else if (e.key === 'Backspace' || e.key === 'Delete') {
                e.preventDefault();
                if (this.elements.answerInput) {
                    this.elements.answerInput.value = this.elements.answerInput.value.slice(0, -1);
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                if (this.elements.answerInput) {
                    this.elements.answerInput.value = '';
                }
            }
        }

        // Handle Enter on menu screen
        if (currentState.phase === PHASES.START && e.key === 'Enter') {
            e.preventDefault();
            this._unlockAudioAndStart();
        }

        // Handle Escape to close modals
        if (e.key === 'Escape' && !this.elements.highscoresModal?.classList.contains('hidden')) {
            this._hideHighScores();
        }
    }

    /**
     * Submit the current answer
     * @private
     */
    _submitAnswer() {
        const answerValue = this.elements.answerInput?.value;

        if (!answerValue || answerValue.trim() === '') {
            return;
        }

        const answer = parseInt(answerValue, 10);

        if (isNaN(answer)) {
            return;
        }

        this.state.dispatch({
            type: ACTIONS.SUBMIT_ANSWER,
            payload: { answer }
        });
    }

    /**
     * Select difficulty
     * @private
     */
    _selectDifficulty(difficulty) {
        this.selectedDifficulty = difficulty;

        // Update button states
        this.elements.difficultyButtons?.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === difficulty);
        });

        // Save setting
        this.storage.saveSettings({ difficulty });
    }

    /**
     * Toggle operation selection
     * @private
     */
    _toggleOperation(operation) {
        const index = this.selectedOperations.indexOf(operation);

        if (index === -1) {
            // Add operation
            this.selectedOperations.push(operation);
        } else if (this.selectedOperations.length > 1) {
            // Remove operation (but keep at least one)
            this.selectedOperations.splice(index, 1);
        }

        this._updateOperationButtons();
    }

    /**
     * Update operation button states
     * @private
     */
    _updateOperationButtons() {
        this.elements.operationButtons?.forEach(btn => {
            const isSelected = this.selectedOperations.includes(btn.dataset.operation);
            btn.classList.toggle('active', isSelected);
        });
    }

    /**
     * Toggle sound
     * @private
     */
    _toggleSound() {
        const isMuted = this.audio.toggleMute();

        if (this.elements.toggleSoundBtn) {
            this.elements.toggleSoundBtn.classList.toggle('muted', isMuted);

            const soundOn = this.elements.toggleSoundBtn.querySelector('.sound-on');
            const soundOff = this.elements.toggleSoundBtn.querySelector('.sound-off');

            soundOn?.classList.toggle('hidden', isMuted);
            soundOff?.classList.toggle('hidden', !isMuted);
        }

        // Save setting
        this.storage.saveSettings({ soundOn: !isMuted });
    }

    /**
     * Show high scores modal
     * @private
     */
    _showHighScores() {
        const scores = this.storage.getHighScores();

        if (this.elements.highscoresList) {
            if (scores.length === 0) {
                this.elements.highscoresList.innerHTML = '<p class="no-scores">No scores yet. Play a game!</p>';
            } else {
                this.elements.highscoresList.innerHTML = scores.map((score, index) => {
                    const rankClass = index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : '';
                    return `
                        <div class="highscore-item">
                            <span class="highscore-rank ${rankClass}">${index + 1}</span>
                            <span class="highscore-name">${this._escapeHtml(score.name)}</span>
                            <span class="highscore-points">${score.score}</span>
                            <span class="highscore-details">${score.difficulty}</span>
                        </div>
                    `;
                }).join('');
            }
        }

        this.elements.highscoresModal?.classList.remove('hidden');
    }

    /**
     * Hide high scores modal
     * @private
     */
    _hideHighScores() {
        this.elements.highscoresModal?.classList.add('hidden');
    }

    /**
     * Show menu screen
     * @private
     */
    _showMenu() {
        this.state.dispatch({ type: ACTIONS.RESET_GAME });
    }

    /**
     * Escape HTML to prevent XSS
     * @private
     */
    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Show start screen (public entry point)
     */
    showStartScreen() {
        this._updateScreenVisibility(PHASES.START);
    }
}
