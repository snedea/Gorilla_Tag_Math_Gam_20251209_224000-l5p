/**
 * Game Renderer Module
 * Handles Canvas rendering for the game visualization
 *
 * @module game-renderer
 */

import { PHASES } from './state.js';

/**
 * Canvas colors
 */
const COLORS = {
    sky: '#87CEEB',
    grass: '#228B22',
    darkGrass: '#1B5E20',
    ground: '#5D4037',
    tree: '#4CAF50',
    treeTrunk: '#795548',
    player: '#2E7D32',
    chaser: '#C62828',
    text: '#FFFFFF',
    shadow: 'rgba(0, 0, 0, 0.3)'
};

/**
 * Initialize renderer
 * @param {StateManager} stateManager
 * @returns {Renderer}
 */
export function initRenderer(stateManager) {
    return new Renderer(stateManager);
}

/**
 * Renderer class
 * Draws game visualization on canvas
 */
class Renderer {
    constructor(stateManager) {
        this.stateManager = stateManager;
        this.canvas = null;
        this.ctx = null;
        this.animationId = null;
        this.isRunning = false;

        // Animation state
        this.playerAnimFrame = 0;
        this.chaserAnimFrame = 0;
        this.lastFrameTime = 0;
        this.frameInterval = 1000 / 60; // 60 FPS target

        // Smooth positions for interpolation
        this.smoothPlayerPos = 0;
        this.smoothChaserPos = -30;

        // Feedback flash
        this.flashColor = null;
        this.flashAlpha = 0;
    }

    /**
     * Initialize canvas
     * @param {HTMLCanvasElement} canvasElement
     */
    init(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = canvasElement.getContext('2d');

        // Handle high DPI displays
        this._setupHighDPI();

        // Subscribe to state changes
        this.stateManager.subscribe(state => {
            // Update smooth positions toward targets
            this.smoothPlayerPos = state.playerPosition;
            this.smoothChaserPos = state.chaserPosition;
        });
    }

    /**
     * Setup canvas for high DPI displays
     * @private
     */
    _setupHighDPI() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();

        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;

        this.ctx.scale(dpr, dpr);

        // Store logical dimensions
        this.width = rect.width;
        this.height = rect.height;
    }

    /**
     * Handle canvas resize
     */
    resize() {
        if (this.canvas) {
            this._setupHighDPI();
        }
    }

    /**
     * Start render loop
     */
    startRenderLoop() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.lastFrameTime = performance.now();
        this._animate();
    }

    /**
     * Stop render loop
     */
    stopRenderLoop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    /**
     * Animation loop
     * @private
     */
    _animate() {
        if (!this.isRunning) return;

        const now = performance.now();
        const elapsed = now - this.lastFrameTime;

        if (elapsed >= this.frameInterval) {
            this.lastFrameTime = now - (elapsed % this.frameInterval);

            const state = this.stateManager.getState();
            this._render(state);

            // Update animation frames
            this.playerAnimFrame = (this.playerAnimFrame + 0.15) % (Math.PI * 2);
            this.chaserAnimFrame = (this.chaserAnimFrame + 0.2) % (Math.PI * 2);

            // Fade out flash
            if (this.flashAlpha > 0) {
                this.flashAlpha -= 0.05;
            }
        }

        this.animationId = requestAnimationFrame(() => this._animate());
    }

    /**
     * Main render function
     * @private
     * @param {GameState} state
     */
    _render(state) {
        if (!this.ctx) return;

        // Clear canvas
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Draw background
        this._drawBackground();

        // Draw track
        this._drawTrack();

        // Draw characters
        this._drawChaser(state);
        this._drawPlayer(state);

        // Draw finish line
        this._drawFinishLine();

        // Draw progress indicators
        this._drawProgressBar(state);

        // Draw flash overlay
        this._drawFlash();
    }

    /**
     * Draw sky and background
     * @private
     */
    _drawBackground() {
        // Sky gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, COLORS.sky);
        gradient.addColorStop(0.6, '#90EE90');
        gradient.addColorStop(1, COLORS.grass);

        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw some trees in background
        this._drawTree(30, this.height * 0.5, 0.6);
        this._drawTree(this.width - 40, this.height * 0.5, 0.5);
        this._drawTree(this.width * 0.3, this.height * 0.45, 0.4);
        this._drawTree(this.width * 0.7, this.height * 0.48, 0.5);
    }

    /**
     * Draw a simple tree
     * @private
     */
    _drawTree(x, y, scale) {
        const ctx = this.ctx;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);

        // Trunk
        ctx.fillStyle = COLORS.treeTrunk;
        ctx.fillRect(-8, 0, 16, 40);

        // Foliage (circles)
        ctx.fillStyle = COLORS.tree;
        ctx.beginPath();
        ctx.arc(0, -20, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-20, 0, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(20, 0, 25, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Draw the running track
     * @private
     */
    _drawTrack() {
        const trackY = this.height * 0.75;
        const trackHeight = this.height * 0.15;

        // Track background
        this.ctx.fillStyle = COLORS.ground;
        this.ctx.fillRect(0, trackY, this.width, trackHeight);

        // Track lines
        this.ctx.strokeStyle = COLORS.text;
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([10, 10]);

        this.ctx.beginPath();
        this.ctx.moveTo(0, trackY + trackHeight / 2);
        this.ctx.lineTo(this.width, trackY + trackHeight / 2);
        this.ctx.stroke();

        this.ctx.setLineDash([]);
    }

    /**
     * Draw player gorilla
     * @private
     */
    _drawPlayer(state) {
        const trackY = this.height * 0.75;

        // Calculate X position based on player position (0-100)
        const startX = this.width * 0.1;
        const endX = this.width * 0.85;
        const x = startX + (state.playerPosition / 100) * (endX - startX);
        const y = trackY - 10;

        // Bounce animation when moving
        const bounce = Math.sin(this.playerAnimFrame) * 3;

        this._drawGorilla(x, y + bounce, COLORS.player, false);
    }

    /**
     * Draw chaser gorilla
     * @private
     */
    _drawChaser(state) {
        const trackY = this.height * 0.75;

        // Calculate X position (can be negative, off-screen to the left)
        const startX = this.width * 0.1;
        const endX = this.width * 0.85;
        const x = startX + (state.chaserPosition / 100) * (endX - startX);
        const y = trackY - 10;

        // More aggressive animation for chaser
        const bounce = Math.sin(this.chaserAnimFrame) * 4;

        // Only draw if on screen
        if (x > -50) {
            this._drawGorilla(x, y + bounce, COLORS.chaser, true);
        }
    }

    /**
     * Draw a gorilla character
     * @private
     */
    _drawGorilla(x, y, color, isChaser) {
        const ctx = this.ctx;
        const size = 40;

        ctx.save();
        ctx.translate(x, y);

        // Shadow
        ctx.fillStyle = COLORS.shadow;
        ctx.beginPath();
        ctx.ellipse(0, size / 2 + 5, size / 2, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Body
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, size / 2, size / 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(0, -size / 2, size / 3, 0, Math.PI * 2);
        ctx.fill();

        // Face
        ctx.fillStyle = '#D7CCC8';
        ctx.beginPath();
        ctx.ellipse(0, -size / 2 + 5, size / 5, size / 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-5, -size / 2 - 2, 3, 0, Math.PI * 2);
        ctx.arc(5, -size / 2 - 2, 3, 0, Math.PI * 2);
        ctx.fill();

        // Expression - chaser looks angry
        if (isChaser) {
            // Angry eyebrows
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-10, -size / 2 - 8);
            ctx.lineTo(-3, -size / 2 - 5);
            ctx.moveTo(10, -size / 2 - 8);
            ctx.lineTo(3, -size / 2 - 5);
            ctx.stroke();
        }

        // Arms
        ctx.fillStyle = color;
        const armSwing = Math.sin(this.playerAnimFrame * 2) * 10;
        ctx.beginPath();
        ctx.ellipse(-size / 2 - 5, armSwing, 8, 15, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(size / 2 + 5, -armSwing, 8, 15, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Draw finish line
     * @private
     */
    _drawFinishLine() {
        const trackY = this.height * 0.75;
        const trackHeight = this.height * 0.15;
        const finishX = this.width * 0.9;

        // Checkered pattern
        const squareSize = 8;
        const rows = Math.ceil(trackHeight / squareSize);
        const cols = 2;

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                this.ctx.fillStyle = (row + col) % 2 === 0 ? '#FFF' : '#000';
                this.ctx.fillRect(
                    finishX + col * squareSize,
                    trackY + row * squareSize,
                    squareSize,
                    squareSize
                );
            }
        }

        // Finish flag
        this.ctx.fillStyle = '#FFF';
        this.ctx.fillRect(finishX + 5, trackY - 50, 3, 50);

        // Flag
        this.ctx.fillStyle = '#FFD700';
        this.ctx.beginPath();
        this.ctx.moveTo(finishX + 8, trackY - 50);
        this.ctx.lineTo(finishX + 30, trackY - 40);
        this.ctx.lineTo(finishX + 8, trackY - 30);
        this.ctx.closePath();
        this.ctx.fill();
    }

    /**
     * Draw progress bar at top
     * @private
     */
    _drawProgressBar(state) {
        const barHeight = 6;
        const barY = 10;
        const padding = 20;
        const barWidth = this.width - padding * 2;

        // Background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(padding, barY, barWidth, barHeight);

        // Player progress (green)
        const playerWidth = (state.playerPosition / 100) * barWidth;
        this.ctx.fillStyle = '#4CAF50';
        this.ctx.fillRect(padding, barY, playerWidth, barHeight / 2);

        // Chaser progress (red)
        const chaserWidth = Math.max(0, ((state.chaserPosition + 30) / 130) * barWidth);
        this.ctx.fillStyle = '#F44336';
        this.ctx.fillRect(padding, barY + barHeight / 2, chaserWidth, barHeight / 2);

        // Border
        this.ctx.strokeStyle = '#FFF';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(padding, barY, barWidth, barHeight);
    }

    /**
     * Draw feedback flash overlay
     * @private
     */
    _drawFlash() {
        if (this.flashAlpha <= 0 || !this.flashColor) return;

        this.ctx.fillStyle = this.flashColor.replace(')', `, ${this.flashAlpha})`).replace('rgb', 'rgba');
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    /**
     * Trigger visual feedback flash
     * @param {boolean} isCorrect
     */
    flashFeedback(isCorrect) {
        this.flashColor = isCorrect ? 'rgb(76, 175, 80)' : 'rgb(244, 67, 54)';
        this.flashAlpha = 0.4;
    }

    /**
     * Draw a static frame (for paused state)
     */
    drawStaticFrame() {
        const state = this.stateManager.getState();
        this._render(state);
    }
}

/**
 * @typedef {Object} Renderer
 * @property {Function} init - Initialize canvas
 * @property {Function} startRenderLoop - Start animation
 * @property {Function} stopRenderLoop - Stop animation
 * @property {Function} flashFeedback - Show visual feedback
 * @property {Function} resize - Handle resize
 */
