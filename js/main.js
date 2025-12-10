/**
 * Main Entry Point
 * Bootstraps the Gorilla Tag Math Game application
 *
 * @module main
 */

import { initState } from './state.js';
import { initUI } from './ui-controller.js';
import { initRenderer } from './game-renderer.js';
import { initAudio } from './audio-manager.js';
import { initStorage } from './storage-manager.js';

/**
 * Application initialization
 */
function initApp() {
    console.log('🦍 Gorilla Tag Math Game - Initializing...');

    try {
        // Initialize modules in dependency order
        // 1. Storage (no dependencies)
        const storage = initStorage();
        console.log('✓ Storage manager initialized');

        // 2. Audio (no dependencies)
        const audio = initAudio();
        console.log('✓ Audio manager initialized');

        // 3. State (no dependencies)
        const state = initState();
        console.log('✓ State manager initialized');

        // 4. Renderer (depends on state)
        const renderer = initRenderer(state);
        console.log('✓ Game renderer initialized');

        // 5. Find and initialize canvas
        const canvasContainer = document.querySelector('.gorilla-status');
        if (canvasContainer) {
            // Create canvas element if it doesn't exist
            let canvas = document.getElementById('game-canvas');
            if (!canvas) {
                canvas = document.createElement('canvas');
                canvas.id = 'game-canvas';
                canvas.width = 400;
                canvas.height = 200;

                // Create wrapper
                const wrapper = document.createElement('div');
                wrapper.className = 'game-canvas-wrapper';
                wrapper.appendChild(canvas);

                // Insert canvas before gorilla status
                canvasContainer.parentNode.insertBefore(wrapper, canvasContainer);
            }
            renderer.init(canvas);
            console.log('✓ Canvas initialized');
        }

        // 6. UI Controller (depends on all others)
        const ui = initUI(state, audio, renderer, storage);
        console.log('✓ UI controller initialized');

        // Show start screen
        ui.showStartScreen();

        console.log('🎮 Game ready! Have fun!');

        // Expose game instance for debugging (development only)
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            window.__GORILLA_GAME__ = {
                state,
                audio,
                renderer,
                storage,
                ui
            };
            console.log('💻 Debug mode: window.__GORILLA_GAME__ available');
        }

    } catch (error) {
        console.error('❌ Failed to initialize game:', error);

        // Show user-friendly error message
        const container = document.getElementById('game-container');
        if (container) {
            container.innerHTML = `
                <div style="padding: 2rem; text-align: center; color: #333;">
                    <h2 style="color: #c62828;">Oops! Something went wrong</h2>
                    <p>The game couldn't start. Please try refreshing the page.</p>
                    <p style="font-size: 0.8rem; color: #666;">Error: ${error.message}</p>
                    <button onclick="location.reload()" style="
                        margin-top: 1rem;
                        padding: 0.5rem 1rem;
                        background: #2E7D32;
                        color: white;
                        border: none;
                        border-radius: 4px;
                        cursor: pointer;
                    ">Refresh Page</button>
                </div>
            `;
        }
    }
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    // DOM already loaded
    initApp();
}
